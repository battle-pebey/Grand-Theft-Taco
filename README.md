# Grand Theft Taco

A parody open-world crime comedy in 3D. Character voices are synthetic or game audio, not real statements.

**Play:** open Releases, take the newest *Grand Theft Taco* build and download `Grand-Theft-Taco-Portable.exe` (or `Setup` to install it). Windows may warn that it is unsigned: More info, then Run anyway. Saves from the older *Chancla Heat* builds are picked up automatically.

## Run it from source

```
npm install
npm start
```

Every push to `main` builds both Windows files and publishes them as a new release (`.github/workflows/build-exe.yml`).

## Where things are

The game is plain scripts that share one global scope, loaded in order by `index.html`. There is no build step.

| Area | Files |
| --- | --- |
| Basics: helpers, settings, saves, input | `src/core.js` |
| World data: land, sea, roads, buildings, props | `src/world.js` |
| Solid things and hitboxes | `src/game/collision.js` |
| Weapons and shooting | `src/game/state.js` (the `WPN` table), `src/game/combat.js`, `src/gfx/weapons.js` |
| Cars, boats, aircraft | `src/models2d.js` (the `VM` table), `src/game/vehicles.js`, `src/gfx/vehicles.js` |
| NPCs | `src/game/npc.js`, `src/game/people.js` |
| Player | `src/game/player.js` |
| Police | `src/game/police.js`, `src/gfx/police.js` (light bars, searchlights, roadblocks), `src/sirens.js` (sirens and radio) |
| Missions | `src/story.js` (what happens), `src/missions.js` (how each step works) |
| Map | `src/map.js` |
| Interface | `src/ui/`, `src/style.css`: HUD in `hud.js`, weapon and character wheels in `wheels.js`, phone in `phone.js`, pause map in `mapscreen.js` |
| Graphics | `src/gfx/`: terrain, streets, buildings, plants, sky, people, camera |
| Sound and voices | `src/audio.js` |
| Start-up and main loop | `src/main.js` |

`src/game/` decides what happens and never draws; `src/gfx/sync.js` copies it to the 3D scene every frame. One metre is 14.4 units.

## Checks

These need [Playwright](https://playwright.dev) (`npm i -D playwright`).

```
node test/physics.js     solid objects, hitboxes, swimming, starting weapons, old saves
node test/missions.js    plays every mission, ending and side quest to the end
node test/ui.js         wheels, phone, cab, GPS, stars, mission passed
node test/police.js      wanted stars, vision, search, pursuit, roadblocks
node test/desktop.js     the desktop app captures the mouse again after menus
```

## Credits

People are Microsoft Rocketbox avatars (MIT, `models/LICENSE-Rocketbox.txt`). Models and sounds are credited in `models/CREDITS.txt`, which the game shows under Credits. Fonts are Passion One and Hanken Grotesk (SIL Open Font License, `fonts/LICENSE-PassionOne.txt` and `fonts/LICENSE-HankenGrotesk.txt`), icons are Material Design Icons by Pictogrammers (Apache 2.0, `fonts/LICENSE-icons.txt`). Graphics use Three.js (MIT).

The earlier Papeles game is kept in `app/` and `source/`.
