"""Scarica da YGOPRODeck le immagini di TUTTE le carte per il tavolo 3D (lo usa l'automazione che pubblica il sito).
Perché: YGOPRODeck non dà al browser il permesso (CORS) di usare le sue immagini in WebGL, quindi il tavolo 3D
può usare solo immagini dello stesso sito. Le immagini NON stanno nella repo: le scarica l'automazione di GitHub
(.github/workflows/pubblica.yml), le tiene da parte tra una pubblicazione e l'altra e le mette online in img/.

Uso: python3 tools/immagini-sito.py <cartella> [--max N] [--minuti M]      (servono Python 3 e Pillow)
  <cartella>/card/<id>.webp   carta intera, 360 px, WebP (circa 30 KB; tutte insieme circa 450 MB): la faccia sul tavolo
  <cartella>/ea/<id>.webp     carta intera in versione EXTENDED ART (il disegno esce dal riquadro), da Yugipedia:
                              solo le carte che Konami ha stampato così (circa 124, elenco nella pagina «Extended art»)
                              (quelle di Master Duel sono senza scritte: si ricalcano dalla carta normale, scritte())
  <cartella>/st/<id>.webp     carta intera in versione STAMP ART (timbro coi kanji), da Yugipedia: le 58 di Rarity Collection 5
  <cartella>/elenco.json      {"card": [...], "ea": [...], "st": [...], "pend": [...], "fmt": {...}}: gli id disponibili e il formato dei file
Le illustrazioni a parte (art/, 350 MB) non ci sono più: l'app le ritaglia dalla carta intera (js/ritaglio.js).
Il sito intero resta sotto il limite di GitHub Pages (1 GB): circa 590 MB.
Scarica solo quello che manca. --max limita le carte nuove (per le prove); --minuti ferma il lavoro dopo M minuti
(quello che manca arriva alla pubblicazione successiva). Rispetta il limite di YGOPRODeck (20 richieste al secondo)."""
import io, json, os, re, shutil, sys, threading, time, unicodedata, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageDraw, ImageFilter

API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php'
# tipo → (indirizzo, larghezza, formato, qualità)
SRC = {'card': ('https://images.ygoprodeck.com/images/cards/{}.jpg', 360, 'webp', 70),
       # Magie Terreno: illustrazione a piena risoluzione (proiettata su tutto il tavolo, a 384 px era sfocata). Larghezza 0 = com'è
       'field': ('https://images.ygoprodeck.com/images/cards_cropped/{}.jpg', 0, 'webp', 88)}
PEND = set()       # id dei mostri Pendulum: il riquadro dell'illustrazione è diverso (js/ritaglio.js)
FIELD = set()      # id delle Magie Terreno (solo queste hanno anche 'field')
NAMES = {}         # nome inglese → id della carta (per le extended art di Yugipedia)
def kinds(cid):
    return [k for k in SRC if k != 'field' or cid in FIELD]
RATE = 12          # richieste al secondo al massimo (YGOPRODeck ne permette 20)
UA = {'User-Agent': 'duelist-lab-3d-immagini'}

lock = threading.Lock()
last = [0.0]
def wait_turn():
    with lock:
        now = time.monotonic()
        t = max(now, last[0] + 1 / RATE)
        last[0] = t
    time.sleep(max(0, t - time.monotonic()))

def get(url, tries=3):
    for k in range(tries):
        wait_turn()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(2 + 4 * k)
        except Exception:
            time.sleep(2 + 4 * k)
    return None

def all_ids():
    data = json.loads(get(API) or b'{}').get('data', [])
    ids = []
    for c in data:
        NAMES[c.get('name', '').lower()] = int(c['id'])
        CARDS[int(c['id'])] = (c.get('frameType') or '', c.get('level') or 0)
        for im in c.get('card_images', []):   # comprende gli artwork alternativi
            ids.append(int(im['id']))
            if 'pendulum' in (c.get('frameType') or ''): PEND.add(int(im['id']))
            if c.get('race') == 'Field' and 'Spell' in c.get('type', ''):
                FIELD.add(int(im['id']))
    return sorted(set(ids))

