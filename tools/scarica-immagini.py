"""Scarica da YGOPRODeck le immagini delle carte da usare come texture 3D e le salva qui nel sito.
Perché: YGOPRODeck non dà al browser il permesso (CORS) di usare le sue immagini in WebGL,
quindi le carte sul tavolo 3D possono usare solo immagini dello stesso sito.
Uso: python3 tools/scarica-immagini.py 89631139 46986414 ...   (servono Python 3 e Pillow)
Salva assets/cards/<id>.jpg (carta intera, 300 px), assets/art/<id>.jpg (illustrazione, 400 px)
e aggiorna assets/cards/elenco.json (gli id disponibili: la pagina non chiede file che non ci sono)."""
import io, json, os, sys, time, urllib.request
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = {'cards': ('https://images.ygoprodeck.com/images/cards/{}.jpg', 300),
       'art': ('https://images.ygoprodeck.com/images/cards_cropped/{}.jpg', 400)}

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'duelist-lab-3d-tools'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()

def main(ids):
    elenco_path = os.path.join(ROOT, 'assets', 'cards', 'elenco.json')
    try:
        elenco = set(json.load(open(elenco_path)))
    except Exception:
        elenco = set()
    for cid in ids:
        ok = True
        for kind, (url, w) in SRC.items():
            out = os.path.join(ROOT, 'assets', kind, f'{cid}.jpg')
            os.makedirs(os.path.dirname(out), exist_ok=True)
            if os.path.exists(out):
                continue
            try:
                im = Image.open(io.BytesIO(get(url.format(cid)))).convert('RGB')
                im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
                im.save(out, 'JPEG', quality=82, optimize=True, progressive=True)
                time.sleep(0.1)   # gentile con YGOPRODeck
            except Exception as e:
                ok = False
                print('non trovata', kind, cid, e)
        if ok:
            elenco.add(int(cid))
    json.dump(sorted(elenco), open(elenco_path, 'w'))
    print(len(elenco), 'carte disponibili')

if __name__ == '__main__':
    main([int(x) for x in sys.argv[1:]])
