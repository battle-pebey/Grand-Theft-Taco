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

**More vehicles**, about 12 thousand triangles and 5 draw calls each, closed (no doors, no interior), windows are not see-through:

- Police and rescue: `police_car` `police_suv` `police_van` `motorcycle_police` `helicopter_police` `ambulance` `fire_truck`
- Work: `taco_truck` `taxi` `city_bus` `school_bus` `box_truck` `semi_truck` `garbage_truck` `tow_truck` `helicopter`
- Private: `lowrider` `pickup_classic` `pickup_old` `limousine`
- Two wheels: `motorcycle` (cruiser) `motorcycle_sport` `motorcycle_dirt` `motorcycle_delivery` `scooter`

Four-wheelers have the same `body`, `wheel_fl` `wheel_fr` `wheel_rl` `wheel_rr` nodes as the other cars (`semi_truck` also has `wheel_r2l` `wheel_r2r`). Two-wheelers have `body`, `wheel_f` and `wheel_r`. Helicopters have `body` and `rotor`: spin `rotor` on Y. `lowrider` and `motorcycle_delivery` are one piece, their wheels do not turn.

Also `police_lightbar` and `taxi_sign` (put them on the roof of a detailed car).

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

## Props (`props/`)

Real size, standing on y = 0, except things that hang or mount on a wall.

`agave` `aircon_unit` `ammo_box` `apartment_facade_kit` `atm` `banknotes` `barrel` `billboard` `boombox` `boulder_01` `boulder_02` `cafe_table_set` `car_lift` `cardboard_box_01` `cash_register` `catrina_statue` `chainlink_fence_kit` `chihuahua` `coffee_cart` `covered_car` `donkey` `duffel_bag` `dumpster` `fire_escape_kit` `fire_hydrant` `garden_gnome` `gas_pump` `grass` `guardrail` `highway_sign` `lifebuoy` `luchador_statue` `manhole_cover` `maracas` `mariachi_statue` `metal_trash_can` `newspaper_box` `old_tyre` `painted_wooden_bench` `palm` `palm_tall` `papel_picado` `parking_meter` `payphone` `picnic_table` `pinata` `planter_box_01` `plastic_chair` `plastic_crate_01` `potted_plant` `power_box` `prickly_pear` `propane_tank` `road_barrier` `rollershutter_door` `saguaro` `security_camera` `shrub_03` `shutter_window` `soccer_ball` `sofa` `steel_shelves` `street_lamp_old` `street_lamp_wall` `street_light` `street_rat` `street_seating` `succulent` `surfboard` `television` `tool_chest` `traffic_light` `trashbag` `tree_island` `tree_jacaranda` `tree_quiver` `utility_box_01` `utility_box_02` `vending_machine` `wet_floor_sign` `wooden_crate_01` `wooden_pier_kit`

The `_kit` files and `grass` hold separately named pieces, each with its own origin, to copy around. For many copies of one prop, use `InstancedMesh`. `pinata`, `papel_picado` and `wearables/sombrero` are for the Mexican streets and shops. Keep `shrub_03` and `grass` off the beach.

`mariachi_statue`, `luchador_statue`, `catrina_statue`, `donkey` and `chihuahua` do not move. They are decoration. `billboard` is blank, for funny adverts.

## Buildings (`buildings/`)

`adobe_house` `auto_repair_garage` `convenience_store` `gas_station` `gas_station_modern` `hacienda` `lifeguard_tower` `mexican_house` `mexican_village_house` `mission_church` `office_mid_rise` `police_station` `skyscraper_art_deco` `skyscraper_glass` `storefront_row` `stucco_apartments` `stucco_house` `warehouse` `water_tower`

One mesh each, about 9 thousand triangles, standing on y = 0 with the front facing +Z, in rough real size. You cannot go inside, doors and windows are part of the picture. Good for the street view; for walls right next to the player, mix in `props/apartment_facade_kit` and the textures, which are sharper. Use simple boxes for collisions. `auto_repair_garage` with `props/car_lift` suits the car garage, and `mexican_house`, `mexican_village_house`, `hacienda`, `adobe_house`, `mission_church` and `stucco_apartments` suit the Mexican part of town.

## Ground and wall textures (`textures/`)

`asphalt_02` `beige_wall_001` `brick_pavement` `clay_roof_tiles` `clean_asphalt` `coast_sand_01` `concrete_floor` `concrete_pavement` `corrugated_iron` `damp_beach_sand` `dirt_floor` `leafy_grass` `painted_plaster_wall` `plastered_wall_04` `red_brick` `road_damaged` `terracotta_floor_tiles` `white_stucco` `yellow_plaster`

