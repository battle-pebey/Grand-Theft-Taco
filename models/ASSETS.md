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

## People (`people/`)

Same skeleton layout and bone names as the people in `people.js`, so `RChar` in `rocketbox.js` can use them: load the file and put `gltf.scene` in `RB.models[name]`. Mouth shapes are the same too (`pp` `aa` `ee` `oh` `blinkL` `blinkR`), plus two new ones, `smile` and `angry`. The old people do not have those two.

`Jose` is José: tan skin, goatee, cream shirt, jeans and boots, with the sombrero as its own node named `sombrero` under the head bone, so it can be hidden or knocked off. The same hat is in `wearables/sombrero.glb` for other people (origin: centre of the opening).

- Children: `Male_Child_01` `Male_Child_02` (hips 0.707 m), `Female_Child_01` `Female_Child_02` (hips 0.757 m). Adult clips put the hips at adult height, so multiply the `Bip01.position` track by the child's hip height divided by 0.895 (male clips and actions) or 0.923 (female clips).
- Men: `Male_Adult_03` and `Male_Adult_05` (older), `_06` `_11` `_12` `_17` `_18` `_20`, `Gardener_Male_01` (older), `Business_Male_05`
- Women: `Female_Adult_02` `_03` `_05` `_07` `_09` `_11` `_12` `_14`, `Business_Female_01`
- Work clothes: `Chef_Female_01`, `Construction_Male_01` (welding mask), `Construction_Male_03`, `Delivery_Male_01`, `Fire_Male_01`, `Medical_Female_01`, `Medical_Male_01`, `Police_Male_05` (white shirt and officer's cap), `Police_Female_01` (riot gear), `Security_Female_01`
- Beach and sport: `Sports_Female_01`, `Sports_Male_01` (swimwear), `Sports_Male_03` (football kit)

## Animations (`animations/`)

Skeleton and clips only, same bone names and layout as `anim_m` and `anim_f`. Walks and runs stay on the spot. As `rocketbox.js` already does, keep only the `.quaternion` tracks and `Bip01.position`.

**`male.glb`**: `walk_normal` 1.17s loop, `walk_relaxed` 1.03s loop, `walk_cool` 1.27s loop, `walk_slow` 1.47s loop, `walk_fast` 1.03s loop, `walk_stroll` 1.53s loop, `walk_hurt` 2.5s loop, `walk_drunk` 2.5s loop, `walk_funny_1` 1.33s loop, `walk_funny_2` 1s loop, `run_fast` 0.57s loop, `run_jog` 0.77s loop, `run_normal` 0.7s loop, `run_funny` 0.67s loop, `run_hurt` 0.67s loop, `phone_call` 14s loop, `phone_text` 14s loop, `cheer` 8s, `clap` 6s loop, `crouch_idle` 6.83s loop, `listen_angry` 12s loop, `talk_angry` 16s loop, `idle_angry` 10s loop, `idle_drunk` 12s loop, `wave` 2.83s, `knock_door` 4s, `drink` 12s loop, `look_around` 4.63s loop, `breathe` 2.73s loop, `yawn` 9.23s, `listen` 12s loop, `sit_down` 2.9s, `sit_idle` 12s loop, `stand_up` 2.5s

**`female.glb`**: `walk_normal` 1.17s loop, `walk_relaxed` 1.2s loop, `walk_cool` 1.33s loop, `walk_slow` 1.5s loop, `walk_fast` 1s loop, `walk_stroll` 1.37s loop, `walk_hurt` 1s loop, `walk_drunk` 1.3s loop, `walk_funny_1` 1.27s loop, `walk_funny_2` 0.87s loop, `run_fast` 0.67s loop, `run_jog` 0.83s loop, `run_normal` 0.77s loop, `run_funny` 0.67s loop, `run_hurt` 0.77s loop, `phone_call` 14s loop, `phone_text` 14s loop, `cheer` 8s, `clap` 6s loop, `crouch_idle` 8s loop, `listen_angry` 12s loop, `talk_angry` 16s loop, `idle_angry` 10s loop, `idle_drunk` 12s loop, `wave` 5.53s, `knock_door` 3.17s, `drink` 11.9s loop, `look_around` 4.47s loop, `breathe` 2.67s loop, `yawn` 6.47s, `listen` 12s loop, `sit_down` 4.9s, `sit_idle` 12s loop, `stand_up` 3.33s

**`actions.glb`** (for everyone): `jump_start` 1.33s, `jump_air` 2.5s loop, `jump_land` 1.27s, `fight_stance_enter` 0.83s, `punch_jab` 0.83s, `punch_cross` 1s, `hit_chest` 0.33s, `hit_head` 0.4s, `death` 2.37s, `roll` 1.47s, `sneak_idle` 2.93s loop, `sneak_walk` 2s loop, `swim_idle` 3.33s loop, `swim_forward` 1.33s loop, `drive` 1.67s loop, `pistol_idle` 1.67s loop, `pistol_aim` 0.17s, `pistol_aim_up` 0.17s, `pistol_aim_down` 0.17s, `pistol_shoot` 0.63s, `pistol_reload` 1.67s, `melee_swing` 1.5s, `pick_up` 0.83s, `interact` 2s, `push` 2.67s loop, `kneel_work` 5.17s loop, `dance` 1s loop, `sprint` 0.67s loop, `jog` 0.93s loop, `punch_hook` 0.5s, `knockback` 0.87s, `get_up` 1.57s, `climb_up` 0.7s, `throw` 1.37s, `melee_swing_a` 0.47s, `melee_swing_b` 0.57s, `melee_combo` 4.37s, `block` 1.27s, `open_trunk` 1.4s, `walk_carry` 2.03s loop, `eat` 1.37s, `arms_folded` 2.53s loop, `shake_head` 2.53s loop, `thumbs_up` 2.53s, `jump_running_start` 1s, `jump_running_air` 2.03s loop, `jump_running_land` 1.3s, `slide_start` 0.87s, `slide` 2.03s loop, `slide_end` 0.53s

- The last frame of `fight_stance_enter` is the fighting stance; the punches start and end in it.
- `death`, `roll`, `knockback`, `climb_up` and the slides move the body through `Bip01.position`.
- There is no clip for hands up, cowering or holding a rifle. No free one turned up that may be redistributed, so those need code poses.
