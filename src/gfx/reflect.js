'use strict';
/* =====================================================================
   REFLECT: what shiny things see. A cube camera above the player films the sky, land and buildings, one side per frame,
   and the result is blurred for every roughness and used as the environment of all materials.
   ===================================================================== */
Object.assign(QUAL.low, { refl: 0 });
Object.assign(QUAL.medium, { refl: 1 });
Object.assign(QUAL.high, { refl: 2 });
Object.assign(QUAL.ultra, { refl: 2 });
const RLAYER = 1; // objects on this layer show up in reflections
const inRefl = (o) => (o.layers.enable(RLAYER), o);
const REFL = {
  step: 0,
  wait: 0,
  init() {
    const T = THREE;
    this.cube = new T.WebGLCubeRenderTarget(256, {
      type: T.HalfFloatType,
      format: T.RGBAFormat,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });
    const c = (this.cam = new T.CubeCamera(4, 20000, this.cube));
    c.layers.set(RLAYER);
    c.children.forEach((k) => k.layers.set(RLAYER));
    for (const l of [W3.sun, W3.sunFar, W3.hemi, W3.fl, W3.hl, ...W3.lp]) l.layers.enable(RLAYER);
    const g = (this.gen = new T.PMREMGenerator(R3));
    g.compileCubemapShader();
    // our cube is filmed in world directions; the stock shader expects a mirrored picture file
    g._cubemapShader.fragmentShader = g._cubemapShader.fragmentShader.replace('- vOutputDirection.x', 'vOutputDirection.x');
    g._cubemapShader.needsUpdate = true;
    this.back = g._allocateTargets(this.cube.texture);
    this.ping = g._pingPongRenderTarget;
    this.front = g._allocateTargets(this.cube.texture);
    g._pingPongRenderTarget.dispose();
    g._pingPongRenderTarget = this.ping;
    for (const t of [this.back, this.front]) t.depthBuffer = false;
    this.quad = new T.FullScreenQuad(
      new T.RawShaderMaterial({
        vertexShader:
          'attribute vec3 position;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: 'precision highp float;varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}',
        uniforms: { t: { value: this.back.texture } },
        depthTest: false,
        depthWrite: false,
        blending: T.NoBlending,
      }),
    );
    // blur widths of the Three.js r128 generator, one per roughness level
    this.sig = [0, 1 / 128, 1 / 64, 1 / 32, 1 / 16, 0.125, 0.215, 0.35, 0.446, 0.526, 0.582];
    const P = (1 + Math.sqrt(5)) / 2,
      I = 1 / P;
    this.axes = [
      [1, 1, 1],
      [-1, 1, 1],
      [1, 1, -1],
      [-1, 1, -1],
      [0, P, I],
      [0, P, -I],
      [I, 0, P],
      [-I, 0, P],
      [P, I, 0],
      [-P, I, 0],
    ].map((a) => new T.Vector3(...a));
  },
  face(i) {
    const sh = R3.shadowMap,
      au = sh.autoUpdate,
      nu = sh.needsUpdate,
      disc = W3.su.uDisc,
      ex = R3.toneMappingExposure;
    sh.autoUpdate = sh.needsUpdate = false;
    R3.toneMappingExposure = -1;
    disc.value = 0; // the sun itself is already a light; filming it too would make every highlight sparkle
    W3.sky.position.copy(this.cam.position);
    R3.setRenderTarget(this.cube, i);
    R3.render(SC, this.cam.children[i]);
    W3.sky.position.copy(CAM3.position);
    disc.value = 1;
    sh.autoUpdate = au;
    sh.needsUpdate = nu;
    R3.toneMappingExposure = ex;
  },
  blur(i) {
    const a = R3.autoClear,
      s = this.sig;
    R3.autoClear = false;
    this.gen._blur(this.back, i - 1, i, Math.sqrt(s[i] * s[i] - s[i - 1] * s[i - 1]), this.axes[(i - 1) % 10]);
    R3.autoClear = a;
  },
  place() {
    const x = clamp(P.x, 1, W - 1),
      y = clamp(P.y, 1, H - 1),
      g = Math.max(-4, groundH(x, y)),
      z = P.veh && VM[P.veh.m].fly ? CAM.py : g + 46;
    // the title screen has no player on the street, so film from the camera
    if (G.state === 'title') this.cam.position.set(CAM.px, CAM.py, CAM.pz);
    else this.cam.position.set(P.x, z, P.y);
    this.cam.updateMatrixWorld(true);
  },
  run(k) {
    if (k === 0) this.place();
    if (k < 6) this.face(k);
    else if (k === 6) this.gen._textureToCubeUV(this.cube.texture, this.back);
    else if (k < 17) this.blur(k - 6);
    else {
      // the finished picture is copied onto one fixed texture, so no material has to be set up again
      const t = this.front;
      t.scissorTest = false;
      t.viewport.set(0, 0, t.width, t.height);
      R3.setRenderTarget(t);
      this.quad.render(R3);
    }
    R3.setRenderTarget(null);
  },
  /* one small step per frame; on medium only the sky is worth it, so it rests longer between rounds */
  update() {
    if (!W3.env) return;
    try {
      if (!this.cam) {
        this.init();
        for (let k = 0; k < 18; k++) this.run(k);
        SC.environment = this.front.texture;
        return;
      }
      if (!Q().refl) {
        // low: once, and again when the light has changed a lot
        if (Math.abs(SAVE.time - (this.at || 0)) < 0.03) return;
        this.at = SAVE.time;
        for (let k = 0; k < 18; k++) this.run(k);
        return;
      }
      if (this.wait > 0) {
        this.wait--;
        return;
      }
      this.run(this.step);
      if (++this.step > 17) {
        this.step = 0;
        this.wait = Q().refl === 2 ? 6 : 120;
      }
    } catch (e) {
      console.error('Reflections are off', e);
      W3.env = null;
      SC.environment = null;
    }
  },
  /* after a jump across the map or a new time of day */
  flush() {
    if (!this.cam) return this.update();
    for (let k = 0; k < 18; k++) this.run(k);
    this.step = 0;
  },
};
