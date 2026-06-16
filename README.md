# Runner

3D endless runner i browseren. Three.js + Vite.

## Kør lokalt

```bash
npm install
npm run dev
```

## Critters + kropsdele

Spillet har et roster af critters defineret i [src/critters.js](src/critters.js). Hver critter har 5 kropsdele (`head`, `ears`, `body`, `legs`, `tail`). Mens man løber, spawner glødende kropsdele på banen — løb gennem dem for at samle. Når alle 5 dele til en critter er samlet, låses den op og kan vælges på start-skærmen.

Progress (samlede dele + unlocked critters + valgt critter) gemmes i `localStorage` under nøglen `runner.progress.v1`.

### Roster

| Critter | Beskrivelse | Filer |
| ------- | ----------- | ----- |
| **Dogday** (orange) — unlocked fra start | Meshy "Plush Dog" | `public/sunny-{run,jump,walk}.glb` |
| **Hoppy** (blå) — låses ved 5/5 dele     | Meshy "Lightning Bolt Bunny" | `public/hoppy-{run,jump,walk}.glb` |
| **Simon** (rød) — låses ved 5/5 dele     | Meshy "Scarlet Dragon Plush" | `public/simon-{run,jump,walk}.glb` |
| **Bubba** (cyan) — låses ved 5/5 dele    | Meshy "Blue Elephant Plush" | `public/bubba-{run,jump,walk}.glb` |
| **CraftyCorn** (pink) — låses ved 5/5 dele | Meshy "Smiling Unicorn Plush" | `public/crafty-{run,jump,walk}.glb` |
| **Baba Chops** (lilla) — låses ved 5/5 dele | Meshy "Midnight Skull Monkey" | `public/baba-{run,jump,walk}.glb` |
| **KickinChicken** (gul) — låses ved 5/5 dele | Meshy "Sunshine Star Plush" | `public/kicken-{run,jump,walk}.glb` |
| **Azure** (azurblå) — låses ved 5/5 dele | Meshy "Azure Grin Monster" | `public/azure-{run,jump,walk}.glb` |
| **Toxie** (giftgrøn) — låses ved 5/5 dele | Meshy "Biohazard Plush" | `public/toxie-{run,jump,walk}.glb` |
| **Rexus** (dinogrøn) — låses ved 5/5 dele | Meshy "Green Dinosaur" | `public/rexus-{run,jump,walk}.glb` |
| **Pinky** (rose) — låses ved 5/5 dele | Meshy "Pink Monster" | `public/pinky-{run,jump,walk}.glb` |
| **Stormy** (violet) — låses ved 5/5 dele | Meshy "Purple Thundercloud" | `public/stormy-{run,jump,walk}.glb` |
| **Batty** (indigo) — låses ved 5/5 dele | Meshy "Smiling Bat Plush" | `public/batty-{run,jump,walk}.glb` |

### Tilføj en rigtig Meshy-critter

1. Eksportér 3 `.glb`-filer fra Meshy med samme biped-rig:
   - Én med run-animation
   - Én med jump-animation
   - Én med walk- eller idle-animation
2. Læg dem i `public/`, fx `public/mochi-run.glb`, `mochi-jump.glb`, `mochi-walk.glb`
3. Åbn [src/critters.js](src/critters.js) og udskift critterens `placeholder: true` med:
   ```js
   assets: {
     run: '/mochi-run.glb',
     jump: '/mochi-jump.glb',
     walk: '/mochi-walk.glb',
   },
   ```
4. Genindlæs siden. Critter-systemet swapper automatisk fra placeholder til den ægte model.

Tilføj nye critters ved at indsætte flere objekter i `CRITTERS`-arrayet i samme fil.

### Karakter-loader (teknisk)

[src/character.js](src/character.js) håndterer både glb og placeholder:
- glb: loader run-model + animations, kopierer jump/walk-clips fra sibling-filer på samme skelet, skalerer til ~1.8 m, grunder fødderne på y=0, roterer 180° så den vender væk fra kameraet
- placeholder: bygger en stiliseret figur (hoved, krop, ører, ben, hale) i critterens farve, med simpel bounce/idle/jump i tick-loopet

### Skalering + retning

- Modellen skaleres automatisk til ~1.8 m høj.
- Fødderne justeres til y=0.
- Modellen roteres 180° så den vender væk fra kameraet (third-person).

Hvis jeres karakter vender forkert, skift `model.rotation.y = Math.PI` i [src/main.js](src/main.js).

## Styring

- **Space** / **pil op** / **tap på skærmen** → hop
- **Pil venstre** / **A** → bevæg til venstre
- **Pil højre** / **D** → bevæg til højre
- Tap igen for at starte næste runde efter game over

## Hvad er der bygget

- Endless ground med stripes der scroller mod spilleren
- Tilfældigt spawn af forhindringer (boxes) med varierende størrelse
- Tyngdekraft + hop (med onGround-state)
- AABB-kollision → game over
- Score (meter) + best-score persisteret i localStorage
- Mobil-først layout, viewport-fix, touch-action disabled

## Næste skridt I kunne overveje

- Sideværts movement (venstre/højre lanes)
- Pickups (coins) der giver bonus
- Stigende fart over tid
- Power-ups (shield, magnet, dobbelthop)
- Lyd (footsteps, jump, crash)
- Partikler ved landing/crash
- Skybox eller miljø-props (træer, sten) der scroller forbi
