# Models: what is here, how to use it, where it came from

Everything here may be used in this game, including a version that is sold, as long as the credits below stay with it.
Files marked **CC BY 4.0** must be credited where players can see it (a credits screen is enough). The text to show is in `CREDITS.txt`.

## How to load

- All models are plain `.glb` files. The `vendor/GLTFLoader.js` already in the game (three r128) opens them with no extra decoder. They use 16-bit positions (`KHR_mesh_quantization`) and WebP textures, both of which that loader supports.
- Units are metres, Y is up. Anything with a front faces **+Z**, so a person's or car's left side is **+X**.
- Meshes carry their own scale and offset because of the 16-bit positions. Move the **named node**, and never overwrite `scale` on a mesh inside it. To resize, put the model in a group and scale the group.
- three r128 needs `renderer.outputEncoding = THREE.sRGBEncoding` for the colours to look right, and an environment map for metal and paint.

## Cars (`cars/`)

Wheels stand on y = 0 and the car is centred on x and z.

**Detailed cars**, for the player and anything seen close up: `sedan`, `electric`, `minivan`, `hatchback`, `muscle`, `supercar`. All have an interior, left-hand drive.

| Node | What it is | How to move it (radians) |
|---|---|---|
| `body` | shell, seats, dashboard, trunk floor | |
| `door_fl` `door_fr` `door_rl` `door_rr` | doors with their windows and mirrors. `muscle` and `supercar` only have the front pair | pivot is the front hinge. Left doors open with `rotation.y = +1`, right doors with `-1`. The rear doors of `minivan` slide: move them in -Z |
| `trunk` | trunk lid, or the tailgate with its window | pivot is the front top edge. Opens with `rotation.x = +1.1` |
| `hood` | bonnet | pivot is the rear edge. Opens with `rotation.x = -0.8` |
| `steering_wheel` | | pivot is the hub. Local Z is the column, so use `rotateZ(angle)` and do not overwrite the whole rotation |
| `wheel_fl` `wheel_fr` `wheel_rl` `wheel_rr` | | pivot is the axle. Roll on X, steer on Y (set `rotation.order = 'YXZ'`) |

Materials: `paint` is the body colour (no texture, just change `color`), `glass` is transparent, `taillight` and `headlight` can be made to glow with `emissive`. On `sedan` the headlights are part of other materials.

**Light cars for traffic**: `traffic_compact`, `_coupe`, `_hatchback`, `_minivan`, `_offroad`, `_pickup`, `_sedan`, `_sport`, `_suv`, `_wagon`. 5 to 8 thousand triangles, about 7 draw calls. Nodes `body` and the four wheels. Doors do not open. Materials `paint`, `glass`, `lights`, `wheel`. Their `paint` has a texture with the colour in it, so setting `color` tints it.

Also `city_bus` and `motorcycle` (simple, one piece, stand-ins until better ones are found), `police_lightbar` and `taxi_sign` (put them on a roof).

## Weapons (`weapons/`)

Real-world size. Guns: **the barrel points to +Z, the origin is the grip**, and an empty node `muzzle` marks the end of the barrel. Each gun is one mesh, so magazines, slides and ejection ports are not separate. Melee weapons: the tip points to +Z and the origin is where the hand goes. Grenades and gear: origin in the middle.

- Pistols: `compact_pistol` `service_pistol` `suppressed_pistol` `machine_pistol` `hand_cannon` `snub_revolver` `steel_revolver` `western_revolver` `flintlock_pistol` `flare_gun`
- Submachine guns: `compact_submachine_gun` `tube_submachine_gun` `wire_stock_submachine_gun` `drum_submachine_gun` `top_loading_bullpup`
- Rifles: `classic_assault_rifle` `tactical_carbine` `folding_stock_carbine` `compact_rifle` `battle_rifle` `bullpup_rifle` `bipod_rifle` `marksman_rifle` `bolt_action_sniper` `hunting_rifle` `lever_action_rifle` `flintlock_musket` `scoped_bolt_rifle`
- Shotguns: `pump_shotgun` `semi_auto_shotgun` `double_barrel_shotgun` `sawed_off_shotgun` `bullpup_shotgun` `drum_shotgun`
- Heavy: `box_fed_machine_gun` `top_fed_machine_gun` `rotary_gun` `grenade_launcher` `rocket_launcher` `bazooka`
- Melee: `chancla` `baseball_bat` `crowbar` `pipe_wrench` `sledgehammer` `machete` `combat_knife` `hand_axe`
- Thrown: `frag_grenade` `stick_grenade` `smoke_grenade` `flashbang` `demolition_charge`
- Gear: `field_medkit_case` `plate_carrier_vest` `tactical_helmet` `field_binoculars` `fuel_jerrycan` `ammo_crate`

`scoped_bolt_rifle` has no `muzzle` node: its muzzle is the far +Z end.

## Phones (`phones/`)

`phone_expensive` and `phone_cheap`. Real size, origin in the middle, top is +Y, **the screen faces +Z**. Node `phone` is the body and node `screen` is the display, with its own material `screen`. The screen's texture coordinates run 0 to 1 across the whole display, set up for textures with `flipY = false`. To show a live canvas: `m.emissiveMap = canvasTexture; canvasTexture.flipY = false; canvasTexture.encoding = THREE.sRGBEncoding`. Display shape (width : height) is 7.5 : 16.1 on the expensive phone and 3.7 : 4.9 on the cheap one.

Which character carries which phone goes by their money and personality.
