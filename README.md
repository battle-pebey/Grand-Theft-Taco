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
| Freeway, slip roads, bridges, traffic lights, crosswalks | `src/highway.js` (drawn in `src/gfx/highway.js`) |
| Ready-made buildings and where they stand | `src/lots.js` |
| Skyscrapers, landmarks, curbs, street furniture, parks | `src/gfx/city.js` |
| Street props from `models/props` | `src/gfx/props.js` |
| Solid things and hitboxes | `src/game/collision.js` |
| Weapons and shooting | `src/game/state.js` (the `WPN` table), `src/game/combat.js`, `src/gfx/weapons.js` |
| Cars, boats, aircraft | `src/models2d.js` (the `VM` table), `src/game/vehicles.js` (moving, traffic, leaving), `src/gfx/vehicles.js` (the ones drawn in code) |
| Real car models: which file, size, seat, where doors are cut; what drives where | `src/game/carlist.js`, loaded by `src/gfx/carmodels.js`, drawn by `src/gfx/cars.js` |
| How each vehicle drives | `src/game/handling.js` (the `HND` table) |
| Crashes, dents, fire, flying parts, skid marks | `src/game/crash.js` |
| Getting in, break-ins, alarms, thrown-out drivers, owners, trunks | `src/game/theft.js` |
| Garages and upgrades | `src/game/garage.js`, `src/garage.css` |
| Engines, tyres, horns, alarms | `src/carsound.js` |
| NPCs | `src/game/npc.js`, `src/game/people.js` |
| Player | `src/game/player.js` |
| Police | `src/game/police.js` |
| Missions | `src/story.js` (what happens), `src/missions.js` (how each step works) |
| Map | `src/map.js` |
| Interface | `src/ui/`, `src/style.css` |
| Graphics | `src/gfx/`: terrain, streets, buildings, plants, sky, people, camera |
| Sound and voices | `src/audio.js` |
| Start-up and main loop | `src/main.js` |

`src/game/` decides what happens and never draws; `src/gfx/sync.js` copies it to the 3D scene every frame. One metre is 14.4 units.

## Checks

These need [Playwright](https://playwright.dev) (`npm i -D playwright`).

```
node test/city.js        roads, freeway, bridge, garages, shops, traffic lights
node test/physics.js     solid objects, hitboxes, swimming, starting weapons, old saves
node test/cars.js        car models, driving, crashes, stealing, garages, car sounds
node test/missions.js    plays every mission, ending and side quest to the end
node test/desktop.js     the desktop app captures the mouse again after menus
```

## Credits

People are Microsoft Rocketbox avatars (MIT, `models/LICENSE-Rocketbox.txt`). The title font is Anton (SIL Open Font License, `fonts/LICENSE-Anton.txt`). Graphics use Three.js (MIT). Car models and car sounds are credited in `models/CREDITS.txt`.

The earlier Papeles game is kept in `app/` and `source/`.
