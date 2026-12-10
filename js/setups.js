// Furniture setups: Jason's real furniture (sizes from the furniture inventory) placed in the rooms, one switchable
// layout per option. Positions are in scaled world feet (the same space as the walls). 1 unit = 1 ft.
import { GY } from './site.js';

export const DIMS = { // [length, width] in ft
  queen: [6.63, 4.96], full: [6.21, 4.46], stand: [1.31, 0.98], desk: [5, 2.5], chair: [2.3, 2.3],
  relatera: [3.85, 1.97], linnmon: [3.28, 1.97], couch: [7, 3], tv: [4.04, 0.6], table: [6, 3.3], flag: [10, 6] };
export const SETUPS = {
  beds: { name: 'Beds only', text: 'A queen bed in each of the 4 bedrooms and the full bed in the office / bedroom.' },
  b6: { name: '6 beds', text: 'All 6 beds in use: 4 queens in the 4 bedrooms, the full bed in the office/bedroom, 1 queen in the family room. Desks: den 4, dining 3, living room 3. The living room keeps 2 couches and the TV. Nothing spare.' },
  a5: { name: '5 beds A', text: '5 beds: 4 queens in the bedrooms, the full bed in the office/bedroom (with the IKEA sit/stand desk). Desks: den 4, family room 6. Dining room stays a dining room, living room stays a lounge. 1 queen spare, stored in the basement.' },
  b5: { name: '5 beds B', text: '5 beds: 4 queens in the bedrooms, 1 queen in the family room. Office wing at the front with its own door: den 5 desks, office room 2, dining room 3. The full bed is spare, stored in the basement.' },
  b4: { name: '4 beds', text: '4 queens in the 4 bedrooms. The office/bedroom is a call room with the two IKEA desks. Desks: den 4, family room 6. Dining room and living room stay as they are. 1 queen and the full bed spare, stored in the basement.' },
};
export const items = [];
export const groupKey = (S, level) => 'su_' + S + '_' + level;   // level: 0 main, 1 upper, b basement

