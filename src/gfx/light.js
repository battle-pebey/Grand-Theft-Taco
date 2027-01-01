'use strict';
/* =====================================================================
   LIGHT: changes to the Three.js r128 shader chunks that every lit material shares.
   - haze: exponential fog that thins with height and glows towards the sun
   - the sun has two shadow maps: a sharp one around the player and a wide one for the rest of the city
   - tone mapping can be left to the post-processing pass
   Must run before the first material is compiled.
   ===================================================================== */
/* Haze between the camera and a point. v is the vector from the camera to the point in world space.
   Shared by the built-in materials, the sea and the sky, so they always meet without a seam. */
const HAZE_GLSL = `
float hazeAmount(vec3 v,float camY,float dens){
  const float k=1./1500.;
  float y=v.y*k,t=abs(y)>.001?(1.-exp(-y))/y:1.;
  return 1.-exp(-dens*length(v)*exp(-max(camY,0.)*k)*t);
}
vec3 hazeColor(vec3 fogCol,vec3 sunCol,float toSun){
  float s=max(toSun,0.);
  return fogCol+sunCol*(pow(s,5.)*.055+pow(s,32.)*.11);
}`;
function patchChunks() {
  const C = THREE.ShaderChunk;
  if (!C || C.patched) return;
  Object.defineProperty(C, 'patched', { value: 1, enumerable: false });
  C.fog_pars_fragment += '\n#ifdef USE_FOG\n' + HAZE_GLSL + '\n#endif\n';
  // r128 blends fog after tone mapping and sRGB conversion. Our fog colours are linear, so blend it first.
  const fog = `
#ifdef USE_FOG
{
  #if defined( STANDARD ) && defined( FOG_EXP2 )
    vec3 hv=-vViewPosition;
    vec3 hw=vec3(dot(viewMatrix[0].xyz,hv),dot(viewMatrix[1].xyz,hv),dot(viewMatrix[2].xyz,hv));
    vec3 hc=fogColor;
    #if NUM_DIR_LIGHTS > 0
      hc=hazeColor(fogColor,directionalLights[0].color,dot(normalize(hv),directionalLights[0].direction));
    #endif
    gl_FragColor.rgb=mix(gl_FragColor.rgb,hc,hazeAmount(hw,cameraPosition.y,fogDensity));
  #elif defined( FOG_EXP2 )
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDepth));
  #else
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,fogDepth));
  #endif
}
#endif`;
  C.fog_fragment = '';
  // a negative exposure means "stay linear, the post-processing pass does the tone mapping"
  C.tonemapping_fragment =
    fog +
    `
#if defined( TONE_MAPPING )
  if(toneMappingExposure>0.)gl_FragColor.rgb=toneMapping(gl_FragColor.rgb);
#endif
`;
  // light bounced off the surroundings comes from where the player is, so use it gently for far away things
  C.lights_fragment_maps = C.lights_fragment_maps.replace(
    'iblIrradiance += getLightProbeIndirectIrradiance( /*lightProbe,*/ geometry, maxMipLevel );',
    'iblIrradiance += .6 * getLightProbeIndirectIrradiance( /*lightProbe,*/ geometry, maxMipLevel );',
  );
  const from =
      'directLight.color *= all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ]',
    a = C.lights_fragment_begin.indexOf(from),
    b = C.lights_fragment_begin.indexOf('#pragma unroll_loop_end', a);
  if (a < 0 || b < 0) {
    console.warn('Shadow chunk not found, far shadows are off');
    W3.oneShadow = true;
    return;
  }
  // with exactly two sun shadows, light 0 uses both maps and light 1 is only the carrier of the second one
  const part = C.lights_fragment_begin.slice(a, b);
  const rep = part
    .replace('#endif', '#endif\n    #endif')
    .replace(
      from,
      `#if NUM_DIR_LIGHT_SHADOWS == 2
    #if UNROLLED_LOOP_INDEX == 0
    if(receiveShadow){
      vec2 ce=abs(vDirectionalShadowCoord[0].xy-.5)*2.;
      float ck=smoothstep(.80,.97,max(ce.x,ce.y)),cs=0.;
      if(ck<1.)cs+=(1.-ck)*getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,1.,vDirectionalShadowCoord[0]);
      if(ck>0.)cs+=ck*getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,1.,vDirectionalShadowCoord[1]);
      directLight.color*=cs;
    }
    #endif
    #else
    ${from}`,
    )
    .replace(
      'RE_Direct( directLight, geometry, material, reflectedLight );',
      `#if !( NUM_DIR_LIGHT_SHADOWS == 2 && UNROLLED_LOOP_INDEX == 1 )
    RE_Direct( directLight, geometry, material, reflectedLight );
    #endif`,
    );
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, a) + rep + C.lights_fragment_begin.slice(b);
}
/* ---------- the sun and its two shadow maps ---------- */
function makeSun() {
  const s = (W3.sun = new THREE.DirectionalLight(0xffffff, 3)),
    f = (W3.sunFar = new THREE.DirectionalLight(0x000000, 0));
  for (const l of [s, f]) {
    l.castShadow = true;
    SC.add(l);
    SC.add(l.target);
  }
  s.shadow.camera.near = 100;
  s.shadow.camera.far = 3600;
  s.shadow.bias = -0.0006;
  s.shadow.normalBias = 0.9;
  f.shadow.camera.near = 100;
  f.shadow.camera.far = 11000;
  f.shadow.bias = -0.0009;
  f.shadow.normalBias = 5;
  // the wide map only holds things that stand still, so it is redrawn now and then instead of every frame
  f.shadow.autoUpdate = false;
  f.shadow.needsUpdate = true;
}
const FARSH = { x: 1e9, z: 1e9, sx: 0, sy: 0, sz: 0, n: 0 };
function sunShadows(sx, sy, sz, ext) {
  const q = Q(),
    place = (l, e, size, fx, fh, fz, d, step) => {
      const c = l.shadow.camera;
      if (c.right !== e) {
        c.left = c.bottom = -e;
        c.right = c.top = e;
        c.updateProjectionMatrix();
      }
      const t = ((e * 2) / size) * step,
        x = Math.round(fx / t) * t,
        z = Math.round(fz / t) * t;
      l.target.position.set(x, fh, z);
      l.position.set(x + sx * d, fh + sy * d, z + sz * d);
    },
    dx = Math.cos(CAM.yaw),
    dz = Math.sin(CAM.yaw);
  place(W3.sun, ext, q.sm, CAM.x + dx * 180, CAM.h || 0, CAM.y + dz * 180, 1700, 4);
  const fx = CAM.x + dx * 1300,
    fz = CAM.y + dz * 1300,
    o = FARSH;
  o.n++;
  const turned = Math.abs(o.sx - sx) + Math.abs(o.sy - sy) + Math.abs(o.sz - sz) > 0.012;
  if (dist(fx, fz, o.x, o.z) > 420 || (turned && o.n > 20) || o.n > 400) {
    Object.assign(o, { x: fx, z: fz, sx, sy, sz, n: 0 });
    place(W3.sunFar, 3200, q.smf || 2048, fx, 0, fz, 5200, 2);
    W3.sunFar.shadow.needsUpdate = true;
  }
}
