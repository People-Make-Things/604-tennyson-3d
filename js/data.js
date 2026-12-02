// House data for the textured model. Rooms, doors and sizes come from the listing floor plan (Blu Skye Media),
// the same data as classic.html. Coordinates below are written in plan feet and scaled (KX, KZ) so rooms match
// the sizes written on the plan. 1 unit = 1 ft; x runs along Tennyson Ave (0 = wall facing Webster St), z away from the street.
export const KX = 0.93, KZ = 0.95;
export const sx = x => +(x * KX).toFixed(3), sz = z => +(z * KZ).toFixed(3);
const sr = r => [sx(r[0]), sz(r[1]), sx(r[2]), sz(r[3])];
export const FY = { '-1': -8, 0: 0, 1: 10 };
const C = { wall:'paint', den:'paneling', bathG:'paintGreen', half:'paintGrey', oak:'oak', oakDark:'oakDark', terra:'terra', tileBlue:'tileHex',
  tileBeige:'tileBeige', tileWhite:'tileWhite', brick:'brick', deck:'deck', grass:'grass', grass2:'grass', concrete:'concrete', gravel:'gravel', slab:'foundation', cwall:'paintGrey' };
export const YARD = ['front', 'garden', 'side'];
const RAW_ROOMS = [
 // ground floor
 {id:'living',f:0,r:[17.7,20.6,40.9,41.1],dims:'22 x 19',name:'Living room',floor:C.oak,lbl:[30,30],
  desc:'Largest room on the main level. Fireplace on the back wall, the stair up along the east wall with the basement stair behind it. Double doors to the dining room, a door to the den and a door to the family room.',
  idea:'Living room / lounge', imgs:['z07','z08','v018','v019','v056'], t:16},
 {id:'entry',f:0,r:[20.7,15.4,28.1,20.6],name:'Entry',floor:C.oak,
  desc:'Small front hall right behind the main door, with a coat closet. It opens straight into the living room.', imgs:['v016','v018'], t:12},
 {id:'clE',f:0,r:[17.7,15.4,20.7,20.6],name:'Closet',floor:C.oak,mini:true,desc:'Coat closet by the front door.',imgs:[],t:null},
 {id:'den',f:0,r:[0,10.8,17.7,27.5],dims:'15.5 x 15.5',name:'Den',floor:C.oakDark,wall:C.den,
  desc:'Wood-paneled room with a stone fireplace, built-in shelves and windows on the Webster St side. Has its own side door off the front porch, and opens to the living room, dining room and the office.',
  idea:'Office', imgs:['z09','v030','v032','v034'], t:28},
 {id:'office',f:0,r:[0,0,14.2,10.8],dims:'14 x 10',name:'Office / bedroom',floor:C.oak,
  desc:'Front corner room with a bay window, its own closet and a half bath. Counts as one of the 5 bedrooms.',
  idea:'Office or guest room', imgs:[], t:null},
 {id:'half',f:0,r:[14.2,0,17.7,5.1],name:'Half bath',floor:C.tileBeige,wall:C.half,
  desc:'Powder room off the office/bedroom, with a wall-mounted sink and toilet.', imgs:['v047'], t:42},
 {id:'clO',f:0,r:[14.2,5.1,17.7,10.8],name:'Closet',floor:C.oak,mini:true,desc:'Office/bedroom closet.',imgs:[],t:null},
 {id:'dining',f:0,r:[0,27.5,17.7,39.7],dims:'15.5 x 11',name:'Dining room',floor:C.oak,
  desc:'Formal dining room between the den and the kitchen, with built-in cabinets. Double doors to the living room and a side door outside.',
  idea:'Meeting room', imgs:['z06'], t:56},
 {id:'kitchen',f:0,r:[0,39.7,17.7,52.1],more:[[7.2,52.1,17.7,58.5]],dims:'16 x 17.5',name:'Kitchen / breakfast nook',floor:C.terra,lbl:[9,46],
  desc:'Kitchen with a breakfast nook in the back bump-out. Vaulted ceiling with skylights, terracotta tile floor, oak cabinets and a peninsula toward the dining room. A door in the nook goes out to the back steps.',
  imgs:['z04','z03','z05','v080','v081','v082','v083'], t:60},
 {id:'laundry',f:0,r:[17.7,41.1,24.4,49.2],name:'Laundry',floor:C.terra,
  desc:'Washer and dryer between the kitchen and the family room, with a door to each.', imgs:['v086'], t:84},
 {id:'family',f:0,r:[24.4,41.1,44.9,57.7],dims:'19 x 15.5',name:'Family room',floor:C.oak,
  desc:'Back room with a beamed ceiling and French doors to the back steps and garden. The roof terrace sits on top of it.',
  idea:'Team lounge', imgs:['z11','v090','v092','v094'], t:88},
 {id:'mstair',f:0,r:[40.9,20.6,44.9,30.8],name:'Stairs',floor:C.oak,mini:true,nofloor:true,desc:'Main stair up to the bedrooms, open to the living room above a closed side wall. The basement stair runs underneath it.',imgs:['z07'],t:null},
 {id:'vest',f:0,r:[40.9,30.8,44.9,41.1],name:'Stair hall',floor:C.oak,mini:true,desc:'Short hall behind the door next to the stair: basement stair door on the left, family room door on the right, bedroom hall straight on.',imgs:[],t:null},
 {id:'hall',f:0,r:[44.9,31.6,51.8,41.1],name:'Hall',floor:C.oak,
  desc:'Small hall off the living room that links the two main-level bedrooms and the full bath. Has a linen closet.', imgs:[], t:null},
 {id:'clH',f:0,r:[49.1,38.2,51.8,41.1],name:'Closet',floor:C.oak,mini:true,desc:'Hall closet.',imgs:[],t:null},
 {id:'bathG',f:0,r:[51.8,34.2,61.4,41.1],name:'Full bath',floor:C.tileBlue,wall:C.bathG,
  desc:'Main-level full bath. Green botanical wallpaper, white subway tile, pedestal sink, toilet and tub.',
  imgs:['z12','v106','v108','v110'], t:102},
 {id:'bedB',f:0,r:[44.9,41.1,61.4,51.8],dims:'15 x 10',name:'Back bedroom',floor:C.oak,
  desc:'Main-level bedroom at the back corner with a closet and French doors to the patio.', imgs:[], t:null},
 {id:'clB',f:0,r:[58.4,41.1,61.4,45.5],name:'Closet',floor:C.oak,mini:true,desc:'Back bedroom closet.',imgs:[],t:null},
 {id:'bedF',f:0,r:[44.9,16.5,61.4,31.6],dims:'15 x 14',name:'Front bedroom',floor:C.oak,
  desc:'Main-level front corner bedroom with a wall of closets. The photo match is a best guess from the tour order.', imgs:['z13'], t:112},
 {id:'clF',f:0,r:[51.8,31.6,61.4,34.2],name:'Closet',floor:C.oak,mini:true,desc:'Front bedroom closets.',imgs:[],t:null},
 // upstairs
 {id:'landing',f:1,r:[38.3,20.6,44.9,33.5],name:'Stair landing',floor:C.oak,hole:[40.9,20.6,44.6,30.8],lbl:[39.6,31.9],
  desc:'Top of the stair. Doors to both bedrooms, the bath and the roof terrace.', imgs:['v140','v128','v124'], t:122},
 {id:'bedR',f:1,r:[17.4,20.6,31.5,33.5],more:[[17.4,12.5,28.1,20.6],[31.5,27,38.3,33.5]],dims:'18 x 18',name:'Large bedroom',floor:C.oak,lbl:[25,26],
  desc:'Largest bedroom, on the Webster St side under the roof. Three walk-in closets and a dormer window to the front.',
  imgs:['z14','v137','v142','v138','v141'], t:134},
 {id:'wicA',f:1,r:[17.4,28.6,24.4,33.5],name:'WIC',floor:C.oak,mini:true,desc:'Walk-in closet.',imgs:[],t:null},
 {id:'wicB',f:1,r:[17.4,12.5,24.4,19.1],name:'WIC',floor:C.oak,mini:true,desc:'Walk-in closet.',imgs:[],t:null},
 {id:'wicC',f:1,r:[24.4,12.5,28.1,16],name:'WIC',floor:C.oak,mini:true,desc:'Walk-in closet.',imgs:[],t:null},
 {id:'bedL',f:1,r:[44.9,16.5,61.4,33.5],dims:'15 x 15',name:'Corner bedroom',floor:C.oak,
  desc:'Upstairs bedroom on the northeast corner with a walk-in closet and a front dormer. No clear photo of this room in the tour.', imgs:[], t:null},
 {id:'wicL',f:1,r:[55.1,28.3,61.4,33.5],name:'WIC',floor:C.oak,mini:true,desc:'Walk-in closet.',imgs:[],t:null},
 {id:'bathU',f:1,r:[31.5,20.6,38.3,27],name:'Full bath (upstairs)',floor:C.tileWhite,
  desc:'Tub with hand shower under the roof slope, cast-iron wall sink and toilet. Between the two upstairs bedrooms.', imgs:['z10','v151','v153'], t:146},
 // basement
 {id:'bsdown',f:-1,r:[40.9,20.6,44.9,26.9],name:'Basement stair',floor:C.slab,wall:C.cwall,mini:true,desc:'Bottom of the basement stair, under the main stair.',imgs:[],t:null},
 {id:'base',f:-1,r:[3.5,26.9,45.8,43.1],dims:'39 x 15',name:'Unfinished basement',floor:C.slab,wall:C.cwall,lbl:[24,35],
  desc:'Unfinished basement under the living and dining rooms. The stair comes down from behind the main stair in the living room. Where it sits under the house is read from the plan, which draws it apart from the other levels.', imgs:[], t:null},
 // outside
 {id:'porch',f:0,r:[17.7,9.5,28.1,15.4],name:'Front porch',floor:C.brick,out:true,lbl:[22.9,11.5],
  desc:'Brick porch at the end of the front walk, tucked next to the gabled den wing. The main door (red, with glass side panels) is straight ahead. A second door on the right side goes into the den.', imgs:['z01','v014','v016'], t:10},
 {id:'patio',f:0,r:[44.9,51.8,56.1,57.3],name:'Patio',floor:C.brick,out:true,
  desc:'Small patio outside the back bedroom French doors.', imgs:[], t:null},
 {id:'stoopF',f:0,r:[31.4,57.7,37.4,62.4],name:'Back steps',floor:C.brick,out:true,
  desc:'Landing outside the family room French doors.', imgs:[], t:null},
 {id:'stoopK',f:0,r:[10.5,58.5,16.6,63],name:'Kitchen steps',floor:C.brick,out:true,
  desc:'Landing outside the breakfast nook door, next to the wisteria pergola.', imgs:[], t:null},
 {id:'terrace',f:1,r:[24.4,33.5,44.9,54.8],dims:'19.5 x 20.5',name:'Roof terrace',floor:C.deck,out:true,
  desc:'Large roof terrace on top of the family room, reached through a door from the stair landing.', imgs:['v133'], t:128},
 {id:'pergola',f:0,raw:true,r:[-1,56,18.4,67],name:'Wisteria pergola',floor:C.brick,out:true,
  desc:'Wooden pergola wrapped in old wisteria behind the kitchen. Its spot is approximate.', imgs:['v074','v078'], t:72},
 {id:'front',f:0,r:[-40,-35,66,-3],name:'Front yard',floor:C.grass,out:true,
  desc:'Lawn on Tennyson Ave, straight concrete walk from the gate to the porch steps, shrubs and maples along the house.', imgs:['z01'], t:0},
 {id:'garden',f:0,r:[-40,66,80,118],name:'Back garden',floor:C.grass,out:true,
  desc:'Big lawn with curved brick paths, brick terraces and tall redwoods. Listing: owner pays yard service.', imgs:['z02','v184','v186'], t:180},
 {id:'side',f:0,r:[66,-35,76,62],name:'Driveway / side yard',floor:C.gravel,out:true,
  desc:'Off-street parking and a stepping-stone side path. Listing mentions a Tesla charger on site. Which side the driveway is on is an estimate.', imgs:['v174','v178'], t:166},
];
const RAW_OPEN = [
 [0,'v',40.9,25.7,10.2,'gap'], [0,'v',40.9,33,2.8,'door'], [0,'h',30.8,42.75,2.6,'cdoor'], [-1,'h',26.9,42.9,4,'gap'],
 // ground: doors and openings
 [0,'h',15.4,24.4,6.2,'front'], [0,'h',20.6,24.4,5,'open'], [0,'v',20.7,18,2.2,'door'], [0,'v',17.7,12.5,2.8,'door'], [0,'v',17.7,23.5,2.8,'door'],
 [0,'v',17.7,33,5,'open'], [0,'h',27.5,12.4,2.6,'door'], [0,'h',10.8,2.7,2.6,'door'], [0,'v',14.2,3.4,2.2,'door'], [0,'v',14.2,7.3,2.2,'door'],
 [0,'h',39.7,15.5,3.4,'open'], [0,'h',39.7,3,3.4,'open'], [0,'v',0,37.8,3,'door'], [0,'h',52.1,12.45,10.5,'gap'], [0,'h',58.5,13.5,3,'door'],
 [0,'v',17.7,43.3,2.6,'door'], [0,'v',24.4,43.3,2.6,'door'], [0,'h',41.1,42.9,2.6,'door'], [0,'h',57.7,34.4,4.5,'french'],
 [0,'v',44.9,40,2.2,'open'], [0,'v',51.8,36.4,2.4,'door'], [0,'h',31.6,46.6,2.8,'door'], [0,'h',41.1,46.9,2.8,'door'],
 [0,'h',51.8,51.8,4.5,'french'], [0,'h',31.6,56.6,7,'open'], [0,'v',58.4,43.3,2.4,'door'], [0,'v',49.1,39.6,2.2,'door'], [0,'v',24.4,53,3,'win'],
 // ground: windows
 [0,'h',0,7,4,'win'], [0,'v',0,2.6,2.4,'win'], [0,'v',0,6.8,2.4,'win'],
 [0,'v',0,12.5,3,'win'], [0,'v',0,17.5,3,'win'], [0,'v',0,22.5,3,'win'], [0,'v',0,31,3,'win'], [0,'v',0,34.5,2.4,'win'], [0,'v',0,46,4,'win'],
 [0,'h',20.6,32,4,'win'], [0,'h',20.6,37,3,'win'], [0,'h',20.6,42.9,2.6,'win'],
 [0,'h',16.5,53,4,'win'], [0,'v',61.4,21,3,'win'], [0,'v',61.4,26.5,3,'win'], [0,'v',61.4,37.5,2.4,'win'], [0,'v',61.4,48,3,'win'],
 [0,'h',57.7,27.5,3,'win'], [0,'h',57.7,41.5,3,'win'], [0,'v',44.9,54.5,2.6,'win'], [0,'h',58.5,9.5,2.6,'win'], [0,'h',52.1,3.5,3,'win'],
 // upstairs
 [1,'h',33.5,40.6,3.2,'french'], [1,'v',44.9,31.8,2.6,'door'], [1,'v',38.3,29.4,2.6,'door'], [1,'v',38.3,23.5,2.4,'door'],
 [1,'h',20.6,22.75,10.7,'gap'], [1,'v',31.5,30.25,6.5,'gap'], [1,'h',20.6,30,2.4,'win'], [1,'h',20.6,35,2.4,'win'], [1,'h',20.6,42.6,2.4,'win'], [1,'h',28.3,57.5,2.2,'door'], [1,'h',28.6,21,2.2,'door'], [1,'h',19.1,21,2.2,'door'], [1,'h',16,26.3,2.2,'door'],
 [1,'h',12.5,26.25,2.6,'win'], [1,'h',16.5,53,3.6,'win'],
 [1,'v',17.4,23.5,2.6,'win'], [1,'v',61.4,21,3,'win'], [1,'v',61.4,25.5,3,'win'],
];

