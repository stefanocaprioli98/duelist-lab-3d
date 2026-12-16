"""Scarica da YGOPRODeck le illustrazioni di TUTTE le carte per il tavolo 3D (lo usa l'automazione che pubblica il sito).
Perché: YGOPRODeck non dà al browser il permesso (CORS) di usare le sue immagini in WebGL, quindi il tavolo 3D
può usare solo immagini dello stesso sito. Le immagini NON stanno nella repo: le scarica l'automazione di GitHub
(.github/workflows/pubblica.yml), le tiene da parte tra una pubblicazione e l'altra e le mette online in img/.

Uso: python3 tools/immagini-sito.py <cartella> [--max N] [--minuti M]      (servono Python 3 e Pillow)
  <cartella>/art/<id>.jpg     illustrazione, 280 px (circa 17 KB; tutte insieme circa 250 MB)
  <cartella>/elenco.json      {"art": [...]}: gli id disponibili (la pagina non chiede file che non ci sono)
Solo le illustrazioni: sul tavolo la carta è una cornice disegnata (nome, Livello, ATK/DEF) con l'illustrazione vera,
l'ologramma usa la stessa illustrazione. La carta intera si vede nella mano e nelle schede, da YGOPRODeck.
Scarica solo quello che manca. --max limita le carte nuove (per le prove); --minuti ferma il lavoro dopo M minuti
(quello che manca arriva alla pubblicazione successiva). Rispetta il limite di YGOPRODeck (20 richieste al secondo)."""
import io, json, os, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php'
SRC = {'art': ('https://images.ygoprodeck.com/images/cards_cropped/{}.jpg', 280)}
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
    return sorted(set(ids))

def save(cid, kind, out):
    path = os.path.join(out, kind, f'{cid}.jpg')
    if os.path.exists(path):
        return True
    url, w = SRC[kind]
    raw = get(url.format(cid))
    if not raw:
        return False
    try:
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        tmp = path + '.tmp'
        im.save(tmp, 'JPEG', quality=70, optimize=True, progressive=True)
        os.replace(tmp, path)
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
    have = {k: {int(f[:-4]) for f in os.listdir(os.path.join(out, k)) if f.endswith('.jpg')} for k in SRC}
    todo = [i for i in ids if any(i not in have[k] for k in SRC)]
    if lim is not None:
        todo = todo[:lim]
    print(f'{len(ids)} immagini nell\'elenco, già presenti {len(have["art"])}, da scaricare {len(todo)}')
    done = [0]
    def job(cid):
        if stop_at and time.monotonic() > stop_at:
            return
        for k in SRC:
            if save(cid, k, out):
                have[k].add(cid)
        done[0] += 1
        if done[0] % 500 == 0:
            print(f'  {done[0]}/{len(todo)}', flush=True)
    with ThreadPoolExecutor(8) as ex:
        list(ex.map(job, todo))
    elenco = {k: sorted(i for i in have[k] if i in set(ids)) for k in SRC}
    json.dump(elenco, open(os.path.join(out, 'elenco.json'), 'w'), separators=(',', ':'))
    print(f'pronte {len(elenco["art"])} illustrazioni')
    if os.environ.get('GITHUB_OUTPUT'):   # per l'automazione: salvare la scorta solo se è cambiata
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f:
            f.write(f'nuove={sum(1 for i in todo if all(i in have[k] for k in SRC))}\n')

if __name__ == '__main__':
    main()