def save(cid, kind, out):
    url, w, ext, q = SRC[kind]
    path = os.path.join(out, kind, f'{cid}.{ext}')
    if os.path.exists(path):
        return True
    raw = get(url.format(cid))
    if not raw:
        return False
    try:
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        if w and im.width > w:
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        tmp = path + '.tmp'
        if ext == 'webp': im.save(tmp, 'WEBP', quality=q, method=6)
        else: im.save(tmp, 'JPEG', quality=q, optimize=True, progressive=True)
        os.replace(tmp, path)
        old = os.path.join(out, kind, f'{cid}.jpg')   # vecchio formato: non serve più
        if ext != 'jpg' and os.path.exists(old):
            os.remove(old)
        return True
    except Exception as e:
        print('immagine non valida', kind, cid, e)
        return False

# ---------- extended art da Yugipedia ----------
WIKI = 'https://yugipedia.com/api.php'
EA_W = 512           # larghezza massima della carta extended art (le scansioni sono 450-800 px)
def wiki(params):
    time.sleep(0.4)     # Yugipedia: con calma
    q = urllib.parse.urlencode(dict(params, format='json'))
    raw = get(WIKI + '?' + q)
    return json.loads(raw) if raw else {}

CARD_IMG = 'https://images.ygoprodeck.com/images/cards/{}.jpg'   # carta normale, 813×1185
CARDS = {}           # id → (tipo di cornice, Livello): per riportare le scritte sulle extended art del videogioco
EA_VER = 'v2'        # cambiandolo si rifanno solo le extended art prese dal videogioco (file ea/<id>.<versione>)
def scritte(ea, card, frame, level):
    """Le extended art di Master Duel (VG) sono senza nome, stelle, attributo ed effetto. La carta normale ha la stessa
    impaginazione: da lì si ricalcano le scritte (solo l'inchiostro, senza lo sfondo) e si posano sull'extended art."""
    W, H = 813, 1185
    im = ea.convert('RGB').resize((W, H), Image.LANCZOS); card = card.convert('RGB').resize((W, H), Image.LANCZOS)
    # riquadro del testo un po' più chiaro: il disegno sotto si intravede ma si legge bene
    box = (56, 890, 758, 1112)
    im.paste(Image.blend(im.crop(box), Image.new('RGB', (box[2] - box[0], box[3] - box[1]), (250, 246, 244)), 0.5), box[:2])
    def ink(b, white=False, glow=0.0):
        g = card.crop(b).convert('L')
        if white: g = ImageChops.invert(g)
        h = g.histogram(); n = sum(h); t = 0
        for v in range(255, -1, -1):          # tono dello sfondo: il valore a tre quarti (le lettere coprono meno)
            t += h[v]
            if t > n * 0.4: break
        bg = max(v, 1)
        m = g.point(lambda x: int(max(0, min(1, (1 - x / bg - 0.22) / 0.5)) * 255))
        if glow:                               # alone attorno alle lettere: si leggono anche sopra il disegno
            a = Image.new('L', (W, H), 0); a.paste(m, b[:2])
            a = a.filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(4)).point(lambda x: int(min(255, x * 1.3) * glow))
            im.paste((0, 0, 0) if white else (255, 255, 255), (0, 0, W, H), a)
        im.paste((255, 255, 255) if white else (8, 6, 6), b, m)
    def tondo(cx, cy, r):
        m = Image.new('L', (r * 8, r * 8), 0); ImageDraw.Draw(m).ellipse((2, 2, r * 8 - 3, r * 8 - 3), fill=255)
        im.paste(card.crop((cx - r, cy - r, cx + r, cy + r)), (cx - r, cy - r), m.resize((r * 2, r * 2), Image.LANCZOS))
    ink(box)
    chiaro = frame.startswith(('spell', 'trap', 'link', 'xyz'))
    ink((54, 62, 681, 124), chiaro, 0.75)
    tondo(718, 88, 35)
    if frame.startswith(('spell', 'trap')): ink((360, 148, 728, 192), False, 0.75)
    elif level and not frame.startswith('link'):
        for i in range(level): tondo(106 + 52 * i if frame.startswith('xyz') else 707 - 52 * i, 169, 24)
    return im

