# Lorena character model

**Approved December 13, 2026** for section 2.1 of the Lorena Animation Review.

Use [Idle frame 0](../public/assets/animations/lorena/idle.png) for Lorena’s build, face, costume and colors. The front, rear and action drawings below show how specific features turn or bend. Frame numbers start at 0.

![Idle frame 0 with landmarks, six measured details and twelve color samples](lorena-model.png)

## Measuring a redraw

Work in the exported 2× PNG. Idle 0 occupies the first 384 × 400 cell. Coordinates start at its top left. Count both endpoints of a pixel span and use alpha ≥ 128 for exterior edges. The enlarged details on the first sheet have different magnifications, so use their printed measurements.

The four idle frames measure **325, 333, 341 and 333 px** tall. Their highest bun pixels are at y = 50, 42, 34 and 42. The lowest sole stays at y = 374. The [engine pivot](../src/game/sprites/spriteMetadata.ts) is (96, 184) in logical units, or (192, 368) in the PNG. Keep that six-pixel difference when comparing grounded poses. A kick cell has its own pivot at y = 400 in the PNG.

| Feature | Where to measure in Idle 0 | Reference |
|---|---|---:|
| Buns | x = 140–216 at y = 68, clear of ribbon tails | 77 px |
| Head height | Top of bun to chin, y ≈ 50–126 | ≈77 px |
| Torso | Vertical drop from shoulder cap at y ≈ 117 to sash bottom at y ≈ 200 | ≈83 px |
| Upper arm | x ≈ 117–141 at y = 157, below the near sleeve | ≈25 px |
| Forearm | y ≈ 168–188 at x = 136, before the cuff | ≈21 px |
| Near cuff and fist | At y = 180, cuff x ≈ 146–159, fist x ≈ 160–187 | ≈14 and 28 px |
| Near thigh | x ≈ 111–162 at y = 230, excluding the panels | ≈52 px |
| Far calf | x = 205–237 at y = 294 | 33 px |
| Front panel | Vertical drop from lower sash edge to gold hem, y ≈ 200 to 304 | ≈104 px |
| High-tops | At y = 362, front view x = 103–138, side view x = 223–283 | 36 and 61 px |

These are projected spans in one pose. Compare the same view and bend before changing limb thickness. For example, check the buns at y = 68 in both [standing block 0](../public/assets/animations/lorena/block-stand.png) and [medium punch 0](../public/assets/animations/lorena/medium-punch.png). They span 75 and 80 px respectively. Both are useful comparisons for the 77 px guard.

## Checking a new angle

![Nine unscaled sprite frames with shared vertical registration, including front, rear, guard, crouching and kicking poses](lorena-pose-references.png)

The drawings share the same vertical pivot and pixel scale. Each is centered horizontally for inspection. Use the original cells to judge horizontal travel.

- **Face and hair** — Keep the swept fringe, eye line, rounded jaw and twin buns. Follow the ribbon ties around the head in the rear turn. Let the loose ends trail independently.
- **Costume** — Keep the standing collar, diagonal gold clasps, black cap sleeves and gold-edged split panels. In [Intro 0](../public/assets/animations/lorena/intro.png) the unobstructed pleated sash is about 15 px deep at the center and 49 px across at y = 184. Let its visible width change with torso rotation.
- **Hands and feet** — Compare the fist to the cuff before opening the palm. Keep the gold studs distinct from the knuckles. Preserve the sneaker’s ankle strap, laces, toe box and thick sole as the foot turns.
- **Movement** — Check the new drawing between its entry and exit poses. If the head and cuffs shrink as the hips drop, correct those parts locally. A deep knee bend can shorten the whole silhouette while preserving the same build.

## Color samples

Sample the finished rose-pink sprite. The [original generation notes](../public/assets/animations/lorena/idle.generation.json) describe a blue outfit before recoloring. The pairs below come from opaque pixels in Idle 0. Use them as shading references and preserve the dark ink contours.

| Material | Lighter sample (x, y) | Darker sample (x, y) |
|---|---|---|
| Rose qipao | `#D64583` (174, 156) | `#A4275A` (147, 157) |
| Gold sash | `#F3CA76` (147, 196) | `#C3923B` (165, 196) |
| Skin | `#E1A26F` (181, 104) | `#BA7D56` (140, 186) |
| Hair | `#734B3B` (180, 74) | `#463023` (150, 64) |
| Charcoal leggings | `#2D3132` (141, 230) | `#1F2022` (117, 230) |
| Ice-white sneakers | `#EEF9FB` (264, 360) | `#B2C4CE` (231, 360) |