export const ROOMS = RAW_ROOMS.map(rm => (YARD.includes(rm.id) || rm.raw) ? rm : { ...rm, r: sr(rm.r), more: rm.more && rm.more.map(sr), hole: rm.hole && sr(rm.hole), lbl: rm.lbl && [sx(rm.lbl[0]), sz(rm.lbl[1])] });
export const rectsOf = rm => [rm.r, ...(rm.more || [])];
// openings: [floor, 'h' (wall at z=const) | 'v' (wall at x=const), at, center, width, type]
export const OPEN = RAW_OPEN.map(([f, k, at, c, w, t]) => k === 'h' ? [f, k, sz(at), sx(c), +(w * KX).toFixed(3), t] : [f, k, sx(at), sz(c), +(w * KZ).toFixed(3), t]);
// Main-level outer wall line (clockwise, plan feet), used for foundation, siding infill and corner boards.
export const OUTLINE = [[0,0],[17.7,0],[17.7,15.4],[28.1,15.4],[28.1,20.6],[44.9,20.6],[44.9,16.5],[61.4,16.5],[61.4,51.8],[44.9,51.8],[44.9,57.7],
  [24.4,57.7],[24.4,49.2],[17.7,49.2],[17.7,58.5],[7.2,58.5],[7.2,52.1],[0,52.1]].map(([x, z]) => [sx(x), sz(z)]);