def ea_cards():
    """nomi delle carte con extended art, dalla pagina «Extended art» di Yugipedia"""
    w = wiki({'action': 'parse', 'page': 'Extended_art', 'prop': 'wikitext'}).get('parse', {}).get('wikitext', {}).get('*', '')
    names = []
    for page, shown in re.findall(r'^\* "\[\[([^\]|]+)(?:\|([^\]]+))?\]\]', w, re.M):
        names.append((shown or re.sub(r' \(card\)$', '', page)).strip())
    return names

def ea_pick(files):
    """tra le immagini «-EA» di una carta: prima quella del videogioco (VG, pulita, senza riflessi), poi inglese,
    poi inglese asiatico (AE), poi la più grande; giapponese solo se non c'è altro.
    Mai le immagini promozionali di Konami (-OP-): hanno la scritta «YU-GI-OH! 無断転載禁止» sopra"""
    files = [f for f in files if '-OP-' not in f['name']]
    def score(f):
        n = f['name']
        return ('-VG-' in n, '-EN-' in n, '-AE-' in n, f.get('width', 0))
    return max(files, key=score) if files else None

# Carte stampate SOLO in extended art in quel set: su Yugipedia il file non finisce in «-EA» e la ricerca non le trova.
# Elenco controllato a occhio, scansione per scansione (nome della carta → parte finale del nome del file).
EA_A_MANO = dict(
    {n: 'BLGG-EN-UR-1E.png' for n in ('Dragon Master Magia', 'Red Supernova Dragon', 'Number 62: Galaxy-Eyes Prime Photon Dragon',
        'Supreme King Z-ARC', 'Borrelend Dragon', 'Chaos Angel', 'Underworld Goddess of the Closed World')}
    | {n: 'MAMS-EN-UR-1E.png' for n in ('Blue-Eyes Toon Dragon', 'Toon Dark Magician Girl', 'Unchained Abomination')}
    | {n: 'BETB-EN-UR-1E.png' for n in ('The Great Gallant Bandit', 'Elemental Saga Doriado')}
    | {'Phara the Primordial Goddess': 'CORI-EN-UR-1E.png'}
    # per ora solo in giapponese
    | {n: 'RV02-JP-ScR.png' for n in ('Crimson Nova the Dark Cubic Lord', 'Crimson Nova Trinity the Dark Cubic Lord', 'Marincess Great Bubble Reef',
        'Marincess Aqua Argonaut', 'Ghostrick Angel of Mischief', 'Ghostrick Festival')})

