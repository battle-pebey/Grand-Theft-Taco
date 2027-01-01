# Sounds and music

All files are OGG, load with `THREE.AudioLoader`, `new Audio()` or `decodeAudioData`, and are inside `models/` because that folder is already packed into the app. Effects are mono, so they can be placed in the world; music is stereo.
Names ending in `_loop` are made to repeat. Numbered files (`punch_1`, `punch_2`) are takes of the same sound: pick one at random each time so it does not get repetitive, and vary `playbackRate` by 5 percent or so.

## Effects

- **`cars/`** `alarm_chirp` `alarm_loop` `bump_1` `bump_2` `bump_3` `crash_1` `crash_2` `door_close` `door_open` `engine_high_loop` `engine_idle_loop` `engine_idle_v8_loop` `engine_low_loop` `engine_rev` (6s) `engine_rev_sport` (6s) `engine_rev_v8` `engine_start_1` `engine_start_2` `engine_start_fail` `engine_start_v8` (5s) `garage_door_close` (9.9s) `garage_door_open` (10.9s) `gear_shift` `horn` `hotwire_spark_1` `hotwire_spark_2` `lock` `pass_by_1` (6s) `pass_by_2` (6s) `skid_1` `skid_2` `skid_3` `skid_short_1` `skid_short_2` `trunk_close` `trunk_open` `unlock` `window_down` `window_up`
- **`fight/`** `bat_hit` `body_fall` `bone` `chancla_slap` `draw_blade` `kick_1` `kick_2` `metal_hit` `punch_1` `punch_2` `punch_3` `punch_hard_1` `punch_hard_2` `punch_hard_3` `stab` `swing_1` `swing_2` `swing_light_1` `swing_light_2` `whip`
- **`glass/`** `bottle_break` `crack_1` `crack_2` `crack_3` `window_break`
- **`people/`** `applause` (12s) `breath_tired` (10.2s) `burp` `crowd` (12s) `drink` `eat` `gasp_1` `gasp_2` `man1_death` `man1_effort` `man1_hurt_1` `man1_hurt_2` `man1_hurt_3` `man1_laugh` `man2_death` `man2_effort` `man2_hurt_1` `man2_hurt_2` `man2_hurt_3` `man2_laugh` `man_scream_1` `man_scream_2` `man_scream_3` `man_scream_fall` `snore` (5s) `woman1_death` `woman1_effort` `woman1_hurt_1` `woman1_hurt_2` `woman1_laugh` `woman2_death` `woman2_hurt_1` `woman2_hurt_2` `woman2_laugh` `woman_scream_1` `woman_scream_2` `woman_scream_3`
- **`npc/`** everything passers-by say, in 16 voices, made with Kokoro-82M (Apache-2.0) by `tools/npc-voices`. `index.js` lists them
- **`police/`** `airhorn` `radio_beep` `siren_phaser_loop` `siren_wail_loop` `siren_yelp_loop`
- **`steps/`** `concrete_land` `concrete_run_1` `concrete_run_2` `concrete_run_3` `concrete_walk_1` `concrete_walk_2` `concrete_walk_3` `concrete_walk_4` `grass_run_1` `grass_run_2` `grass_walk_1` `grass_walk_2` `grass_walk_3` `metal_walk_1` `metal_walk_2` `sand_run_1` `sand_run_2` `sand_walk_1` `sand_walk_2` `sand_walk_3` `wood_run_1` `wood_run_2` `wood_walk_1` `wood_walk_2` `wood_walk_3`
- **`ui/`** `busy_loop` `camera` `cash` `coins` `dial_tone_loop` `error` `hang_up` `heartbeat` `key_press` `menu_back` `menu_move` `menu_select` `message_received` `message_received_2` `message_sent` `mission_failed` `mission_failed_funny` `mission_passed` `mission_passed_guitar` `mission_start` `phone_close` `phone_open` `pickup` `radio_tune` `ringback_loop` `ringtone_cheap` (5s) `ringtone_expensive` `ringtone_old_bell` `wanted_star`
- **`water/`** `ocean_loop` `splash_big` `splash_small` `swim_stroke` `underwater_loop`
- **`weapons/`** `bullet_metal_1` `bullet_metal_2` `bullet_wall` `bullet_wood` `empty_click` `equip` `explosion_1` `explosion_2` `explosion_3` `grenade_bounce` `grenade_pin` `hit_marker` `hit_marker_kill` `pistol_1` `pistol_2` `pistol_far` `pistol_heavy_1` `pistol_heavy_2` `pistol_light` `pistol_silenced` `reload_1` `reload_2` `reload_3` `reload_4` `revolver_1` `revolver_2` `rifle_1` `rifle_2` `rifle_3` `rifle_ar_1` `rifle_ar_2` `rifle_burst` `rifle_far` `rifle_silenced` `rocket_launch` `shell_1` `shell_2` `shell_3` `shotgun_1` `shotgun_2` `shotgun_far` `smg_1` `smg_2` `smg_burst` `smg_fast` `sniper_1` `sniper_far`
- **`world/`** `airplane` (12s) `beach_loop` `cat` `chicken` `city_loop` `construction_loop` `crate_break` `dog_bark_1` `dog_bark_2` `door_close` `door_knock` `door_open` `fire` `grill_sizzle` (12s) `helicopter` (12s) `keys` `night_loop` `park_loop` `rain_loop` `restaurant_loop` `rooster` `seagull_1` `seagull_2` `shop_bell` `thunder`