Each has `_color.webp` (1024, sRGB), `_normal.webp` and `_arm.webp` (512: red is ambient occlusion, green roughness, blue metalness). All repeat without seams.

## Skies (`sky/`)

`day` `golden_hour` `dusk` `night` `overcast`: 2048 x 1024 panoramas. Set `texture.mapping = THREE.EquirectangularReflectionMapping` and use it as `scene.background`, and through `PMREMGenerator` as `scene.environment` for car and window reflections. They are ordinary 8-bit pictures, so the sun itself still has to be a `DirectionalLight`.

## Sounds, music and voices

See `sounds/SOUNDS.md`. The spoken lines are made with Kokoro-82M (Apache-2.0, https://huggingface.co/hexgrad/Kokoro-82M) run through kokoro-onnx (MIT, https://github.com/thewh1teagle/kokoro-onnx). The voices are computer generated and copy no real person.

## Sources and licences

| Files | Source | Author | Licence | Changes |
|---|---|---|---|---|
| `cars/sedan` | [Generic Sedan Car](https://sketchfab.com/3d-models/generic-sedan-car-58c33766470d46e7b2aed542650494e5) | Márcio Meireles (MMC Works) | CC BY 4.0 | split into doors, trunk, hood, wheels. The author asks that it is not used to train AI |
| `cars/electric` | [Tesla M3 model](https://sketchfab.com/3d-models/tesla-m3-model-3a602469d7874d1397efa67182198705) | wintrez | CC BY 4.0 | split, badges and plates removed, reduced |
| `cars/minivan` | [2001 Honda Odyssey EX](https://sketchfab.com/3d-models/2001-honda-odyssey-ex-24abc0e850f64705906c910e91a6ac4a) | BHP3D | CC BY 4.0 | split, badges removed, reduced |
| `cars/muscle` | [Ford Mustang Shelby GT500](https://sketchfab.com/3d-models/ford-mustang-shelby-gt500-0eaa7a16796540f29461ddae05ecdeb3) | Jiaxing | CC BY 4.0 | split, badges removed, reduced |
| `cars/hatchback` | [Tata Altroz 3D](https://github.com/anjalafghan/tata-altroz-3d) | Anjal Afghan | CC BY 4.0 | split, mirrored to left-hand drive, lettering and plates removed |
| `cars/supercar` | [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) | Eric Chadwick, Darmstadt Graphics Group | CC BY 4.0 | split, emblem and plate removed |
| `cars/traffic_*` | [Generic passenger car pack](https://sketchfab.com/3d-models/generic-passenger-car-pack-20f9af9b8a404d5cb022ac6fe87f21f5) | Comrade1280 | CC BY 4.0 | one file per car |
| `props/traffic_light` | [mint free-3d-models](https://github.com/mintdotgg/free-3d-models) | mint.gg, AI-made | CC0 | reduced |
| [`cars/motorcycle`](https://mint.gg/free-3d-models/black-cruiser-motorcycle) [`cars/motorcycle_sport`](https://mint.gg/free-3d-models/blue-sport-bike-motorcycle) [`cars/motorcycle_police`](https://mint.gg/free-3d-models/police-motorcycle) [`cars/motorcycle_delivery`](https://mint.gg/free-3d-models/delivery-motorcycle-with-box) [`cars/motorcycle_dirt`](https://mint.gg/free-3d-models/orange-dirt-bike) [`cars/scooter`](https://mint.gg/free-3d-models/mint-green-retro-scooter) [`cars/city_bus`](https://mint.gg/free-3d-models/city-transit-bus) [`cars/school_bus`](https://mint.gg/free-3d-models/yellow-school-bus) [`cars/taxi`](https://mint.gg/free-3d-models/yellow-taxi-cab) [`cars/taco_truck`](https://mint.gg/free-3d-models/food-truck) [`cars/lowrider`](https://mint.gg/free-3d-models/candy-red-lowrider) [`cars/police_car`](https://mint.gg/free-3d-models/black-and-white-police-car) [`cars/police_suv`](https://mint.gg/free-3d-models/police-suv) [`cars/police_van`](https://mint.gg/free-3d-models/police-van) [`cars/ambulance`](https://mint.gg/free-3d-models/white-ambulance) [`cars/fire_truck`](https://mint.gg/free-3d-models/red-fire-truck) [`cars/garbage_truck`](https://mint.gg/free-3d-models/white-garbage-truck) [`cars/box_truck`](https://mint.gg/free-3d-models/white-box-truck) [`cars/pickup_old`](https://mint.gg/free-3d-models/rusty-old-pickup-truck) [`cars/pickup_classic`](https://mint.gg/free-3d-models/1980s-square-body-pickup) [`cars/semi_truck`](https://mint.gg/free-3d-models/semi-truck-with-trailer) [`cars/tow_truck`](https://mint.gg/free-3d-models/yellow-tow-truck) [`cars/limousine`](https://mint.gg/free-3d-models/white-stretch-limousine) [`cars/helicopter_police`](https://mint.gg/free-3d-models/police-helicopter) [`cars/helicopter`](https://mint.gg/free-3d-models/civilian-utility-helicopter) [`buildings/mexican_house`](https://mint.gg/free-3d-models/mexican-house) [`buildings/mexican_village_house`](https://mint.gg/free-3d-models/mexican-village-house) [`buildings/hacienda`](https://mint.gg/free-3d-models/spanish-hacienda-house) [`buildings/adobe_house`](https://mint.gg/free-3d-models/desert-adobe-house) [`buildings/mission_church`](https://mint.gg/free-3d-models/alamo-mission-church) [`buildings/gas_station`](https://mint.gg/free-3d-models/roadside-gas-station) [`buildings/gas_station_modern`](https://mint.gg/free-3d-models/modern-gas-station) [`buildings/auto_repair_garage`](https://mint.gg/free-3d-models/auto-repair-garage) [`buildings/convenience_store`](https://mint.gg/free-3d-models/convenience-store-building) [`buildings/police_station`](https://mint.gg/free-3d-models/police-station-building) [`buildings/storefront_row`](https://mint.gg/free-3d-models/downtown-storefront-row) [`buildings/stucco_apartments`](https://mint.gg/free-3d-models/stucco-apartment-building) [`buildings/stucco_house`](https://mint.gg/free-3d-models/florida-stucco-house) [`buildings/skyscraper_glass`](https://mint.gg/free-3d-models/glass-skyscraper-tower) [`buildings/skyscraper_art_deco`](https://mint.gg/free-3d-models/art-deco-skyscraper) [`buildings/office_mid_rise`](https://mint.gg/free-3d-models/mid-rise-office-building) [`buildings/water_tower`](https://mint.gg/free-3d-models/metal-water-tower) [`buildings/lifeguard_tower`](https://mint.gg/free-3d-models/lifeguard-tower) [`buildings/warehouse`](https://mint.gg/free-3d-models/industrial-metal-warehouse) [`props/atm`](https://mint.gg/free-3d-models/atm-machine) [`props/billboard`](https://mint.gg/free-3d-models/blank-roadside-billboard) [`props/dumpster`](https://mint.gg/free-3d-models/green-metal-dumpster) [`props/newspaper_box`](https://mint.gg/free-3d-models/newspaper-vending-box) [`props/vending_machine`](https://mint.gg/free-3d-models/outdoor-vending-machine) [`props/parking_meter`](https://mint.gg/free-3d-models/coin-parking-meter) [`props/gas_pump`](https://mint.gg/free-3d-models/vintage-gas-pump) [`props/car_lift`](https://mint.gg/free-3d-models/two-post-car-lift) [`props/donkey`](https://mint.gg/free-3d-models/donkey) [`props/chihuahua`](https://mint.gg/free-3d-models/chihuahua-dog) [`props/maracas`](https://mint.gg/free-3d-models/maracas) [`props/banknotes`](https://mint.gg/free-3d-models/stack-of-cash-banknotes) [`props/duffel_bag`](https://mint.gg/free-3d-models/gym-duffel-bag) [`props/surfboard`](https://mint.gg/free-3d-models/shortboard-surfboard) [`props/agave`](https://mint.gg/free-3d-models/agave-plant) [`props/prickly_pear`](https://mint.gg/free-3d-models/prickly-pear-cactus) [`props/mariachi_statue`](https://mint.gg/free-3d-models/mexican-mariachi-musician) [`props/luchador_statue`](https://mint.gg/free-3d-models/masked-luchador-wrestler) [`props/catrina_statue`](https://mint.gg/free-3d-models/day-of-the-dead-catrina) | [Mint free library](https://mint.gg/free-3d-models) | mint.gg, AI-made | CC0 | reduced, scaled to real size, wheels and rotors separated |
| Guns, grenades, gear, `combat_knife`, `hand_axe` | [sint-3d arsenal](https://github.com/inhabitants/sint-3d) | Sint.fyi, AI-made | CC BY 4.0 | turned to face +Z, `muzzle` added |
| `baseball_bat` `machete` `crowbar` (crowbar_01) `pipe_wrench` `sledgehammer` (sledgehammer_01) `scoped_bolt_rifle` (bolt_action_rifle_7_62) | [Poly Haven](https://polyhaven.com/models) | Poly Haven | CC0 | reduced |
| `phones/phone_expensive` | [iPhone 17 Pro Max](https://sketchfab.com/3d-models/iphone-17-pro-max-87fc1df741384124a8ce0226d2b2058d) | MajdyModels | CC BY 4.0 | logo removed, screen made separate |
| `phones/phone_cheap` | [Old Phone](https://opengameart.org/content/old-phone) | OpenGameArt | CC0 | screen made separate |
| `people/*`, `animations/male`, `animations/female` | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Microsoft | MIT (`LICENSE-Rocketbox.txt`) | reduced; José is Wood_Male_01 recoloured, with a sombrero |
| `animations/actions` | [Universal Animation Library 1 and 2](https://quaternius.com) | Quaternius | CC0 | moved onto the Rocketbox skeleton |
| Props below | Poly Haven, `https://polyhaven.com/a/<name>` | Poly Haven | CC0 | reduced |
| `textures/*` | Poly Haven, same names | Poly Haven | CC0 | resized |
| `sky/*` | Poly Haven: day kloofendal_48d_partly_cloudy_puresky, golden_hour belfast_sunset_puresky, dusk qwantani_dusk_2_puresky, night qwantani_night_puresky, overcast kloofendal_overcast_puresky | Poly Haven | CC0 | turned into JPG |
| `chancla` `sombrero` `police_lightbar` `taxi_sign` `palm` `palm_tall` `saguaro` `papel_picado` `pinata` `street_light` `guardrail` `highway_sign` | made for this game | | free to use | |

Poly Haven props: `aircon_unit` (exterior_aircon_unit), `ammo_box`, `apartment_facade_kit` (modular_urban_apartments_facade), `barrel` (Barrel_01), `boombox`, `boulder_01`, `boulder_02` (namaqualand_boulder_02), `cafe_table_set` (outdoor_table_chair_set_01), `cardboard_box_01`, `cash_register` (CashRegister_01), `chainlink_fence_kit` (modular_chainlink_fence), `coffee_cart` (CoffeeCart_01), `covered_car`, `fire_escape_kit` (modular_fire_escape), `fire_hydrant`, `garden_gnome`, `grass` (grass_medium_01), `lifebuoy`, `manhole_cover` (water_manhole_cover), `metal_trash_can`, `old_tyre`, `painted_wooden_bench`, `payphone` (korean_public_payphone_01), `picnic_table` (wooden_picnic_table), `planter_box_01`, `plastic_chair` (plastic_monobloc_chair_01), `plastic_crate_01`, `potted_plant` (potted_plant_01), `power_box` (power_box_01), `propane_tank`, `road_barrier` (concrete_road_barrier), `rollershutter_door`, `security_camera` (security_camera_01), `shrub_03`, `shutter_window` (rollershutter_window_01), `soccer_ball` (football), `sofa` (Sofa_01), `steel_shelves` (steel_frame_shelves_01), `street_lamp_old` (street_lamp_01), `street_lamp_wall` (street_lamp_02), `street_rat`, `street_seating` (modular_street_seating), `succulent` (cheiridopsis_succulent), `television` (Television_01), `tool_chest` (metal_tool_chest), `trashbag`, `tree_island` (island_tree_02), `tree_jacaranda` (jacaranda_tree), `tree_quiver` (quiver_tree_01), `utility_box_01`, `utility_box_02`, `wet_floor_sign` (WetFloorSign_01), `wooden_crate_01`, `wooden_pier_kit` (modular_wooden_pier).

**Trademarks.** These licences cover the 3D models, not the makers' brands. Badges, logos and plates are gone, but the Mustang, Tesla, Odyssey and iPhone shapes can still be recognised, and `taxi` has a blurry round badge that looks like a real one. That is normal for a free fan game. Before selling it, swap them or get advice. Give them made-up names in the game.

## What could not be had for free without an account

| Wanted | Where it is | Best free thing here |
|---|---|---|
| Trucks, buses and motorcycles with an interior and opening doors | Sketchfab, free with a login | the closed ones here |
| Hands up, cowering and rifle-holding clips | Mixamo, free with an Adobe login, but its files may not be shared on their own in a public repository | pose them in code |
| Radio songs with English singing | paid music libraries | instrumental tracks |
| Studio voice actors | paid | Kokoro voices, one per character |