nuove = [0]          # extended art scaricate o rifatte in questo giro (la scorta va salvata anche se il numero non cambia)
def extended(out):
    os.makedirs(os.path.join(out, 'ea'), exist_ok=True)
    done, missing = [], []
    nuove[0] = 0
    for name in ea_cards():
        cid = NAMES.get(name.lower())
        if not cid:
            missing.append(name); continue
        path = os.path.join(out, 'ea', f'{cid}.webp')
        # accanto all'immagine un segno (vuoto) dice con quale versione è stata fatta: senza, si ricontrolla una volta sola
        segno = os.path.join(out, 'ea', f'{cid}.{EA_VER}')
        if os.path.exists(path) and os.path.exists(segno):
            done.append(cid); continue
        prefix = re.sub(r'[^0-9A-Za-z]', '', unicodedata.normalize('NFKD', name))
        files, cont = [], {}
        while True:       # le carte famose hanno centinaia di immagini: si leggono tutte le pagine
            r = wiki(dict({'action': 'query', 'list': 'allimages', 'aiprefix': prefix, 'ailimit': 500, 'aiprop': 'url|size'}, **cont))
            files += r.get('query', {}).get('allimages', [])
            if 'continue' not in r: break
            cont = r['continue']
        f = ea_pick([x for x in files if re.search(r'-EA\.(png|jpe?g|webp)$', x['name'], re.I)])
        a_mano = not f and name in EA_A_MANO     # senza segno: quando uscirà la versione del videogioco prenderà il suo posto
        if a_mano: f = next((x for x in files if x['name'] == f'{prefix}-{EA_A_MANO[name]}'), None)
        vg = bool(f) and '-VG-' in f['name']
        if os.path.exists(path) and not vg:      # già presa da una scansione, con le sue scritte: va bene com'è
            if f and not a_mano: open(segno, 'w').close()
            done.append(cid); continue
        if not f:
            missing.append(name); continue
        try:
            im = Image.open(io.BytesIO(get(f['url']))).convert('RGB')
            w = EA_W
            if vg:
                im = scritte(im, Image.open(io.BytesIO(get(CARD_IMG.format(cid)))), *CARDS.get(cid, ('', 0)))
                w = 660                          # un po' più grande: il testo dell'effetto si legge
            if im.width > w:
                im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            im.save(path + '.tmp', 'WEBP', quality=82, method=6)
            os.replace(path + '.tmp', path)
            if not a_mano: open(segno, 'w').close()
            done.append(cid); nuove[0] += 1
        except Exception as e:
            print('extended art non valida', name, e)
            (done.append(cid) if os.path.exists(path) else missing.append(name))   # resta quella di prima
    print(f'extended art: {len(done)} pronte' + (f', non trovate {len(missing)}: ' + ', '.join(missing[:20]) if missing else ''))
    return sorted(set(done))

# ---------- stamp art (timbro coi kanji) da Yugipedia ----------
STAMP_SET = ('Set Card Lists:Rarity Collection 5 (TCG-EN)', 'RA05')     # pagina con l'elenco del set, sigla nei nomi dei file
def solo(n):
    """nome senza segni né spazi: Yugipedia scrive «Maliss P White Rabbit», YGOPRODeck «Maliss <P> White Rabbit»"""
    return re.sub(r'[^0-9A-Za-z]', '', unicodedata.normalize('NFKD', n))

def stamp(out):
    """carte segnate «(stamp artwork)» nell'elenco del set. La scansione è l'Ultra Rare inglese; quando nello stesso set
    c'è anche la Ultra Rare normale (Raigeki, Vanquish Soul Razen) quella col timbro finisce in «-AA»"""
    d = os.path.join(out, 'st')
    os.makedirs(d, exist_ok=True)
    ids = {solo(n).lower(): i for n, i in NAMES.items()}
    w = wiki({'action': 'parse', 'page': STAMP_SET[0], 'prop': 'wikitext'}).get('parse', {}).get('wikitext', {}).get('*', '')
    missing = []
    for name in re.findall(r'^RA05-EN\d+; (.+?) // description::\(stamp artwork\)', w, re.M):
        cid = ids.get(solo(name).lower())
        if not cid:
            missing.append(name); continue
        path = os.path.join(d, f'{cid}.webp')
        if os.path.exists(path): continue
        try:
            pre = f'{solo(name)}-{STAMP_SET[1]}-EN-UR-1E'
            files = {f['name']: f for f in wiki({'action': 'query', 'list': 'allimages', 'aiprefix': pre, 'ailimit': 50, 'aiprop': 'url|size'}).get('query', {}).get('allimages', [])}
            f = files.get(pre + '-AA.png') or files.get(pre + '.png')
            if not f:
                missing.append(name); continue
            im = Image.open(io.BytesIO(get(f['url']))).convert('RGB')
            if im.width > EA_W:
                im = im.resize((EA_W, round(im.height * EA_W / im.width)), Image.LANCZOS)
            im.save(path + '.tmp', 'WEBP', quality=82, method=6)
            os.replace(path + '.tmp', path)
            nuove[0] += 1
        except Exception as e:
            print('stamp art non valida', name, e); missing.append(name)
    done = pronte(d)
    print(f'stamp art: {len(done)} pronte' + (f', non trovate {len(missing)}: ' + ', '.join(missing[:20]) if missing else ''))
    return done

