# 604 Tennyson Ave, Palo Alto: 3D house model

Live: https://604-tennyson-3d-nine.vercel.app

A browser 3D model of 604 Tennyson Ave, Palo Alto, CA 94301, on the corner of Tennyson Ave and Webster St. It has 5 bedrooms, 2.5 baths, about 3,078 sq ft and three levels (main, upper and an unfinished basement). Click a room to see its photos and jump to that spot in the house tour video. You can also walk through the house (F switches level), split the levels apart, view the basement on its own, show the roof and furniture, and download a .glb file.

## Two versions

- `index.html`: the textured version. It uses Alex's design from 604-tennyson-real.vercel.app (WebGPU renderer, textured materials, lap siding and shingles, real tree models, sky, time-of-day light, camera presets and the yard), with this repo's floor plan: rooms, doors, levels, basement, roof terrace, front door and sizes. Code is in `js/`, textures, trees and sky in `assets/`. Room data is in `js/data.js`.
- `classic.html`: the simple version (plain Three.js, loads fast, works without WebGPU).

## What is measured and what is estimated

| Part | Source | Accuracy |
|-|-|-|
| Outer walls (footprint) | City of Palo Alto building outline, via OpenStreetMap way 231878571 | Measured roof edge, 2,761 sq ft, about 61 x 58 ft. The walls sit inside it: the model's walls are about 57 x 55 ft |
| Which way the house faces, corner side | Outline plus street data | Measured. Front faces Tennyson, the den wing faces Webster |
| Roof shape, 3 front dormers, kitchen skylights, back balcony, wisteria spot | Esri World Imagery aerial photo (zoom 20), lined up with the outline | Read from the photo. Heights and pitch are estimates |
| Rooms, sizes, doors, closets, stairs, upper level, roof terrace, basement | Listing floor plan by Blu Skye Media (`source/floor-plan/`), added Dec 1, 2026 | From the plan. The plan says its sizes are approximate. It is mirrored left to right and stretched about 6% so it fits the measured outline |
| Where the basement sits under the house | Plan draws it apart from the other levels; placed by its stair | Estimate |
| Which photo belongs to which room | Tour video order + listing photos | Mostly clear; the front bedroom and upstairs bedroom photos are best guesses |
| Driveway side | Not visible in any source | Guess |

Version history: v1 (Nov 26) guessed the rooms from the video. v2 (Nov 26) moved the outer walls and roof onto the city outline and aerial photo. v3 (Dec 1) rebuilds every room from the listing floor plan: the upstairs is 2 bedrooms, a bath and a big roof terrace (not 3 bedrooms and a balcony), the main level has 3 bedrooms including the office, and the basement is new. Same day: the main door now faces the street at the end of the front walk (red door with glass side panels, from the listing photo), with the den's side door off the same porch. The old porch in front of the living room was removed (it does not exist), and the upstairs bedroom and bath now sit on the living room's front wall instead of hanging over that spot. Later the same day the whole house was scaled down (x 0.93 along Tennyson, x 0.95 in depth) so the rooms match the sizes written on the floor plan, within about 1 ft. Before that, rooms were 1 to 2 ft too big each way, because the city outline follows the roof edge (eaves included), not the walls. Room sizes now show in meters and feet. Pre-rescale version: tag `archive/before-rescale-2026-12-01`. Earlier versions are kept as git tags `archive/before-footprint-rebuild-2026-11-26` and `archive/before-floor-plan-2026-12-01`.

## Furniture setups (Dec 3, 2026)

The textured model has a "Furniture setup" switch with four layouts built from Jason's real furniture (sizes from `~/Aside/documents/palo-alto-house-furniture/furniture-inventory.md`): 5 queen beds 202 x 151 cm, 1 full bed 189 x 136 cm, 5 nightstands 40 x 30 cm, about 10 warehouse desks 152 x 76 cm with 70 x 70 cm chairs, two IKEA desks (117 x 60 and 100 x 60 cm), 2 couches (size unknown, drawn 213 x 91 cm), 2 TVs 123 cm wide, the 305 x 183 cm flag. Code: `js/setups.js`. Click a room to see what is in it for the current setup. `?setup=b6|a5|b5|b4` picks one on load; `5 beds B` is the default.