Tips
- Engines: cross-fade `engine_idle_loop`, `engine_low_loop` and `engine_high_loop` by speed, and raise `playbackRate` with the revs. `engine_idle_v8_loop` is for `muscle`.
- Shots: the `_far` takes are recorded from further away. Use them for police and gang members down the street.
- `police/siren_wail_loop` is normal driving, `siren_yelp_loop` is junctions and close chases, `siren_phaser_loop` is for high wanted levels.
- Hotwiring: `hotwire_spark_1`, `hotwire_spark_2`, then `engine_start_fail`, then `engine_start_1`, with `alarm_loop` over it.
- Phone: `ringback_loop` is what the caller hears, `ringtone_expensive` and `ringtone_cheap` match the two phones.

## Music (`music/`)

- Rock: `rock_clean_rock` `rock_electric_rock` `rock_unchained_destiny` `rock_downtown_destruction`
- Hip-hop: `hiphop_funky_jam` `hiphop_sims_type_beat` `hiphop_lofi_loop`
- Dance: `dance_funky_house` `dance_cant_resist_the_groove` `dance_silent_dance_floor`
- Funk: `funk_make_money` `funk_make_funk` `funk_sleep`
- Reggae: `reggae_reggae`
- Country: `country_country`
- Tense, for missions: `mission_heavy_heist` `mission_tense_drive` `mission_tension`
- Police chases: `chase_in_the_night` `chase_chase`
- Mexican: `mexican_corrido_del_repartidor` (accordion polka) `mexican_corrido_de_la_chancla` (guitar, tuba, trombones) `mexican_la_cucaracha` (mariachi)
- Reggaeton: `reggaeton_calor_de_taco`
- Title screen: `title_theme`

All instrumental. Loudness is matched between tracks.

## Where each sound came from

