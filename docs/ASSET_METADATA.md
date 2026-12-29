# Asset Metadata — Normalized Catalogue (v2.0.0)

All standalone binary GLBs were copied verbatim from `D:/Hortizi/AR demo/public/models/modular/` without modification (verified via SHA-256).

## Standards
- **Format:** glTF 2.0 binary (`.glb`)
- **Axes & Units:** `Y`-up, `+Z`-forward, `1 unit = 1 meter`
- **IDs:** Standardized `snake_case` (`legacyId` retained for `kebab-case` lookup aliases)
- **Plant Origin:** Soil line / stem centroid (`y = 0`); roots tuck `-1.6 cm` to `-2.5 cm` below `y = 0`
- **Planter Origin:** Floor bottom-center `(0, 0, 0)` with embedded `plant_anchor` node

## Plants (10 files — 11.73 MB total)

| ID | Size (KB) | Tris | Meshes | Mats | Imgs | Above-Soil H (m) | Root Tuck (cm) | Total H (m) | Draco |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `areca_palm` | 2,845 | 13,146 | 2 | 2 | 2 | 1.3511 | 2.50 | 1.3761 | No |
| `bougainvillea` | 1,628 | 13,310 | 6 | 6 | 5 | 1.1622 | 2.00 | 1.1822 | No |
| `china_doll` | 1,907 | 393,134 | 7 | 7 | 0 | 0.9060 | 2.49 | 0.9309 | **Yes** |
| `flowering_begonia` | 711 | 21,889 | 5 | 5 | 15 | 0.3820 | 2.50 | 0.4070 | No |
| `golden_barrel_cactus` | 1,239 | 16,862 | 4 | 4 | 7 | 0.2194 | 1.60 | 0.2354 | No |
| `hibiscus` | 1,756 | 14,910 | 7 | 7 | 5 | 0.8607 | 2.00 | 0.8807 | No |
| `lobby_shrub` | 855 | 117,460 | 7 | 7 | 0 | 1.6909 | 1.70 | 1.7079 | **Yes** |
| `lucky_bamboo` | 259 | 7,652 | 3 | 3 | 9 | 0.5000 | 2.38 | 0.5238 | No |
| `monstera_deliciosa` | 401 | 798 | 5 | 5 | 3 | 0.7549 | 2.01 | 0.7750 | No |
| `yucca_cane` | 407 | 8,516 | 4 | 4 | 12 | 1.5088 | 2.50 | 1.5338 | No |

*Notes:*
- `areca_palm.glb` uses optional extension `KHR_materials_specular` and shares 2000×2000 JPEG atlases with `dark_ribbed_ceramic_21.glb`.
- `china_doll.glb` (393,134 tris) and `lobby_shrub.glb` (117,460 tris) are high-complexity untextured Draco PBR meshes.

## Planters (6 files — 4.18 MB total)

| ID | Size Class | Size (KB) | Tris | Meshes | Mats | Imgs | Height (m) | `plant_anchor` [x, y, z] | Draco |
| --- | :---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | :---: |
| `dark_ribbed_ceramic_21` | S | 2,620 | 7,308 | 2 | 2 | 2 | 0.2845 | `[0, 0.2659, 0]` | No |
| `espresso_square_60` | XL | 284 | 25,196 | 7 | 7 | 0 | 0.8500 | `[0, 0.7560, 0]` | **Yes** |
| `footed_ceramic_tripod_26` | M | 237 | 3,480 | 3 | 3 | 7 | 0.2800 | `[0, 0.2500, 0]` | No |
| `harlequin_ceramic_40` | L | 378 | 38,616 | 9 | 9 | 0 | 0.4600 | `[0, 0.4285, 0]` | **Yes** |
| `terracotta_rolled_rim_22` | S | 218 | 2,184 | 2 | 2 | 6 | 0.2000 | `[0, 0.1730, 0]` | No |
| `terrazzo_egg_45` | L | 539 | 3,176 | 2 | 2 | 6 | 0.4200 | `[0, 0.3820, 0]` | No |

*Notes:*
- `dark_ribbed_ceramic_21.glb` uses optional extension `KHR_materials_specular`.
- WebP previews: 16 files (~80 KB total) in `public/models/previews/`.