export function buildSetups(B) {
  const bx = (g, key, cx, cz, w, d, y0, y1) => B.box(g, key, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y0, y1);
  const note = (S, room, label) => items.push({ S, room, label });
  // along: 'x' = long side runs along x. head: +1 = headboard at the + end of the long side, -1 at the - end
  function bed(S, room, g, cx, cz, along, kind, head, y = 0, stands = true) {
    const [L, Wd] = DIMS[kind], w = along === 'x' ? L : Wd, d = along === 'x' ? Wd : L;
    bx(g, 'furnDark', cx, cz, w, d, y, y + 1.17); bx(g, 'bedding', cx, cz, w - 0.1, d - 0.1, y + 1.17, y + 2.17);
    const hx = along === 'x' ? cx + head * (L / 2 - 0.1) : cx, hz = along === 'x' ? cz : cz + head * (L / 2 - 0.1);
    bx(g, 'furnWood', hx, hz, along === 'x' ? 0.2 : Wd, along === 'x' ? Wd : 0.2, y, y + 3.2);
    [-1, 1].forEach(s => { const px = along === 'x' ? cx + head * (L / 2 - 1.3) : cx + s * Wd / 4, pz = along === 'x' ? cz + s * Wd / 4 : cz + head * (L / 2 - 1.3);
      bx(g, 'paint', px, pz, along === 'x' ? 1.6 : Wd / 2 - 0.3, along === 'x' ? Wd / 2 - 0.3 : 1.6, y + 2.17, y + 2.5); });
    note(S, room, kind === 'queen' ? 'queen bed 202 x 151 cm' : 'full bed 189 x 136 cm');
    if (stands) {
      [-1, 1].forEach(s => { const nx = along === 'x' ? cx + head * (L / 2 - 0.49) : cx + s * (Wd / 2 + 0.66), nz = along === 'x' ? cz + s * (Wd / 2 + 0.66) : cz + head * (L / 2 - 0.49);
        bx(g, 'furnWood', nx, nz, along === 'x' ? 0.98 : 1.31, along === 'x' ? 1.31 : 0.98, y, y + 1.95); });
      note(S, room, '2 nightstands 40 x 30 cm');
    }
  }
  function chair(g, cx, cz, y = 0) { bx(g, 'fabric', cx, cz, 2.3, 2.3, y + 1.2, y + 1.5); bx(g, 'furnDark', cx, cz, 1.6, 1.6, y, y + 1.2); bx(g, 'fabric', cx, cz, 2.1, 0.35, y + 1.5, y + 3); }
  function chairZ(g, cx, cz, y = 0) { bx(g, 'fabric', cx, cz, 2.3, 2.3, y + 1.2, y + 1.5); bx(g, 'furnDark', cx, cz, 1.6, 1.6, y, y + 1.2); bx(g, 'fabric', cx, cz, 0.35, 2.1, y + 1.5, y + 3); }
  // desk: along 'x' means the long side runs along x; side = which side the chair sits on (+1 / -1 on the other axis)
  function desk(S, room, g, cx, cz, along, side, kind = 'desk', y = 0) {
    const [L, Wd] = DIMS[kind], w = along === 'x' ? L : Wd, d = along === 'x' ? Wd : L;
    bx(g, kind === 'desk' ? 'counter' : 'paint', cx, cz, w, d, y + 2.35, y + 2.5);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, 'darkMetal', cx + a * (w / 2 - 0.15), cz + b * (d / 2 - 0.15), 0.2, 0.2, y, y + 2.35));
    const off = Wd / 2 + 1.2;
    if (along === 'x') chair(g, cx, cz + side * off, y); else chairZ(g, cx + side * off, cz, y);
    note(S, room, kind === 'desk' ? 'desk 152 x 76 cm + chair' : kind === 'relatera' ? 'IKEA sit/stand desk 117 x 60 cm + chair' : 'IKEA desk 100 x 60 cm + chair');
  }
  function couch(S, room, g, cx, cz, along, back, y = 0) {
    const w = along === 'x' ? 7 : 3, d = along === 'x' ? 3 : 7;
    bx(g, 'fabric', cx, cz, w, d, y, y + 1.5);
    bx(g, 'fabric', along === 'x' ? cx : cx + back * 1.25, along === 'x' ? cz + back * 1.25 : cz, along === 'x' ? 7 : 0.5, along === 'x' ? 0.5 : 7, y + 1.5, y + 2.7);
    note(S, room, 'couch');
  }
  function tv(S, room, g, cx, cz, along, y = 0) {
    bx(g, 'furnDark', cx, cz, along === 'x' ? 4.04 : 0.6, along === 'x' ? 0.6 : 4.04, y, y + 2.3);
    bx(g, 'darkMetal', cx, cz, along === 'x' ? 4.04 : 0.15, along === 'x' ? 0.15 : 4.04, y + 2.3, y + 4.6);
    note(S, room, '55 in TV on a stand (123 cm wide)');
  }
  function table(S, room, g, cx, cz, y = 0) {
    bx(g, 'furnWood', cx, cz, 6, 3.3, y + 2.3, y + 2.5); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => bx(g, 'furnWood', cx + a * 2.7, cz + b * 1.35, 0.25, 0.25, y, y + 2.3));
    [[-1.4, -2.8], [1.4, -2.8], [-1.4, 2.8], [1.4, 2.8]].forEach(([a, b]) => chair(g, cx + a, cz + b, y)); [[-4.15, 0], [4.15, 0]].forEach(([a, b]) => chairZ(g, cx + a, cz + b, y));
    note(S, room, 'dining table + 6 chairs');
  }
  function flag(S, room, g, cx, cz, y = 0) { bx(g, 'flag', cx, cz, 10, 0.1, y + 2, y + 8); note(S, room, 'US flag 305 x 183 cm on the wall'); }
  function spare(S, g, list) { list.forEach((kind, i) => { const [L, Wd] = DIMS[kind]; bx(g, 'furnDark', 9 + i * 7.5, 30.5, L, Wd, -8, -6.8); bx(g, 'bedding', 9 + i * 7.5, 30.5, L - 0.1, Wd - 0.1, -6.8, -5.8); note(S, 'base', 'spare ' + kind + ' bed, stored'); }); }

  // pieces shared by several setups
  const bedrooms4 = (S, g0, g1) => {
    bed(S, 'bedR', g1, 25.63, 23.65, 'x', 'queen', +1, 10);   // large bedroom, headboard on the bath wall
    bed(S, 'bedL', g1, 53.4, 21.5, 'x', 'queen', +1, 10);     // corner bedroom, headboard on the far wall
    bed(S, 'bedF', g0, 45.4, 22.9, 'x', 'queen', -1);         // front bedroom, headboard on the living room wall
    bed(S, 'bedB', g0, 53.4, 45.9, 'x', 'queen', +1);         // back bedroom, headboard on the far wall
  };
  const denOffice = (S, g, five = false) => { [6.5, 11.5].forEach(x => { desk(S, 'den', g, x, 16.25, 'x', -1); desk(S, 'den', g, x, 18.75, 'x', +1); }); if (five) desk(S, 'den', g, 1.6, 23.5, 'z', +1); tv(S, 'den', g, 12, 10.95, 'x'); };
  const familyOffice = (S, g) => [27, 32, 37].forEach(x => { desk(S, 'family', g, x, 45.25, 'x', -1); desk(S, 'family', g, x, 47.75, 'x', +1); });
  const diningOffice = (S, g) => [3, 8, 13].forEach(x => desk(S, 'dining', g, x, 27.75, 'x', +1));
  const livingBase = (S, g, secondCouch = true) => {
    tv(S, 'living', g, 17.3, 26, 'z'); couch(S, 'living', g, 26, 26, 'z', +1); bx(g, 'furnWood', 21.3, 26, 3.5, 2, 0, 1.4);
    if (secondCouch) couch(S, 'living', g, 23.5, 32.5, 'x', +1);
    flag(S, 'living', g, 22.5, 38.6);
  };

  { const S = 'beds', g0 = groupKey(S, 0), g1 = groupKey(S, 1);
    bedrooms4(S, g0, g1); bed(S, 'office', g0, 3.46, 5.1, 'x', 'full', -1); }
  { const S = 'b6', g0 = groupKey(S, 0), g1 = groupKey(S, 1);
    bedrooms4(S, g0, g1); bed(S, 'office', g0, 3.46, 5.1, 'x', 'full', -1); bed(S, 'family', g0, 38.1, 46.5, 'x', 'queen', +1);
    denOffice(S, g0); diningOffice(S, g0); [21, 26, 31].forEach(x => desk(S, 'living', g0, x, 35.5, 'x', -1));
    livingBase(S, g0, false); couch(S, 'living', g0, 33, 22, 'x', -1); }
  { const S = 'a5', g0 = groupKey(S, 0), g1 = groupKey(S, 1), gb = groupKey(S, 'b');
    bedrooms4(S, g0, g1); bed(S, 'office', g0, 3.46, 5.1, 'x', 'full', -1); desk(S, 'office', g0, 9.4, 8.6, 'x', -1, 'relatera');
    denOffice(S, g0); familyOffice(S, g0); table(S, 'dining', g0, 8.2, 32); livingBase(S, g0); spare(S, gb, ['queen']); }
  { const S = 'b5', g0 = groupKey(S, 0), g1 = groupKey(S, 1), gb = groupKey(S, 'b');
    bedrooms4(S, g0, g1); bed(S, 'family', g0, 38.1, 46.5, 'x', 'queen', +1);
    denOffice(S, g0, true); diningOffice(S, g0); [3.5, 9].forEach(x => desk(S, 'office', g0, x, 1.6, 'x', +1));
    livingBase(S, g0); spare(S, gb, ['full']); }
  { const S = 'b4', g0 = groupKey(S, 0), g1 = groupKey(S, 1), gb = groupKey(S, 'b');
    bedrooms4(S, g0, g1); desk(S, 'office', g0, 3, 1.35, 'x', +1, 'relatera'); desk(S, 'office', g0, 8.5, 1.35, 'x', +1, 'linnmon');
    denOffice(S, g0); familyOffice(S, g0); table(S, 'dining', g0, 8.2, 32); livingBase(S, g0); spare(S, gb, ['queen', 'full']); }
}

