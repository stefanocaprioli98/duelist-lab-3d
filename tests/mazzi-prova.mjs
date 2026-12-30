/* I deck delle prove (codici di Main ed Extra insieme): usati da partite.mjs, destiny.mjs e partita-3d.cjs */
import { COMBO_CARDS as C } from '../core/combo-libro.js';
import { H } from '../core/combo-destiny.js';
const n = (c, k) => Array(k).fill(c);
const ASH = 14558127, OGRE = 59438930, IMP = 10045474, DROLL = 94145021, ANIMA = 94259633, ONE = 2295440, FUW = 42141493;
export const SACRED = [...n(C.incisore, 2), ...n(C.hamon, 3), ...n(C.raviel, 3), C.uria, ...n(C.phara, 2), C.evocatore, C.lacrima, ...n(C.fuwalos, 3), ...n(ASH, 3), ...n(OGRE, 2),
  C.lurrie, ...n(C.martire, 3), ...n(C.rombo, 3), ...n(C.rilascio, 3), ...n(C.paradiso, 2), ONE, C.assalto, DROLL, C.purulia, C.tract, IMP, IMP,
  C.chaotic, C.desirae, C.fsLacrima, C.gustavRocket, C.gustavMax, C.perfectron, 4731783, C.wp, C.agnumday, C.sp, C.sequence, C.ip, C.requiem, ANIMA];
export const DESTINY = [H.denier, H.dogma, ...n(H.overlord, 3), H.dreadmaster, H.servant, ...n(H.malicious, 2), H.angel, H.terra, ...n(H.city, 3), ...n(H.sabatiel, 3),
  ...n(H.poly, 2), H.furnace, ...n(H.impermanence, 3), ...n(H.ash, 3), ...n(FUW, 3), ...n(H.fusionDestiny, 3), H.rota, H.droll, H.maskChange, ...n(H.ogre, 3), H.crow,
  ...n(H.dpe, 2), 69394324, ...n(H.dreadnought, 2), 93657021, 90579153, H.darkLaw, H.chaos, 69946549, 51307986, ...n(H.crusader, 2), H.decimator, H.wonder];
/* testo .ydk di uno dei deck: gli ultimi 14 (Sacred Beast) o 15 codici (Destiny HERO) sono l'Extra Deck */
export const ydk = nome => {
  const [l, extra] = nome === 'destiny' ? [DESTINY, 15] : [SACRED, 14];
  return ['#main', ...l.slice(0, -extra), '#extra', ...l.slice(-extra), '!side'].join('\n');
};
