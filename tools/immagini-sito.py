"""Scarica da YGOPRODeck le illustrazioni di TUTTE le carte per il tavolo 3D (lo usa l'automazione che pubblica il sito).
Perché: YGOPRODeck non dà al browser il permesso (CORS) di usare le sue immagini in WebGL, quindi il tavolo 3D
può usare solo immagini dello stesso sito. Le immagini NON stanno nella repo: le scarica l'automazione di GitHub
(.github/workflows/pubblica.yml), le tiene da parte tra una pubblicazione e l'altra e le mette online in img/.

Uso: python3 tools/immagini-sito.py <cartella> [--max N] [--minuti M]      (servono Python 3 e Pillow)
  <cartella>/art/<id>.webp    illustrazione, 384 px, WebP (circa 24 KB; tutte insieme circa 350 MB): per gli ologrammi
                              (prima erano JPG a 280 px: i vecchi file si cancellano man mano che arrivano i nuovi)
  <cartella>/card/<id>.webp   carta intera, 360 px, WebP (circa 30 KB; tutte insieme circa 450 MB): la faccia sul tavolo
  <cartella>/elenco.json      {"art": [...], "card": [...], "fmt": {...}}: gli id disponibili e il formato dei file
Senza la carta intera il tavolo disegna una cornice (nome, Livello, ATK/DEF) con l'illustrazione vera.
Il sito intero resta sotto il limite di GitHub Pages (1 GB): circa 860 MB.
Scarica solo quello che manca. --max limita le carte nuove (per le prove); --minuti ferma il lavoro dopo M minuti
(quello che manca arriva alla pubblicazione successiva). Rispetta il limite di YGOPRODeck (20 richieste al secondo)."""
import io, json, os, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php'
# tipo → (indirizzo, larghezza, formato, qualità)
SRC = {'art': ('https://images.ygoprodeck.com/images/cards_cropped/{}.jpg', 384, 'webp', 65),
       'card': ('https://images.ygoprodeck.com/images/cards/{}.jpg', 360, 'webp', 70),
       # Magie Terreno: illustrazione a piena risoluzione (proiettata su tutto il tavolo, a 384 px era sfocata). Larghezza 0 = com'è
       'field': ('https://images.ygoprodeck.com/images/cards_cropped/{}.jpg', 0, 'webp', 88)}
FIELD = set()      # id delle Magie Terreno (solo queste hanno anche 'field')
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
        for im in c.get('card_images', []):   # comprende gli artwork alternativi
            ids.append(int(im['id']))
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

def main():
    args = sys.argv[1:]
    out = args[0]
    lim = int(args[args.index('--max') + 1]) if '--max' in args else None
    minutes = float(args[args.index('--minuti') + 1]) if '--minuti' in args else None
    stop_at = time.monotonic() + minutes * 60 if minutes else None
    for k in SRC:
        os.makedirs(os.path.join(out, k), exist_ok=True)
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
    # i vecchi JPG rimasti (carte non più scaricabili) non vanno pubblicati; solo se il lavoro è finito tutto
    for k in ([] if stop_at and time.monotonic() > stop_at else SRC):
        if SRC[k][2] != 'jpg':
            for f in os.listdir(os.path.join(out, k)):
                if f.endswith('.jpg'): os.remove(os.path.join(out, k, f))
    json.dump(elenco, open(os.path.join(out, 'elenco.json'), 'w'), separators=(',', ':'))
    print('pronte: ' + ', '.join(f'{k} {len(elenco[k])}' for k in SRC))
    if os.environ.get('GITHUB_OUTPUT'):   # per l'automazione: salvare la scorta solo se è cambiata
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            f.write(f'nuove={sum(len(v) for v in have.values()) - before}\n')

if __name__ == '__main__':
    main()