- **Oculus Audio Pack 01** by Oculus VR, LLC, CC BY 4.0, https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/ (through https://github.com/facebookincubator/Meta-open-sound). Needs the credit in `../CREDITS.txt`. Trimmed, levelled, made mono.
- **The Free Firearm Sound Library** by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney, CC0, https://opengameart.org/content/the-free-firearm-sound-library (through https://github.com/blkpanfa/sidekick-sounds). Real guns. `pistol_silenced` and `rifle_silenced` are the same recordings, muffled.
- **Car recordings** from Freesound, CC0, each linked below (through https://github.com/theworker02/car-engine-sound-library).
- **game-sfx**, CC0, https://github.com/ChrisWu132/game-sfx: sounds from Kenney, OpenGameArt and Freesound.
- **Made for this game**: sirens, car alarm, dial tones, radio tuning and one spark. Real ones are electronic tones too.

| File | Source | Licence |
|---|---|---|
| `cars/alarm_chirp` | made for this game | own |
| `cars/alarm_loop` | made for this game | own |
| `cars/bump_1` | Kenney (https://kenney.nl): impact-sounds/impactMetal_heavy_001.mp3 | CC0 |
| `cars/bump_2` | Kenney (https://kenney.nl): impact-sounds/impactMetal_heavy_003.mp3 | CC0 |
| `cars/bump_3` | Kenney (https://kenney.nl): impact-sounds/impactPlate_heavy_002.mp3 | CC0 |
| `cars/crash_1` | Kenney impact-sounds/impactMetal_heavy_001.mp3 + zuujis-cc0/opengameart-sound-effect-10/100-cc0-sfx/100-CC0-SFX_0/slam_03.ogg + zuujis-cc0/opengameart-sound-effect-10/75-cc0-breaking-falling-hit-sfx/sfx_breaking_and_falling/bfh1_glass_breaking_01.ogg + zuujis-cc0/opengameart-sound-effect-11/68-workshop-sounds/workshop/workshop/workshop - loud clatter.wav | CC0 |
| `cars/crash_2` | Kenney impact-sounds/impactMetal_heavy_003.mp3 + zuujis-cc0/opengameart-sound-effect-10/100-cc0-sfx/100-CC0-SFX_0/slam_02.ogg + zuujis-cc0/opengameart-sound-effect-10/75-cc0-breaking-falling-hit-sfx/sfx_breaking_and_falling/bfh1_glass_breaking_04.ogg + zuujis-cc0/opengameart-sound-effect-11/68-workshop-sounds/workshop/workshop/workshop - metal clatter.wav | CC0 |
| `cars/door_close` | Oculus Audio Pack 01: VEHDoor_CarDoorClose_OS_01 | CC BY 4.0 |
| `cars/door_open` | Oculus Audio Pack 01: VEHDoor_CarDoorOpen_OS_01 | CC BY 4.0 |
| `cars/engine_high_loop` | Oculus Audio Pack 01: VEHCar_CarEngineHigh_LOOP_01 | CC BY 4.0 |
| `cars/engine_idle_loop` | Car Starting And Idling by mhtaylor67, https://freesound.org/people/mhtaylor67/sounds/126036/ | CC0 |
| `cars/engine_idle_v8_loop` | Ford Mustang Engine (1985).wav by lmbubec, https://freesound.org/people/lmbubec/sounds/119449/ | CC0 |
| `cars/engine_low_loop` | Oculus Audio Pack 01: VEHCar_CarEngineSlow_LOOP_01 | CC BY 4.0 |
| `cars/engine_rev` | Old 2001 Honda Civic Engine by Joaofmms, https://freesound.org/people/Joaofmms/sounds/424738/ | CC0 |
| `cars/engine_rev_sport` | S63 AMG V8 Engine Revs by marcelweiss, https://freesound.org/people/marcelweiss/sounds/505321/ | CC0 |
| `cars/engine_rev_v8` | Big Block V8 Rev.mp3 by Henaway, https://freesound.org/people/Henaway/sounds/127980/ | CC0 |
| `cars/engine_start_1` | Car Starting And Idling by mhtaylor67, https://freesound.org/people/mhtaylor67/sounds/126036/ | CC0 |
| `cars/engine_start_2` | Ford Ranger (2000) RPM variations outside 4 mics by YannSauvin, https://freesound.org/people/YannSauvin/sounds/779214/ | CC0 |
| `cars/engine_start_fail` | car_engine_won't start.wav by KRAFTWERK2K1, https://freesound.org/people/KRAFTWERK2K1/sounds/32416/ | CC0 |
| `cars/engine_start_v8` | mustang 7.wav by VacekH, https://freesound.org/people/VacekH/sounds/205510/ | CC0 |
| `cars/garage_door_close` | Oculus Audio Pack 01: DOORMetl_GarageDoorClose_OS_01 | CC BY 4.0 |
| `cars/garage_door_open` | Oculus Audio Pack 01: DOORMetl_GarageDoorOpen_OS_01 | CC BY 4.0 |
| `cars/gear_shift` | Oculus Audio Pack 01: VEHMech_CarShiftStick_OS_01 | CC BY 4.0 |
| `cars/horn` | zuujis-cc0/opengameart-sound-effect-8/car-sound-effects-pack-low-quality/car_sound_effects_pack/Car_Horn.ogg | CC0 |
| `cars/hotwire_spark_1` | zuujis-cc0/opengameart-sound-effect-12/spell-sounds/electricspell.ogg | CC0 |
| `cars/hotwire_spark_2` | made for this game | own |
| `cars/lock` | Oculus Audio Pack 01: MECHLock_DoorLockKey_OS_02 | CC BY 4.0 |
| `cars/pass_by_1` | mustang 1.wav by VacekH, https://freesound.org/people/VacekH/sounds/205504/ | CC0 |
| `cars/pass_by_2` | Diesel Drive by #1 MZ000004.wav by DAVESTALKER, https://freesound.org/people/DAVESTALKER/sounds/443322/ | CC0 |
| `cars/skid_1` | Screeching tires 1 by Dorian CLAIR, https://bigsoundbank.com/screeching-tires-1-s2368.html | CC0 |
| `cars/skid_2` | Screeching tires 2 by Dorian CLAIR, https://bigsoundbank.com/screeching-tires-2-s2369.html | CC0 |
| `cars/skid_3` | Screeching tires 4 by Dorian CLAIR, https://bigsoundbank.com/screeching-tires-4-s2371.html | CC0 |
| `cars/skid_short_1` | https://freesound.org/s/233557/ by waveplay | CC0 |
| `cars/skid_short_2` | https://freesound.org/s/104026/ by RutgerMuller | CC0 |
| `cars/trunk_close` | Oculus Audio Pack 01: VEHDoor_CarTrunkClose_OS_01 | CC BY 4.0 |
| `cars/trunk_open` | Oculus Audio Pack 01: DOORMetl_HatchOpen_OS_01 | CC BY 4.0 |
| `cars/unlock` | Oculus Audio Pack 01: MECHLock_DoorUnlockKey_OS_02 | CC BY 4.0 |
| `cars/window_down` | Oculus Audio Pack 01: VEHWndw_CarWindowOpen_OS_01 | CC BY 4.0 |
| `cars/window_up` | Oculus Audio Pack 01: VEHWndw_CarWindowClose_OS_01 | CC BY 4.0 |
| `fight/bat_hit` | Kenney (https://kenney.nl): impact-sounds/impactWood_heavy_000.mp3 | CC0 |
| `fight/body_fall` | Kenney (https://kenney.nl): impact-sounds/impactSoft_heavy_001.mp3 | CC0 |
| `fight/bone` | Oculus Audio Pack 01: GOREBone_BonesBreaking_OS_01 | CC BY 4.0 |
| `fight/chancla_slap` | zuujis-cc0/opengameart-sound-effect-10/sound-effects-pack/Owlish Media Sound Effects/Impacts/slap2.wav | CC0 |
| `fight/draw_blade` | Kenney (https://kenney.nl): rpg-audio/drawKnife1.mp3 | CC0 |
| `fight/kick_1` | Oculus Audio Pack 01: FGHTImpt_Kick_OS_01 | CC BY 4.0 |
| `fight/kick_2` | Oculus Audio Pack 01: FGHTImpt_Kick_OS_03 | CC BY 4.0 |
| `fight/metal_hit` | Kenney (https://kenney.nl): impact-sounds/impactMetal_medium_001.mp3 | CC0 |
| `fight/punch_1` | Oculus Audio Pack 01: FGHTImpt_PunchRegular_OS_01 | CC BY 4.0 |
| `fight/punch_2` | Oculus Audio Pack 01: FGHTImpt_PunchRegular_OS_02 | CC BY 4.0 |
| `fight/punch_3` | Oculus Audio Pack 01: FGHTImpt_PunchRegular_OS_03 | CC BY 4.0 |
| `fight/punch_hard_1` | Oculus Audio Pack 01: FGHTImpt_PunchHarder_OS_01 | CC BY 4.0 |
| `fight/punch_hard_2` | Oculus Audio Pack 01: FGHTImpt_PunchHarder_OS_02 | CC BY 4.0 |
| `fight/punch_hard_3` | Oculus Audio Pack 01: FGHTImpt_PunchHardest_OS_01 | CC BY 4.0 |
| `fight/stab` | Kenney (https://kenney.nl): rpg-audio/knifeSlice2.mp3 | CC0 |
| `fight/swing_1` | Oculus Audio Pack 01: WHSH_WhooshMedium_OS_01 | CC BY 4.0 |
| `fight/swing_2` | Oculus Audio Pack 01: WHSH_WhooshMedium_OS_02 | CC BY 4.0 |
| `fight/swing_light_1` | Oculus Audio Pack 01: WHSH_WhooshSmall_OS_01 | CC BY 4.0 |
| `fight/swing_light_2` | Oculus Audio Pack 01: WHSH_WhooshSmall_OS_02 | CC BY 4.0 |
| `fight/whip` | zuujis-cc0/opengameart-sound-effect-12/sound-effects-from-monster-rpg-2/Monster RPG 2 Sound Effects - OGG/Monster RPG 2 Sound Effects - OGG/Whip.ogg | CC0 |
| `glass/bottle_break` | Oculus Audio Pack 01: GLASBrk_GlassBottleBreak_OS_01 | CC BY 4.0 |
| `glass/crack_1` | Kenney (https://kenney.nl): impact-sounds/impactGlass_heavy_000.mp3 | CC0 |
| `glass/crack_2` | Kenney (https://kenney.nl): impact-sounds/impactGlass_heavy_002.mp3 | CC0 |
| `glass/crack_3` | Kenney (https://kenney.nl): impact-sounds/impactGlass_heavy_004.mp3 | CC0 |
| `glass/window_break` | Oculus Audio Pack 01: GLASBrk_WindowPaneSmallBreak_OS_01 | CC BY 4.0 |
| `people/applause` | zuujis-cc0/opengameart-sound-effect-10/applause-in-a-large-hall-or-church/applause-clapping-church-crowd-immersive.wav | CC0 |
| `people/breath_tired` | Oculus Audio Pack 01: HMNBrth_MaleBreathing_OS_01 | CC BY 4.0 |
| `people/burp` | Oculus Audio Pack 01: HMNBurp_Burp_OS_01 | CC BY 4.0 |
| `people/crowd` | zuujis-cc0/opengameart-sound-effect-9/crowd-shoutingspeaking-ambience/crowd_shouting_0.ogg | CC0 |
| `people/drink` | zuujis-cc0/opengameart-sound-effect-10/sound-effects-pack/Owlish Media Sound Effects/Human/drink-sip-and-swallow.wav | CC0 |
| `people/eat` | zuujis-cc0/opengameart-sound-effect-8/crunch-sounds-cucumber/crunch_5_0.ogg | CC0 |
| `people/gasp_1` | https://freesound.org/s/341908/ by bacruz666 | CC0 |
| `people/gasp_2` | https://freesound.org/s/180005/ by GentlemanWalrus | CC0 |
| `people/man1_death` | Oculus Audio Pack 01: VOXMale_Male01Death_OS_01 | CC BY 4.0 |
| `people/man1_effort` | Oculus Audio Pack 01: VOXEfrt_Male01Effort_OS_01 | CC BY 4.0 |
| `people/man1_hurt_1` | Oculus Audio Pack 01: VOXMale_Male01Hurt_OS_01 | CC BY 4.0 |
| `people/man1_hurt_2` | Oculus Audio Pack 01: VOXMale_Male01Hurt_OS_02 | CC BY 4.0 |
| `people/man1_hurt_3` | Oculus Audio Pack 01: VOXMale_Male01Hurt_OS_03 | CC BY 4.0 |
| `people/man1_laugh` | Oculus Audio Pack 01: VOXLaff_Male01Laugh_OS_01 | CC BY 4.0 |
| `people/man2_death` | Oculus Audio Pack 01: VOXMale_Male02Death_OS_01 | CC BY 4.0 |
| `people/man2_effort` | Oculus Audio Pack 01: VOXEfrt_Male02Effort_OS_01 | CC BY 4.0 |
| `people/man2_hurt_1` | Oculus Audio Pack 01: VOXMale_Male02Hurt_OS_01 | CC BY 4.0 |
| `people/man2_hurt_2` | Oculus Audio Pack 01: VOXMale_Male02Hurt_OS_02 | CC BY 4.0 |
| `people/man2_hurt_3` | Oculus Audio Pack 01: VOXMale_Male02Hurt_OS_03 | CC BY 4.0 |
| `people/man2_laugh` | Oculus Audio Pack 01: VOXLaff_Male02Laugh_OS_01 | CC BY 4.0 |
| `people/man_scream_1` | Oculus Audio Pack 01: VOXScrm_MaleScream_OS_01 | CC BY 4.0 |
| `people/man_scream_2` | Oculus Audio Pack 01: VOXScrm_MaleScream_OS_02 | CC BY 4.0 |
| `people/man_scream_3` | Oculus Audio Pack 01: VOXScrm_MaleScream_OS_03 | CC BY 4.0 |
| `people/man_scream_fall` | Oculus Audio Pack 01: VOXMale_Male01DeathScream_OS_01 | CC BY 4.0 |
| `people/snore` | https://freesound.org/s/180148/ by justinstroud | CC0 |
| `people/woman1_death` | Oculus Audio Pack 01: VOXFem_Female01Death_OS_01 | CC BY 4.0 |
| `people/woman1_effort` | Oculus Audio Pack 01: VOXEfrt_Female01Effort_OS_01 | CC BY 4.0 |
| `people/woman1_hurt_1` | Oculus Audio Pack 01: VOXFem_Female01Hurt_OS_01 | CC BY 4.0 |
| `people/woman1_hurt_2` | Oculus Audio Pack 01: VOXFem_Female01Hurt_OS_02 | CC BY 4.0 |
| `people/woman1_laugh` | Oculus Audio Pack 01: VOXLaff_Female01Laugh_OS_01 | CC BY 4.0 |
| `people/woman2_death` | Oculus Audio Pack 01: VOXFem_Female02Death_OS_01 | CC BY 4.0 |
| `people/woman2_hurt_1` | Oculus Audio Pack 01: VOXFem_Female02Hurt_OS_01 | CC BY 4.0 |
| `people/woman2_hurt_2` | Oculus Audio Pack 01: VOXFem_Female02Hurt_OS_02 | CC BY 4.0 |
| `people/woman2_laugh` | Oculus Audio Pack 01: VOXLaff_Female02Laugh_OS_01 | CC BY 4.0 |
| `people/woman_scream_1` | Oculus Audio Pack 01: VOXScrm_FemaleScream_OS_01 | CC BY 4.0 |
| `people/woman_scream_2` | Oculus Audio Pack 01: VOXFem_Female01DeathScream_OS_01 | CC BY 4.0 |
| `people/woman_scream_3` | Oculus Audio Pack 01: VOXFem_Female02DeathScream_OS_01 | CC BY 4.0 |
| `police/airhorn` | made for this game | own |
| `police/radio_beep` | made for this game | own |
| `police/siren_phaser_loop` | made for this game | own |
| `police/siren_wail_loop` | made for this game | own |
| `police/siren_yelp_loop` | made for this game | own |
| `steps/concrete_land` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteLand_OS_01 | CC BY 4.0 |
| `steps/concrete_run_1` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteRun_OS_01 | CC BY 4.0 |
| `steps/concrete_run_2` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteRun_OS_02 | CC BY 4.0 |
| `steps/concrete_run_3` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteRun_OS_03 | CC BY 4.0 |
| `steps/concrete_walk_1` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteWalk_OS_01 | CC BY 4.0 |
| `steps/concrete_walk_2` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteWalk_OS_02 | CC BY 4.0 |
| `steps/concrete_walk_3` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteWalk_OS_03 | CC BY 4.0 |
| `steps/concrete_walk_4` | Oculus Audio Pack 01: FEETHmn_ShoeConcreteWalk_OS_04 | CC BY 4.0 |
| `steps/grass_run_1` | Oculus Audio Pack 01: FEETHmn_ShoeGrassRun_OS_01 | CC BY 4.0 |
| `steps/grass_run_2` | Oculus Audio Pack 01: FEETHmn_ShoeGrassRun_OS_02 | CC BY 4.0 |
| `steps/grass_walk_1` | Oculus Audio Pack 01: FEETHmn_ShoeGrassWalk_OS_01 | CC BY 4.0 |
| `steps/grass_walk_2` | Oculus Audio Pack 01: FEETHmn_ShoeGrassWalk_OS_02 | CC BY 4.0 |
| `steps/grass_walk_3` | Oculus Audio Pack 01: FEETHmn_ShoeGrassWalk_OS_03 | CC BY 4.0 |
| `steps/metal_walk_1` | Oculus Audio Pack 01: FEETHmn_ShoeMetalWalk_OS_01 | CC BY 4.0 |
| `steps/metal_walk_2` | Oculus Audio Pack 01: FEETHmn_ShoeMetalWalk_OS_02 | CC BY 4.0 |
| `steps/sand_run_1` | Oculus Audio Pack 01: FEETHmn_ShoeDirtRun_OS_01 | CC BY 4.0 |
| `steps/sand_run_2` | Oculus Audio Pack 01: FEETHmn_ShoeDirtRun_OS_02 | CC BY 4.0 |
| `steps/sand_walk_1` | Oculus Audio Pack 01: FEETHmn_ShoeDirtWalk_OS_01 | CC BY 4.0 |
| `steps/sand_walk_2` | Oculus Audio Pack 01: FEETHmn_ShoeDirtWalk_OS_02 | CC BY 4.0 |
| `steps/sand_walk_3` | Oculus Audio Pack 01: FEETHmn_ShoeDirtWalk_OS_03 | CC BY 4.0 |
| `steps/wood_run_1` | Oculus Audio Pack 01: FEETHmn_ShoeWoodRun_OS_01 | CC BY 4.0 |
| `steps/wood_run_2` | Oculus Audio Pack 01: FEETHmn_ShoeWoodRun_OS_02 | CC BY 4.0 |
| `steps/wood_walk_1` | Oculus Audio Pack 01: FEETHmn_ShoeWoodWalk_OS_01 | CC BY 4.0 |
| `steps/wood_walk_2` | Oculus Audio Pack 01: FEETHmn_ShoeWoodWalk_OS_02 | CC BY 4.0 |
| `steps/wood_walk_3` | Oculus Audio Pack 01: FEETHmn_ShoeWoodWalk_OS_03 | CC BY 4.0 |
| `ui/busy_loop` | made for this game | own |
| `ui/camera` | zuujis-cc0/opengameart-sound-effect-10/202-more-sound-effects/MoreSounds/Camera/Camera_03.wav | CC0 |
| `ui/cash` | Kenney impact-sounds/impactBell_heavy_001.mp3 + Kenney rpg-audio/handleCoins.mp3 + Kenney rpg-audio/metalLatch.mp3 | CC0 |
| `ui/coins` | Kenney (https://kenney.nl): rpg-audio/handleCoins2.mp3 | CC0 |
| `ui/dial_tone_loop` | made for this game | own |
| `ui/error` | Oculus Audio Pack 01: UIAlert_WoodError_OS_01 | CC BY 4.0 |
| `ui/hang_up` | made for this game | own |
| `ui/heartbeat` | zuujis-cc0/opengameart-sound-effect-11/heartbeat-sounds/heartbeat_fast_0.wav | CC0 |
| `ui/key_press` | Kenney (https://kenney.nl): interface-sounds/click_002.mp3 | CC0 |
| `ui/menu_back` | Kenney (https://kenney.nl): interface-sounds/back_002.mp3 | CC0 |
| `ui/menu_move` | Kenney (https://kenney.nl): interface-sounds/tick_001.mp3 | CC0 |
| `ui/menu_select` | Kenney (https://kenney.nl): interface-sounds/select_002.mp3 | CC0 |
| `ui/message_received` | Oculus Audio Pack 01: UIAlert_Notification_OS_01 | CC BY 4.0 |
| `ui/message_received_2` | Oculus Audio Pack 01: UIAlert_Notification_OS_03 | CC BY 4.0 |
| `ui/message_sent` | zuujis-cc0/opengameart-sound-effect-11/3-pop-sounds/3pops/3pops/pop3.ogg | CC0 |
| `ui/mission_failed` | Oculus Audio Pack 01: MUSCStngr_LossOrchestral_OS_01 | CC BY 4.0 |
| `ui/mission_failed_funny` | https://freesound.org/s/413204/ by joepayne | CC0 |
| `ui/mission_passed` | Oculus Audio Pack 01: MUSCStngr_VictoryOrchestral_OS_02 | CC BY 4.0 |
| `ui/mission_passed_guitar` | Oculus Audio Pack 01: MUSCStngr_AcousticGuitarPositive_OS_01 | CC BY 4.0 |
| `ui/mission_start` | Oculus Audio Pack 01: MUSCStngr_MarchingSnare_OS_01 | CC BY 4.0 |
| `ui/phone_close` | Oculus Audio Pack 01: UIClick_CasualPopsBack_OS_01 | CC BY 4.0 |
| `ui/phone_open` | Oculus Audio Pack 01: UIClick_CasualPopsConfirm_OS_01 | CC BY 4.0 |
| `ui/pickup` | Kenney (https://kenney.nl): interface-sounds/confirmation_002.mp3 | CC0 |
| `ui/radio_tune` | made for this game | own |
| `ui/ringback_loop` | made for this game | own |
| `ui/ringtone_cheap` | zuujis-cc0/opengameart-sound-effect-9/crank-movie-telephone-ringtone/crank_ringtone.mp3 | CC0 |
| `ui/ringtone_expensive` | Oculus Audio Pack 01: UIAlert_MusicTone_OS_02 | CC BY 4.0 |
| `ui/ringtone_old_bell` | zuujis-cc0/opengameart-sound-effect-10/sound-effects-pack/Owlish Media Sound Effects/Technology/Phonering-otherend.wav | CC0 |
| `ui/wanted_star` | Oculus Audio Pack 01: MUSCStngr_SnareCrash_OS_01 | CC BY 4.0 |
| `water/ocean_loop` | Oculus Audio Pack 01: WATRWave_OceanWaves_LOOP_01 | CC BY 4.0 |
| `water/splash_big` | zuujis-cc0/opengameart-sound-effect-12/6-short-water-splashes/ezwa-water_splash/ezwa-water_splash/water_splash-04.flac | CC0 |
| `water/splash_small` | zuujis-cc0/opengameart-sound-effect-12/tiny-naval-battle-sounds-set/qubodup-NavalBattleSoundSet-cc0_0/qubodup-NavalBattleSoundSet-cc0/Splash.wav | CC0 |
| `water/swim_stroke` | zuujis-cc0/opengameart-sound-effect-6/various-sound-effects-0/swim_0.wav | CC0 |
| `water/underwater_loop` | Oculus Audio Pack 01: AMBUndwtr_Underwater_LOOP_01 | CC BY 4.0 |
| `weapons/bullet_metal_1` | Oculus Audio Pack 01: METLImpt_MetalHitSurface_OS_01 | CC BY 4.0 |
| `weapons/bullet_metal_2` | Oculus Audio Pack 01: METLImpt_MetalHitSurface_OS_03 | CC BY 4.0 |
| `weapons/bullet_wall` | Kenney (https://kenney.nl): impact-sounds/impactMining_001.mp3 | CC0 |
| `weapons/bullet_wood` | Kenney (https://kenney.nl): impact-sounds/impactWood_heavy_002.mp3 | CC0 |
| `weapons/empty_click` | Oculus Audio Pack 01: MECHSwtch_SwitchSmallOn_OS_01 | CC BY 4.0 |
| `weapons/equip` | Oculus Audio Pack 01: CLOTHMvmt_MovementWithGear_OS_02 | CC BY 4.0 |
| `weapons/explosion_1` | https://freesound.org/s/349797/ by kingsrow | CC0 |
| `weapons/explosion_2` | Kenney (https://kenney.nl): sci-fi-sounds/lowFrequency_explosion_000.mp3 | CC0 |
| `weapons/explosion_3` | Kenney (https://kenney.nl): sci-fi-sounds/explosionCrunch_002.mp3 | CC0 |
| `weapons/grenade_bounce` | Oculus Audio Pack 01: METLImpt_CanDrop_OS_01 | CC BY 4.0 |
| `weapons/grenade_pin` | Kenney (https://kenney.nl): rpg-audio/metalClick.mp3 | CC0 |
| `weapons/hit_marker` | Kenney (https://kenney.nl): interface-sounds/tick_002.mp3 | CC0 |
| `weapons/hit_marker_kill` | Kenney (https://kenney.nl): impact-sounds/impactBell_heavy_002.mp3 | CC0 |
| `weapons/pistol_1` | Free Firearm Sound Library: walther-ppq-near-shot1 | CC0 |
| `weapons/pistol_2` | Free Firearm Sound Library: walther-ppq-near-shot2 | CC0 |
| `weapons/pistol_far` | Free Firearm Sound Library: walther-ppq-mid-shot1 | CC0 |
| `weapons/pistol_heavy_1` | Free Firearm Sound Library: 1911-45-near-shot1 | CC0 |
| `weapons/pistol_heavy_2` | Free Firearm Sound Library: 1911-45-near-shot2 | CC0 |
| `weapons/pistol_light` | Free Firearm Sound Library: ruger-mark-iii-near-shot1 | CC0 |
| `weapons/pistol_silenced` | Free Firearm Sound Library: ruger-mark-iii-near-shot1 | CC0 |
| `weapons/reload_1` | zuujis-cc0/opengameart-sound-effect-9/shotgun-reload-sound-effects/shotgunsounds/ShotgunSounds/Rack.mp3 | CC0 |
| `weapons/reload_2` | zuujis-cc0/opengameart-sound-effect-9/gun-reload-sounds/assaultriflereload1_0.wav | CC0 |
| `weapons/reload_3` | zuujis-cc0/opengameart-sound-effect-9/gun-reload-sound-effects/clipload2.wav | CC0 |
| `weapons/reload_4` | zuujis-cc0/opengameart-sound-effect-9/gun-reload-sounds/shotguncock_0.wav | CC0 |
| `weapons/revolver_1` | Free Firearm Sound Library: smith-wesson-642-near-shot1 | CC0 |
| `weapons/revolver_2` | Free Firearm Sound Library: smith-wesson-642-near-shot2 | CC0 |
| `weapons/rifle_1` | Free Firearm Sound Library: ak-47-near-shot1 | CC0 |
| `weapons/rifle_2` | Free Firearm Sound Library: ak-47-near-shot2 | CC0 |
| `weapons/rifle_3` | Free Firearm Sound Library: ak-47-near-shot3 | CC0 |
| `weapons/rifle_ar_1` | Free Firearm Sound Library: ar-15-near-shot1 | CC0 |
| `weapons/rifle_ar_2` | Free Firearm Sound Library: ar-15-near-shot2 | CC0 |
| `weapons/rifle_burst` | Free Firearm Sound Library: ak-47-near-short-burst | CC0 |
| `weapons/rifle_far` | Free Firearm Sound Library: ak-47-mid-shot1 | CC0 |
| `weapons/rifle_silenced` | Free Firearm Sound Library: ar-15-near-shot1 | CC0 |
| `weapons/rocket_launch` | Kenney (https://kenney.nl): sci-fi-sounds/thrusterFire_002.mp3 | CC0 |
| `weapons/shell_1` | Oculus Audio Pack 01: BLLTShel_ShellCasingConcrete_OS_01 | CC BY 4.0 |
| `weapons/shell_2` | Oculus Audio Pack 01: BLLTShel_ShellCasingConcrete_OS_02 | CC BY 4.0 |
| `weapons/shell_3` | Oculus Audio Pack 01: BLLTShel_ShellCasingConcrete_OS_03 | CC BY 4.0 |
| `weapons/shotgun_1` | Free Firearm Sound Library: mossberg-near-shot1 | CC0 |
| `weapons/shotgun_2` | Free Firearm Sound Library: mossberg-near-shot2 | CC0 |
| `weapons/shotgun_far` | Free Firearm Sound Library: nova-mid-shot1 | CC0 |
| `weapons/smg_1` | Free Firearm Sound Library: carl-gustav-m45-near-shot1 | CC0 |
| `weapons/smg_2` | Free Firearm Sound Library: carl-gustav-m45-mid-shot2 | CC0 |
| `weapons/smg_burst` | Free Firearm Sound Library: carl-gustav-m45-near-short-burst | CC0 |
| `weapons/smg_fast` | Free Firearm Sound Library: ppsh-near-shot1 | CC0 |
| `weapons/sniper_1` | Free Firearm Sound Library: mosin-nagant-near-shot1 | CC0 |
| `weapons/sniper_far` | Free Firearm Sound Library: springfield-1917-3006-mid-shot1 | CC0 |
| `world/airplane` | zuujis-cc0/opengameart-sound-effect-12/war-on-water-sndfx/sndfx/Airplanes/airplane.ogg | CC0 |
| `world/beach_loop` | Oculus Audio Pack 01: AMBSea_BeachWavesStonesBirds_LOOP_01 | CC BY 4.0 |
| `world/cat` | zuujis-cc0/opengameart-sound-effect-8/baby-animals-sounds-pack/baby-animals_0/Meow.ogg | CC0 |
| `world/chicken` | Oculus Audio Pack 01: BIRDFowl_Chicken_OS_01 | CC BY 4.0 |
| `world/city_loop` | Oculus Audio Pack 01: AMBUrbn_CityAmerican_LOOP_01 | CC BY 4.0 |
| `world/construction_loop` | Oculus Audio Pack 01: AMBCnst_ConstructionSiteMedium_LOOP_01 | CC BY 4.0 |
| `world/crate_break` | zuujis-cc0/opengameart-sound-effect-10/100-cc0-metal-and-wood-sfx/100-CC0-wood-metal-SFX/wood_hit_01.ogg | CC0 |
| `world/dog_bark_1` | Oculus Audio Pack 01: ANMLDog_DogBark_OS_01 | CC BY 4.0 |
| `world/dog_bark_2` | Oculus Audio Pack 01: ANMLDog_DogBark_OS_02 | CC BY 4.0 |
| `world/door_close` | Oculus Audio Pack 01: DOORWood_FrontDoorClose_OS_01 | CC BY 4.0 |
| `world/door_knock` | Oculus Audio Pack 01: DOORKnck_OfficeDoorKnock_OS_01 | CC BY 4.0 |
| `world/door_open` | Oculus Audio Pack 01: DOORWood_FrontDoorOpen_OS_01 | CC BY 4.0 |
| `world/fire` | zuujis-cc0/opengameart-sound-effect-11/fire-crackling/fire-1_0.ogg | CC0 |
| `world/grill_sizzle` | fsd50k/dev/137258.wav | CC0 |
| `world/helicopter` | zuujis-cc0/opengameart-sound-effect-9/helicopter-sfx/heli_0.ogg | CC0 |
| `world/keys` | Oculus Audio Pack 01: OBJKey_KeyDrop_OS_01 | CC BY 4.0 |
| `world/night_loop` | Oculus Audio Pack 01: AMBForst_Night_LOOP_01 | CC BY 4.0 |
| `world/park_loop` | Oculus Audio Pack 01: WINDVege_WindTreesBirdsFlies_LOOP_01 | CC BY 4.0 |
| `world/rain_loop` | Oculus Audio Pack 01: RAIN_CityRain_LOOP_01 | CC BY 4.0 |
| `world/restaurant_loop` | Oculus Audio Pack 01: CRWDConv_Restaurant_LOOP_01 | CC BY 4.0 |
| `world/rooster` | https://freesound.org/s/200339/ by jsbarrett | CC0 |
| `world/seagull_1` | zuujis-cc0/opengameart-sound-effect-10/solo-seagull-sound-effects/Seagull Ambient 1.wav | CC0 |
| `world/seagull_2` | zuujis-cc0/opengameart-sound-effect-10/solo-seagull-sound-effects/Seagull Ambient 2.wav | CC0 |
| `world/shop_bell` | zuujis-cc0/opengameart-sound-effect-10/100-cc0-sfx/100-CC0-SFX_0/bell_01.ogg | CC0 |
| `world/thunder` | zuujis-cc0/opengameart-sound-effect-9/100-cc0-sfx-2/sfx_100_v2/sfx100v2_thunder_01.ogg | CC0 |
| `music/rock_clean_rock` | https://opengameart.org/content/clean-rock | CC0 |
| `music/rock_electric_rock` | https://opengameart.org/content/electric-rock | CC0 |
| `music/rock_unchained_destiny` | https://opengameart.org/content/unchained-destiny-rock | CC0 |
| `music/rock_downtown_destruction` | https://opengameart.org/content/rock-music-pack | CC0 |
| `music/hiphop_funky_jam` | https://opengameart.org/content/funky-hip-hop-lofi-jam | CC0 |
| `music/hiphop_sims_type_beat` | https://opengameart.org/content/sims-type-beat | CC0 |
| `music/hiphop_lofi_loop` | https://opengameart.org/content/lofi-hip-hop-loop | CC0 |
| `music/dance_funky_house` | https://opengameart.org/content/funky-house | CC0 |
| `music/dance_cant_resist_the_groove` | https://opengameart.org/content/dance-music-pack | CC0 |
| `music/dance_silent_dance_floor` | https://opengameart.org/content/dance-music-pack | CC0 |
| `music/funk_make_money` | https://opengameart.org/content/funk-collection | CC0 |
| `music/funk_make_funk` | https://opengameart.org/content/funk-collection | CC0 |
| `music/funk_sleep` | https://opengameart.org/content/funk-collection | CC0 |
| `music/reggae_reggae` | https://opengameart.org/content/reggae | CC0 |
| `music/country_country` | https://opengameart.org/content/country | CC0 |
| `music/mission_heavy_heist` | https://opengameart.org/content/heavy-heist | CC0 |
| `music/mission_tense_drive` | https://opengameart.org/content/tense-drive | CC0 |
| `music/mission_tension` | https://opengameart.org/content/tension-0 | CC0 |
| `music/chase_in_the_night` | https://opengameart.org/content/chase-in-the-night | CC0 |
| `music/chase_chase` | https://opengameart.org/content/chase | CC0 |
| `music/mexican_corrido_del_repartidor` | made for this game with the FluidR3 GM instruments (MIT) | own |
| `music/mexican_corrido_de_la_chancla` | made for this game with the FluidR3 GM instruments (MIT) | own |
| `music/mexican_la_cucaracha` | made for this game with the FluidR3 GM instruments (MIT), traditional tune | own |
| `music/reggaeton_calor_de_taco` | made for this game with the FluidR3 GM instruments (MIT) | own |
| `music/title_theme` | made for this game with the FluidR3 GM instruments (MIT) | own |
