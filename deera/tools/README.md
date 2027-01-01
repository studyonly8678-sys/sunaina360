# How the map of «ولد الديرة» is made

These scripts turn open map data into the files in `deera/data`. They are not part of the game page and are only
needed to rebuild the map. Copy this folder to a place outside the page first (for example `work/tools`): the scripts
keep downloads and large intermediate files beside it, in `../data`, `../real` and `../gba`. Run them from the copied
folder with Python 3 (numpy, scipy, shapely, pyproj, pillow, pyarrow, rasterio, affine, requests) and copy the finished
`cells.json`, `places.json`, `roads.json` and `world.json` to `deera/data`.

| Order | Script | Makes |
| --- | --- | --- |
| 1 | `fetch.py`, `ov.py`, `s2ls.py`, `s2get.py`, `dem.py` | downloads: OpenStreetMap, Overture, Sentinel-2, height tiles |
| 2 | `b_land.py`, `land1.py`, `b_mask.py`, `b_dem.py`, `b_sat.py`, `b_tree.py` | coast, land use, ground heights, ground colours, palms |
| 3 | `b_roads1.py`, `b_roads2.py`, `track.py` | road graph, bridges, underpasses, race track |
| 3b | `b_fix.py` | repairs of the road graph: lanes that end beside each other, one-way traps, a stray track |
| 4 | `b_poi.py` (kinds in `kinds.py`) | the list of real places: shops, malls, mosques, ma'atim, hospitals… |
| 5 | `b_bld2.py` | real building outlines with measured heights |
| 6 | `b_fill3.py` | the few missing buildings, estimated from the satellite picture (`cov1.py` checks the cover) |
| 7 | `b_shop.py` | puts every real place on the door, floor or mall it belongs to |
| 8 | `b_out.py` | `cells.json`, `places.json`, `roads.json`, `world.json` |
| 9 | `b_area.py`, then `b_area2.mjs` | `js/areadata.js`: 191 towns, villages, districts and islands with governorate, position, source, streets and landmarks |

Six real underpasses (Shaikh Khalifa bin Salman Highway twice, Shaikh Salman Road at Isa Town Gate, Shaikh Isa bin Salman
Highway at Umm Al Hassam, Shaikh Khalifa Causeway at Mina Salman, Al Fatih Highway) go below ground: `b_roads2.py` gives their
points a negative height, `b_out.py` writes them to `cuts` in `roads.json`, `js/cuts.js` turns them into trenches.

Only places found in the open maps get a name. A shop unit without data stays a closed shutter without a name.

## Sources and licences

- OpenStreetMap contributors, ODbL: streets, names, coast, most shops, mosques and ma'atim
- Wikidata (CC0) and GeoNames (CC BY 4.0): names and positions of areas that OpenStreetMap lacks
- Overture Maps: building outlines; places under CDLA-Permissive 2.0 (Meta, Microsoft, Foursquare, AllThePlaces)
- GlobalBuildingAtlas (Zhu et al. 2025, TUM), CC BY-NC 4.0: building heights — **not for commercial use**
- Copernicus Sentinel-2 (modified data), Terrain Tiles (SRTM)
