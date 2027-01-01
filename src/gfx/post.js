'use strict';
/* =====================================================================
   POST: everything that happens to the picture after the 3D scene is drawn.
   scene (linear HDR) -> contact shadows + sun rays -> bloom -> film curve and colour grade -> edge smoothing
   Uses the Three.js EffectComposer, UnrealBloomPass, SMAAPass and FXAAShader (vendor/postprocessing.js).
   Anything the graphics card cannot do, or a picture that comes out black, falls back to drawing straight to the screen.
   ===================================================================== */
Object.assign(QUAL.low, { post: 0, px: 1.3e6, smf: 1024 });
Object.assign(QUAL.medium, { post: 1, ao: 0, rays: 0, aa: 'fxaa', px: 2.1e6, smf: 1024 });
Object.assign(QUAL.high, { post: 1, ao: 10, rays: 1, aa: 'smaa', px: 3.0e6, pr: 1, smf: 2048 });
Object.assign(QUAL.ultra, { post: 1, ao: 16, rays: 1, aa: 'smaa', px: 5.0e6, pr: 1.25, smf: 3072 });
const FSQ = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const POST = {
  ok: null, // null: not tried yet, false: this computer cannot do it
  black: 0,
  checks: 0,
  key: '',
  on() {
    return !!(Q().post && this.ok !== false);
  },
  test() {
    const gl = R3.getContext();
    if (!R3.capabilities.isWebGL2 || !window.THREE.EffectComposer) return false;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
    // no graphics card at all: every effect would be worked out by the processor, so only do it if the player insists
    const i = gl.getExtension('WEBGL_debug_renderer_info'),
      n = i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : '';
    return !(SET.auto && /swiftshader|llvmpipe|basic render/i.test(n));
  },
  hdr(w, h, o = {}) {
    const t = new THREE.WebGLRenderTarget(
      w,
      h,
      Object.assign(
        {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          stencilBuffer: false,
          depthBuffer: false,
        },
        o,
      ),
    );
    t.texture.generateMipmaps = false;
    return t;
  },
  mat(frag, uniforms, defines) {
    return new THREE.ShaderMaterial({
      vertexShader: FSQ,
      fragmentShader: frag,
      uniforms,
      defines: defines || {},
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  },
  init() {
    const T = THREE,
      q = Q(),
      sz = R3.getDrawingBufferSize(new T.Vector2()),
      w = sz.x,
      h = sz.y;
    this.free();
    const depth = new T.DepthTexture(w, h);
    depth.type = T.UnsignedIntType;
    this.scene = this.hdr(w, h, { depthBuffer: true, depthTexture: depth });
    const C = (this.comp = new T.EffectComposer(R3, this.hdr(w, h)));
    C.setPixelRatio(1);
    C.setSize(w, h);
    this.quad = new T.FullScreenQuad(null);
    this.size = [w, h];
    const hw = Math.ceil(w / 2),
      hh = Math.ceil(h / 2);
    this.small = [0, 1].map(() => new T.WebGLRenderTarget(hw, hh, { depthBuffer: false, minFilter: T.LinearFilter }));
    const cam = { uP: { value: new T.Vector4() }, uNF: { value: new T.Vector2() } },
      px = { value: new T.Vector2(1 / w, 1 / h) };
    /* contact shadows: how much of the space just above each point is blocked by something close */
    this.aoM = this.mat(
      `uniform sampler2D tD;uniform vec4 uP;uniform vec2 uNF,uPx;varying vec2 vUv;
      float Z(vec2 u){float d=textureLod(tD,u,0.).x;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
      /* centre of the depth pixel under u: between two pixels the rounding flips from row to row and flat ground gets dark bands */
      vec2 C(vec2 u){vec2 n=vec2(textureSize(tD,0));return (floor(u*n+.01)+.5)/n;}
      vec3 Pp(vec2 u,float z){return vec3((u*2.-1.)*uP.xy*z,-z);}
      void main(){
        vec2 c0=C(vUv);float z=Z(c0);
        if(z>3600.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
        vec3 p=Pp(c0,z);
        vec2 dx=vec2(uPx.x,0.),dy=vec2(0.,uPx.y);
        vec3 l=p-Pp(c0-dx,Z(c0-dx)),r=Pp(c0+dx,Z(c0+dx))-p,d=p-Pp(c0-dy,Z(c0-dy)),t=Pp(c0+dy,Z(c0+dy))-p;
        vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
        float rot=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,small=0.,big=0.;
        for(int i=0;i<AO_N;i++){
          float k=(float(i)+.6)/float(AO_N),a=rot+float(i)*2.3999632;
          bool far=i*2>=AO_N;
          float R=far?46.:11.,u=far?(k-.5)*2.:k*2.;
          float s=clamp(R*u*uP.z/z,1.5,far?150.:60.);
          vec2 q=C(c0+vec2(cos(a),sin(a))*s*uPx);
          vec3 v=Pp(q,Z(q))-p;
          float l2=dot(v,v),o=max(dot(n,v)/sqrt(l2+.01)-.07,0.)*max(0.,1.-l2/(R*R))*step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
          if(far)big+=o;else small+=o;
        }
        float ao=1.-clamp((small*1.25+big*1.05)*2./float(AO_N),0.,.86);
        ao=mix(ao,1.,smoothstep(2200.,3600.,z));
        float e=clamp(z/3600.,0.,1.);
        gl_FragColor=vec4(ao,floor(e*255.)/255.,fract(e*255.),1.);
      }`,
      { tD: { value: depth }, uP: cam.uP, uNF: cam.uNF, uPx: px },
      { AO_N: Math.max(2, q.ao || 2) },
    );
    this.blurM = this.mat(
      `uniform sampler2D tA;uniform vec2 uPx;varying vec2 vUv;
      void main(){vec4 c=textureLod(tA,vUv,0.);float z=c.g+c.b/255.,s=0.,w=0.;
        for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec4 q=textureLod(tA,vUv+(vec2(float(x),float(y))+.5)*uPx,0.);
          float k=max(.001,1.-abs(q.g+q.b/255.-z)/(z*.05+.0004));s+=q.r*k;w+=k;}
        gl_FragColor=vec4(s/w,c.gb,1.);}`,
      { tA: { value: null }, uPx: { value: new T.Vector2(1 / hw, 1 / hh) } },
    );
    /* light shafts: smear the bright sky around the sun outwards; buildings and trees cut it into beams */
    const rw = Math.ceil(w / 4),
      rh = Math.ceil(h / 4);
    this.ray = [0, 1].map(() => this.hdr(rw, rh));
    this.skyM = this.mat(
      `uniform sampler2D tC,tD;uniform vec2 uS;uniform float uAsp;varying vec2 vUv;
      void main(){float d=textureLod(tD,vUv,0.).x;vec2 q=(vUv-uS)*vec2(uAsp,1.);
        float m=d>=.999999?exp(-dot(q,q)*9.):0.;gl_FragColor=vec4(min(textureLod(tC,vUv,0.).rgb,vec3(6.))*m,1.);}`,
      { tC: { value: this.scene.texture }, tD: { value: depth }, uS: { value: new T.Vector2() }, uAsp: { value: w / h } },
    );
    this.rayM = this.mat(
      `uniform sampler2D tR;uniform vec2 uS;uniform float uLen;varying vec2 vUv;
      void main(){vec2 d=(uS-vUv)*uLen/12.,u=vUv;
        u+=d*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 c=vec3(0.);float w=1.,t=0.;
        for(int i=0;i<12;i++){c+=textureLod(tR,clamp(u,0.,1.),0.).rgb*w;t+=w;w*=.93;u+=d;}
        gl_FragColor=vec4(c/t,1.);}`,
      { tR: { value: null }, uS: this.skyM.uniforms.uS, uLen: { value: 0.9 } },
    );
    /* put the two together, and drop any broken pixel before bloom can spread it over the whole screen */
    this.mixM = this.mat(
      `uniform sampler2D tC,tD,tA,tR;uniform vec2 uNF,uHalf;uniform float uRay,uAo;varying vec2 vUv;
      void main(){
        vec3 c=textureLod(tC,vUv,0.).rgb;
        if(!(c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r+c.g+c.b<1e5))c=vec3(0.);
        c=min(c,vec3(40.));
        #ifdef AO
        float d=textureLod(tD,vUv,0.).x,z=uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));
        if(z<3600.){
          float e=z/3600.,s=0.,w=0.;
          for(int i=0;i<4;i++){vec2 o=vec2(i==1||i==3?1.:-1.,i>1?1.:-1.)*.5;vec4 q=textureLod(tA,vUv+o*uHalf,0.);
            float k=max(.0005,1.-abs(q.g+q.b/255.-e)/(e*.04+.0004));s+=q.r*k;w+=k;}
          float ao=s/w,l=dot(c,vec3(.25,.6,.15));
          ao=mix(ao,1.,clamp(l*.22,0.,.55));
          c*=mix(vec3(1.),vec3(ao)+(1.-ao)*ao*vec3(.16,.08,.02),uAo);
        }
        #endif
        c+=textureLod(tR,vUv,0.).rgb*uRay;
        gl_FragColor=vec4(c,1.);}`,
      {
        tC: { value: this.scene.texture },
        tD: { value: depth },
        tA: { value: this.small[1].texture },
        tR: { value: this.ray[1].texture },
        uNF: cam.uNF,
        uHalf: { value: new T.Vector2(1 / hw, 1 / hh) },
        uRay: { value: 0 },
        uAo: { value: 1 },
      },
      q.ao ? { AO: 1 } : {},
    );
    const P = this,
      light = new T.Pass();
    light.render = (r, write) => {
      const run = (m, t) => {
        P.quad.material = m;
        r.setRenderTarget(t);
        P.quad.render(r);
      };
      if (Q().ao) {
        run(P.aoM, P.small[0]);
        P.blurM.uniforms.tA.value = P.small[0].texture;
        run(P.blurM, P.small[1]);
      }
      if (P.rays > 0.001) {
        run(P.skyM, P.ray[0]);
        P.rayM.uniforms.tR.value = P.ray[0].texture;
        P.rayM.uniforms.uLen.value = 0.85;
        run(P.rayM, P.ray[1]);
      }
      P.mixM.uniforms.uRay.value = P.rays;
      run(P.mixM, write);
    };
    C.addPass(light);
    const B = (this.bloom = new T.UnrealBloomPass(new T.Vector2(w, h), 0.3, 0.75, 1));
    for (const t of [B.renderTargetBright, ...B.renderTargetsHorizontal, ...B.renderTargetsVertical]) {
      t.texture.type = T.HalfFloatType;
      t.depthBuffer = false;
    }
    B.highPassUniforms.smoothWidth.value = 1.6;
    C.addPass(B);
    /* film curve (ACES, fitted by Stephen Hill) and the grade: teal shadows, warm highlights, soft vignette, fine grain */
    this.grade = new T.ShaderPass(
      this.mat(
        `uniform sampler2D tDiffuse;uniform float uExp,uT,uNight;uniform vec2 uRes;varying vec2 vUv;
        vec3 aces(vec3 v){
          v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;
          v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);
          return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
        void main(){
          vec2 q=vUv-.5;float r2=dot(q,q);
          vec3 c=texture2D(tDiffuse,vUv).rgb;
          c*=uExp*(1.-r2*.55);
          c=aces(c/.62);
          float l=dot(c,vec3(.2126,.7152,.0722));
          c=mix(vec3(l),c,mix(.93,.86,uNight));
          c=mix(c*vec3(.93,1.,1.05),c*vec3(1.035,1.,.945),smoothstep(.02,.55,l));
          c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
          c=mix(c,c*c*(3.-2.*c),.16);
          float g=fract(sin(dot(floor(vUv*uRes)+fract(uT)*vec2(91.,47.),vec2(12.9898,78.233)))*43758.5453)-.5;
          c+=g*.016*(1.-l*.7);
          gl_FragColor=vec4(c,1.);}`,
        {
          tDiffuse: { value: null },
          uExp: { value: 1 },
          uT: { value: 0 },
          uNight: { value: 0 },
          uRes: { value: new T.Vector2(w, h) },
        },
      ),
    );
    C.addPass(this.grade);
    if (q.aa === 'smaa') C.addPass(new T.SMAAPass(w, h));
    else {
      const f = new T.ShaderPass(T.FXAAShader);
      f.uniforms.resolution.value.set(1 / w, 1 / h);
      C.addPass(f);
    }
    this.cam = cam;
    this.v = new T.Vector3();
    this.key = [w, h, SET.quality].join();
  },
  free() {
    if (!this.comp) return;
    for (const t of [
      this.scene,
      this.comp.renderTarget1,
      this.comp.renderTarget2,
      ...this.small,
      ...this.ray,
      this.bloom,
      ...this.comp.passes.flatMap((p) => [p.edgesRT, p.weightsRT]),
    ])
      if (t) t.dispose();
    this.scene.depthTexture.dispose();
    this.comp = null;
  },
  render() {
    if (this.ok === null) this.ok = this.test();
    if (!this.on()) {
      R3.toneMappingExposure = Math.abs(W3.exp || 1);
      R3.setRenderTarget(null);
      R3.render(SC, CAM3);
      return;
    }
    const sz = R3.getDrawingBufferSize((this.sz = this.sz || new THREE.Vector2()));
    if (!this.comp || this.key !== [sz.x, sz.y, SET.quality].join()) this.init();
    R3.toneMappingExposure = -1;
    R3.setRenderTarget(this.scene);
    R3.render(SC, CAM3);
    const e = CAM3.projectionMatrix.elements,
      S = W3.su.uSun.value,
      c = this.cam;
    c.uP.value.set(1 / e[0], 1 / e[5], e[5] * sz.y * 0.5, 0);
    c.uNF.value.set(CAM3.near, CAM3.far);
    // sun position on screen; shafts fade out as it leaves the view, at noon and at night
    const v = this.v.copy(S).multiplyScalar(5000).add(CAM3.position).project(CAM3),
      f = -(Math.cos(CAM.yaw) * S.x + Math.sin(CAM.yaw) * S.z);
    this.rays = 0;
    if (Q().rays && v.z < 1 && f < 0.2) {
      const o = Math.max(Math.abs(v.x), Math.abs(v.y));
      this.skyM.uniforms.uS.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5);
      this.rays = 0.34 * (1 - smooth(0.9, 1.7, o)) * (1 - smooth(0.05, 0.4, NIGHT)) * (1 - WX.a) * (1 - S.y * 0.6);
    }
    const g = this.grade.uniforms;
    g.uExp.value = W3.exp || 1;
    g.uT.value = (G.rt * 7.13) % 1;
    g.uNight.value = NIGHT;
    this.bloom.strength = lerp(0.2, 0.34, NIGHT);
    this.bloom.threshold = lerp(1.9, 0.75, NIGHT);
    this.comp.render(0.016);
    R3.setRenderTarget(null);
    if (this.checks < 6 && G.fr % 25 === 24) this.watch(sz);
  },
  /* the picture is never pure black, so if it is, this graphics card cannot run the effects */
  watch(sz) {
    this.checks++;
    const gl = R3.getContext(),
      p = new Uint8Array(4);
    let sum = 0;
    for (let i = 1; i < 8; i++) {
      gl.readPixels((sz.x * i) >> 3, (sz.y * (8 - i)) >> 3, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, p);
      sum += p[0] + p[1] + p[2];
    }
    this.black = sum ? 0 : this.black + 1;
    if (this.black > 1) {
      console.warn('Post-processing gave a black picture and was turned off');
      this.ok = false;
      this.free();
    }
  },
};