| Setup | Beds | Desks | Spare |
|-|-|-|-|
| 6 beds | 4 queens in the bedrooms, full bed in the office/bedroom, queen in the family room | den 4, dining 3, living room 3 | none |
| 5 beds A | 4 queens in the bedrooms, full bed in the office/bedroom | den 4, family room 6 | 1 queen |
| 5 beds B | 4 queens in the bedrooms, queen in the family room | den 5, office room 2, dining 3 | full bed |
| 4 beds | 4 queens in the bedrooms, office/bedroom is a call room | den 4, family room 6 | 1 queen, full bed |

The gym (punching bag on a frame, pull-up tower, 3 x 3 m mat) is outside in the back garden behind the patio in every setup. Spare beds are drawn stored in the basement. Furniture positions are suggestions; nothing here is measured on site.

## Listing facts (Zillow, captured Nov 26, 2026)

- For rent: $12,000/month, deposit $12,000, available now
- Lease: 1 year, then month to month
- Sale history: listed for sale Sep 10, 2026 at $9.5M, pending Sep 18, sold Nov 16, 2026 for $9.65M, listed for rent Nov 17, 2026
- Baths: the description says 2.5, Zillow's fact list says 3 full
- Hardwood floors, forced-air heat, no AC listed
- Washer, dryer, dishwasher, oven and fridge included; laundry in unit
- Off-street parking, Tesla charger on site
- Cats and dogs allowed
- Owner pays yard service; tenant pays utilities and internet
- Parcel 124-03-001, tax-assessed value $6.3M
- Listed by Bin Zhou, Open Realty
- Listing: https://www.zillow.com/homedetails/604-Tennyson-Ave-Palo-Alto-CA-94301/19496239_zpid/
- Tour video: https://www.youtube.com/watch?v=jN0Pn0SuR54 (uploaded by the listing agent, Nov 21, 2026)

## Files

| Path | What it is |
|-|-|
| `index.html` + `js/` + `assets/` | The textured model (Three.js WebGPU from a CDN, no build step). `js/setups.js` holds the furniture setups and the outdoor gym |
| `classic.html` | The simple model |
| `img/` | Room photos. `z01`-`z14` are the Zillow listing photos, `v###` are frames from the tour video (the number is roughly the second in the video) |
| `604-tennyson-house-tour.mp4` | The full house tour video (3:15) |
| `604-tennyson-ave.glb` | 3D export in meters, for Blender, SketchUp and similar tools |
| `604-tennyson-3d-model-single-file.html` | Same model with all photos built in, so it works as one file (the video still needs the mp4 next to it) |
| `source/zillow-listing-2026-11-26.json` | Listing facts and price history as captured |
| `source/listing-photos-zillow/` | The 14 listing photos at full size |
| `source/osm-building-outlines.geojson` | Building outlines for this house and its neighbors |
| `source/aerial/` | Aerial photo of the block, the same photo with city outlines drawn on, and a crop turned to the house's own grid (8 px per ft) |
| `source/youtube-video-info.json` | Tour video details |
| `source/floor-plan/` | The listing floor plan (Blu Skye Media) the rooms are built from |

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening the file directly also works, but some browsers block the video that way.

## How the model is set up

- 1 unit = 1 ft. `x` runs along Tennyson Ave (0 is the wall facing Webster St), `z` runs away from the street (0 is the front of the den wing).
- `ROOMS` holds each room as one or more rectangles (`f`: -1 basement, 0 main, 1 upper) with its floor-plan size, photos and tour timestamp. `OPEN` holds doors and windows. Plan pixels were converted with x = (618 - px) / 6.68 and z = (830 - py) / 6.81; the upper level is shifted 365 px so its stair lines up with the main stair.
- The upper roof ridge runs parallel to Tennyson at `z = 23`. Upstairs wall heights follow the roof slope, with extra height at the three front dormers and the shed dormer over the terrace door.

## Credits

Visual design, materials, trees and yard: Alex (604-tennyson-real). Textures: Poly Haven (CC0). Listing photos and video: Bin Zhou, Open Realty. Floor plan: Blu Skye Media (bsm.photos). Building outlines: OpenStreetMap contributors (ODbL), from City of Palo Alto data. Aerial imagery: Esri World Imagery (Esri, Maxar, Earthstar Geographics).

## Bedroom view (Dec 9 2026)
The page opens on the 5 bedrooms, numbered 1 to 5, with the main and upper level side by side and beds only. The sidebar lists the bedrooms; View, Furniture and All rooms are folded. `?shot=hero` opens the old whole-house view. Previous version: tag `archive/before-bedroom-view-2026-12-09`.