def pronte(d):
    return sorted(int(f.split('.')[0]) for f in os.listdir(d) if f.endswith('.webp')) if os.path.isdir(d) else []

def main():
    args = sys.argv[1:]
    out = args[0]
    lim = int(args[args.index('--max') + 1]) if '--max' in args else None
    minutes = float(args[args.index('--minuti') + 1]) if '--minuti' in args else None
    stop_at = time.monotonic() + minutes * 60 if minutes else None
    for k in SRC:
        os.makedirs(os.path.join(out, k), exist_ok=True)
    vecchie = os.path.join(out, 'art')         # illustrazioni a parte: non servono più, via anche dalla scorta
    tolte = os.path.isdir(vecchie)
    if tolte: shutil.rmtree(vecchie)
    ids = all_ids()
    if not ids:
        sys.exit('Elenco delle carte non disponibile')
    have = {k: {int(f.split('.')[0]) for f in os.listdir(os.path.join(out, k)) if f.endswith('.' + SRC[k][2])} for k in SRC}
    before = sum(len(v) for v in have.values())
    todo = [i for i in ids if any(i not in have[k] for k in kinds(i))]
    if lim is not None:
        todo = todo[:lim]
    print(f'{len(ids)} immagini nell\'elenco, già presenti: ' + ', '.join(f'{k} {len(have[k])}' for k in SRC) + f'; carte con qualcosa da scaricare {len(todo)}')
    done = [0]
    def job(cid):
        if stop_at and time.monotonic() > stop_at:
            return
        for k in kinds(cid):
            if save(cid, k, out):
                have[k].add(cid)
        done[0] += 1
        if done[0] % 500 == 0:
            print(f'  {done[0]}/{len(todo)}', flush=True)
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(job, todo))
    elenco = {k: sorted(i for i in have[k] if i in set(ids)) for k in SRC}
    elenco['fmt'] = {k: SRC[k][2] for k in SRC}
    elenco['pend'] = sorted(PEND)
    try:
        elenco['ea'] = extended(out)
    except Exception as e:         # Yugipedia non risponde: si pubblica lo stesso, con le extended art già scaricate
        print('extended art saltate:', e)
        elenco['ea'] = pronte(os.path.join(out, 'ea'))
    try:
        elenco['st'] = stamp(out)
    except Exception as e:
        print('stamp art saltate:', e)
        elenco['st'] = pronte(os.path.join(out, 'st'))
    # i vecchi JPG rimasti (carte non più scaricabili) non vanno pubblicati; solo se il lavoro è finito tutto
    for k in ([] if stop_at and time.monotonic() > stop_at else SRC):
        if SRC[k][2] != 'jpg':
            for f in os.listdir(os.path.join(out, k)):
                if f.endswith('.jpg'): os.remove(os.path.join(out, k, f))
    json.dump(elenco, open(os.path.join(out, 'elenco.json'), 'w'), separators=(',', ':'))
    print('pronte: ' + ', '.join(f'{k} {len(elenco[k])}' for k in SRC))
    if os.environ.get('GITHUB_OUTPUT'):   # per l'automazione: salvare la scorta solo se è cambiata
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            f.write(f'nuove={sum(len(v) for v in have.values()) - before + nuove[0] + tolte}\n')

if __name__ == '__main__':
    main()