// Outdoor gym in the back garden behind the patio: punching bag on a frame, pull-up tower, 3 x 3 m mat. Shown in every setup.
export const GYM = { x: 51, z: 66 };
export function buildGym(B) {
  const g = 'garden', { x, z } = GYM, y = GY;
  B.box(g, 'darkMetal', x - 5, z - 5, x + 5, z + 5, y - 0.05, y + 0.45);
  [[x - 3, z - 3], [x - 3, z + 3]].forEach(([px, pz]) => B.box(g, 'darkMetal', px - 0.2, pz - 0.2, px + 0.2, pz + 0.2, y, y + 8.5));
  B.box(g, 'darkMetal', x - 3.2, z - 3.2, x - 2.8, z + 3.2, y + 8.5, y + 8.9);
  B.box(g, 'bag', x - 3.6, z - 0.6, x - 2.4, z + 0.6, y + 2.5, y + 6);
  B.box(g, 'metal', x - 3.03, z - 0.03, x - 2.97, z + 0.03, y + 6, y + 8.5);
  [[x + 2, z - 1.5], [x + 4, z - 1.5], [x + 2, z + 1.5], [x + 4, z + 1.5]].forEach(([px, pz]) => B.box(g, 'darkMetal', px - 0.15, pz - 0.15, px + 0.15, pz + 0.15, y, y + 7.5));
  B.box(g, 'darkMetal', x + 1.8, z - 1.6, x + 4.2, z - 1.4, y + 7.3, y + 7.5); B.box(g, 'darkMetal', x + 1.8, z + 1.4, x + 4.2, z + 1.6, y + 7.3, y + 7.5);
  B.box(g, 'darkMetal', x + 1.8, z - 1.6, x + 2.2, z + 1.6, y + 7.3, y + 7.5); B.box(g, 'darkMetal', x + 3.8, z - 1.6, x + 4.2, z + 1.6, y + 7.3, y + 7.5);
}

export function furnList(setup, rm) {
  if (!setup) return '';
  const counts = {}; items.filter(i => i.S === setup && i.room === rm.id).forEach(i => counts[i.label] = (counts[i.label] || 0) + 1);
  const keys = Object.keys(counts); if (!keys.length) return '';
  return 'Furniture: ' + keys.map(k => (counts[k] > 1 ? counts[k] + ' x ' : '') + k).join(' | ');
}
