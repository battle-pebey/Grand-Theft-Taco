'use strict';
/* =====================================================================
   SURFACES: close-up grain for roads, concrete, soil and facades, rain wetness, and windows with rooms behind them.
   Each detail texture holds four maps in one: RG bumps (normal x, y), B shade, A roughness.
   ===================================================================== */
function dataTex(d, S) {
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = GFX.aniso;
  t.needsUpdate = true;
  return t;
}
/* tiling noise: smooth(f) with f bumps across the tile, and stones(f) giving [distance to the edge, id] */
function tiler(S) {
  const smooth = (f, s) => {
      const g = new Float32Array(f * f);
      for (let i = 0; i < g.length; i++) g[i] = h2(i % f, (i / f) | 0, s);
      return (x, y) => {
        const a = (x * f) / S,
          b = (y * f) / S,
          i = a | 0,
          j = b | 0;
        let u = a - i,
          v = b - j;
        u = u * u * (3 - 2 * u);
        v = v * v * (3 - 2 * v);
        const i1 = (i + 1) % f,
          j1 = (j + 1) % f;
        return lerp(lerp(g[j * f + i], g[j * f + i1], u), lerp(g[j1 * f + i], g[j1 * f + i1], u), v);
      };
    },
    stones = (f, s) => {
      const p = new Float32Array(f * f * 3);
      for (let i = 0; i < f * f; i++) {
        p[i * 3] = h2(i % f, (i / f) | 0, s);
        p[i * 3 + 1] = h2(i % f, (i / f) | 0, s + 1);
        p[i * 3 + 2] = h2(i % f, (i / f) | 0, s + 2);
      }
      const o = [0, 0];
      return (x, y) => {
        const a = (x * f) / S,
          b = (y * f) / S,
          i = a | 0,
          j = b | 0;
        let m = 9,
          n = 9,
          id = 0;
        for (let q = -1; q < 2; q++)
          for (let w = -1; w < 2; w++) {
            const k = (((j + q + f) % f) * f + ((i + w + f) % f)) * 3,
              X = i + w + p[k] - a,
              Y = j + q + p[k + 1] - b,
              D = X * X + Y * Y;
            if (D < m) {
              n = m;
              m = D;
              id = p[k + 2];
            } else if (D < n) n = D;
          }
        o[0] = Math.sqrt(n) - Math.sqrt(m);
        o[1] = id;
        return o;
      };
    };
  return { smooth, stones };
}
/* f(x, y) returns [height, shade, roughness], all 0..1 */
function surfTex(S, bump, f) {
  const n = S * S,
    hgt = new Float32Array(n),
    d = new Uint8Array(n * 4);
  for (let y = 0, i = 0; y < S; y++)
    for (let x = 0; x < S; x++, i++) {
      const q = f(x, y);
      hgt[i] = q[0];
      d[i * 4 + 2] = clamp(q[1], 0, 1) * 255;
      d[i * 4 + 3] = clamp(q[2], 0, 1) * 255;
    }
  for (let y = 0, i = 0; y < S; y++)
    for (let x = 0; x < S; x++, i++) {
      const l = hgt[y * S + ((x + S - 1) % S)],
        r = hgt[y * S + ((x + 1) % S)],
        u = hgt[((y + S - 1) % S) * S + x],
        b = hgt[((y + 1) % S) * S + x];
      d[i * 4] = clamp(0.5 + (l - r) * bump, 0, 1) * 255;
      d[i * 4 + 1] = clamp(0.5 + (u - b) * bump, 0, 1) * 255;
    }
  return dataTex(d, S);
}
/* photographs (models/textures, see models/ASSETS.md) packed the same way; rejects if the files cannot be read */
async function photoTex(name, bump, contrast) {
  const S = 1024,
    get = async (k) => {
      const r = await fetch(`models/textures/${name}_${k}.webp`);
      if (!r.ok) throw Error(name);
      const c = mk(S, S),
        g = c.getContext('2d');
      g.drawImage(await createImageBitmap(await r.blob()), 0, 0, S, S);
      return g.getImageData(0, 0, S, S).data;
    },
    [c, n, a] = await Promise.all(['color', 'normal', 'arm'].map(get)),
    d = new Uint8Array(S * S * 4);
  let mean = 0;
  for (let i = 0; i < d.length; i += 4) mean += d[i + 2] = c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;
  mean /= S * S;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = clamp(128 + (n[i] - 128) * bump, 0, 255);
    d[i + 1] = clamp(128 - (n[i + 1] - 128) * bump, 0, 255); // green points up in the photos
    d[i + 2] = clamp(128 + (d[i + 2] - mean) * contrast, 0, 255);
    d[i + 3] = a[i + 1];
  }
  return dataTex(d, S);
}
async function buildSurfaces() {
  try {
    [W3.tAsph, W3.tConc, W3.tSoil] = await Promise.all([
      photoTex('asphalt_02', 2.4, 1.5),
      photoTex('concrete_floor', 3, 2.2),
      photoTex('coast_sand_01', 2, 1.8),
    ]);
  } catch (e) {
    drawnSurfaces();
  }
}
/* the same three surfaces drawn by code, for when the photographs are missing */
function drawnSurfaces() {
  const S = 512,
    T = tiler(S);
  {
    // asphalt: small stones set in tar, worn smoother and paler in patches, with a few hairline cracks
    const a = T.stones(120, 31),
      b = T.stones(56, 41),
      w = T.smooth(6, 51),
      g = T.smooth(256, 52),
      w2 = T.smooth(18, 53),
      cr = T.stones(5, 61);
    W3.tAsph = surfTex(S, 1.1, (x, y) => {
      const p = a(x, y),
        pe = p[0],
        pi = p[1],
        q = b(x, y),
        qe = q[0],
        qi = q[1],
        wear = w(x, y) * 0.6 + w2(x, y) * 0.4,
        wob = (w2(x, y) - 0.5) * 26,
        c = smooth(0.035, 0.0, cr((x + wob + S) % S, (y + wob + S) % S)[0]) * smooth(0.5, 0.66, wear);
      const big = smooth(0.1, 0.4, qe) * (qi > 0.45 ? 1 : 0),
        sml = smooth(0.06, 0.32, pe),
        hh = big * 0.5 + sml * 0.35 + g(x, y) * 0.15 - c * 0.9;
      return [
        hh,
        0.36 + big * (qi - 0.45) * 0.55 + sml * (pi - 0.35) * 0.34 + (wear - 0.5) * 0.24 + (g(x, y) - 0.5) * 0.12 - c * 0.3,
        0.86 - wear * 0.22 - big * 0.12,
      ];
    });
  }
  {
    // concrete and plaster: cloudy, fine sand, pin holes
    const w = T.smooth(5, 71),
      m = T.smooth(22, 72),
      f = T.smooth(128, 73),
      g = T.smooth(256, 74),
      h = T.stones(46, 75);
    W3.tConc = surfTex(S, 1.0, (x, y) => {
      const q = h(x, y),
        hole = q[1] > 0.86 ? smooth(0.42, 0.62, q[0]) : 0,
        fine = f(x, y) * 0.5 + g(x, y) * 0.5;
      return [
        fine * 0.5 + m(x, y) * 0.35 - hole * 0.8,
        0.5 + (w(x, y) - 0.5) * 0.34 + (m(x, y) - 0.5) * 0.24 + (fine - 0.5) * 0.3 - hole * 0.3,
        0.8 + (m(x, y) - 0.5) * 0.25,
      ];
    });
  }
  {
    // bare ground: grit, pebbles and clods
    const w = T.smooth(7, 81),
      m = T.smooth(30, 82),
      g = T.smooth(256, 83),
      p = T.stones(34, 84),
      q = T.stones(90, 87);
    W3.tSoil = surfTex(S, 1.6, (x, y) => {
      const a = p(x, y),
        peb = a[1] > 0.72 ? smooth(0.12, 0.5, a[0]) : 0,
        id = a[1],
        c = q(x, y),
        grit = c[1] > 0.5 ? smooth(0.1, 0.4, c[0]) : 0;
      return [
        peb * 0.8 + grit * 0.25 + m(x, y) * 0.35 + g(x, y) * 0.2,
        0.46 + (w(x, y) - 0.5) * 0.3 + (m(x, y) - 0.5) * 0.28 + peb * (id - 0.78) * 1.4 + (g(x, y) - 0.5) * 0.3,
        0.93 - peb * 0.15,
      ];
    });
  }
}
/* pavement: eight by eight slabs with joints, stains, old gum and the odd cracked slab. Returns the colour map;
   the joints go into W3.tSlab as bumps and shade */
function slabMaps() {
  const S = 1024,
    N8 = 8,
    Q8 = S / N8,
    c = mk(S, S),
    g = c.getContext('2d'),
    hc = mk(S, S),
    h = hc.getContext('2d'),
    r = mulberry(3);
  h.fillStyle = '#fff';
  h.fillRect(0, 0, S, S);
  for (let y = 0; y < N8; y++)
    for (let x = 0; x < N8; x++) {
      g.fillStyle = shade('#b9b3a8', (r() - 0.55) * 0.2);
      g.fillRect(x * Q8, y * Q8, Q8, Q8);
      const v = (225 + r() * 30) | 0;
      h.fillStyle = `rgb(${v},${v},${v})`;
      h.fillRect(x * Q8, y * Q8, Q8, Q8);
      h.fillStyle = '#4a4a4a';
      h.fillRect(x * Q8, y * Q8, Q8, 2.4);
      h.fillRect(x * Q8, y * Q8, 2.4, Q8);
      if (r() < 0.14) {
        let a = x * Q8 + r() * Q8,
          b = y * Q8;
        h.strokeStyle = 'rgba(60,60,60,.9)';
        h.lineWidth = 1.6;
        h.beginPath();
        h.moveTo(a, b);
        for (let k = 0; k < 7; k++) h.lineTo((a += (r() - 0.5) * 34), (b += Q8 / 7));
        h.stroke();
      }
    }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(40,36,32,${0.12 + r() * 0.28})`;
    ell(g, r() * S, r() * S, 1 + r() * 3.2, 1 + r() * 2.4, r() * 3);
    g.fill();
  }
  blotch(g, 0, 0, S, S, 16, 'rgba(50,42,34,.16)', r);
  blotch(g, 0, 0, S, S, 8, 'rgba(235,228,214,.12)', r);
  const src = h.getImageData(0, 0, S, S).data;
  W3.tSlab = surfTex(S, 0.9, (x, y) => {
    const v = src[(y * S + x) * 4] / 255;
    return [v, v, 0.8];
  });
  return ctex(c, { rep: 1 });
}
/* ---------- shader pieces ---------- */
const WPOS_V = `#include <begin_vertex>
{vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
vWP=(modelMatrix*wq).xyz;}`;
function surfPatch(m, key, uniforms, pars, edits, vert = '', vpars = '') {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDet: { value: W3.det }, uWet: W3.uWet, uNight: W3.uNight }, uniforms);
    s.vertexShader =
      'varying vec3 vWP;\n' + vpars + s.vertexShader.replace('#include <begin_vertex>', WPOS_V + vert);
    s.fragmentShader =
      'varying vec3 vWP;uniform sampler2D uDet;uniform float uWet,uNight;\n' +
      pars +
      `\nvec3 toView(vec3 w){return (viewMatrix*vec4(w,0.)).xyz;}
      vec3 rinse(vec3 c,float s,float v){return mix(vec3(dot(c,vec3(.25,.6,.15))),c,s)*v;}\n` +
      s.fragmentShader;
    for (const [at, code] of edits) s.fragmentShader = s.fragmentShader.replace(`#include <${at}>`, code);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
/* roads, soil and sand share one painted map; what each spot is made of is read back from its colour */
function groundSurface(map) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, envMapIntensity: 0.9 });
  return surfPatch(
    m,
    'ground',
    { tA: { value: W3.tAsph }, tS: { value: W3.tSoil } },
    'uniform sampler2D tA,tS;float gAsph,gPud,gR;vec2 gN;',
    [
      [
        'map_fragment',
        `#include <map_fragment>
        {vec3 c=diffuseColor.rgb;
        // cliffs: no soil or snow holds on a steep slope, so bare layered rock shows
        float up=dot(viewMatrix[1].xyz,normalize(vNormal)),cliff=smoothstep(.88,.72,up+(texture2D(uDet,vWP.xz/190.).r-.5)*.18)*step(8.,vWP.y);
        vec2 cq=vec2(vWP.x+vWP.z,vWP.y);
        vec3 rk=mix(vec3(.17,.135,.10),vec3(.30,.245,.19),texture2D(uDet,vec2(cq.x/900.,(cq.y+texture2D(uDet,vWP.xz/600.).r*90.)/150.)).b)*(.22+.5*texture2D(uDet,cq/vec2(60.,130.)).r);
        float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/max(mx,.001),snow=smoothstep(.40,.52,mn)*smoothstep(1800.,1500.,vWP.z),paint=smoothstep(.20,.34,mn)*(1.-snow);
        gAsph=smoothstep(.34,.18,sat)*smoothstep(.20,.13,mx);
        vec2 p=vWP.xz;
        vec3 big=texture2D(uDet,p/420.).rgb,mid=texture2D(uDet,p/97.).rgb;
        vec4 a=mix(texture2D(tA,p/46.),texture2D(tA,vec2(p.y,-p.x)/127.),.4),s=mix(texture2D(tS,p/46.),texture2D(tS,vec2(p.y,-p.x)/131.),.45);
        float hard=(1.-snow)*max(gAsph,paint*smoothstep(.34,.2,sat));
        float sand=smoothstep(.26,.45,c.g);
        gN=mix((s.rg-.5)*mix(1.4,.42,sand),(a.rg-.5)*.85,hard);
        gR=mix(s.a,a.a+(big.b-.5)*.12,hard);
        vec3 road=c*(.62+.95*a.b)*(.78+.42*big.b)*(.88+.24*mid.r);
        vec3 land=c*mix(.42+1.16*s.b,.76+.48*s.b,sand)*(.72+.52*big.r)*(.84+.32*mid.b);
        // lane paint is chipped where the stones stand proud
        road=mix(road,c*(.70+.5*a.b)*.86,paint);
        road=mix(road,vec3(.055),paint*smoothstep(.53,.66,a.b*.6+mid.r*.42)*.6);
        c=mix(mix(land,c*(.9+.2*s.b),snow),road,hard);c=mix(c,rk,cliff);hard*=1.-cliff;
        gPud=uWet*hard*smoothstep(.47,.60,texture2D(uDet,p/260.+.37).r*.6+big.b*.4);
        c*=mix(1.,mix(.62,.42,gPud),uWet*mix(.6,1.,hard));
        diffuseColor.rgb=c;}`,
      ],
      [
        'roughnessmap_fragment',
        'float roughnessFactor=mix(gR,mix(mix(gR,.62,.5),.30,max(gAsph,.2)),uWet);roughnessFactor=mix(roughnessFactor,.045,gPud);',
      ],
      [
        'normal_fragment_maps',
        '{vec2 gn=gN*(1.-uWet*.35*gAsph)*(1.-gPud*.97);normal=normalize(normal+toView(vec3(gn.x,0.,gn.y)));}',
      ],
    ],
  );
}
function pavementSurface(map) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, envMapIntensity: 0.9 });
  return surfPatch(
    m,
    'pavement',
    { tC: { value: W3.tConc }, tJ: { value: W3.tSlab } },
    'uniform sampler2D tC,tJ;float gPud;',
    [
      [
        'map_fragment',
        `#include <map_fragment>
        vec4 pc=mix(texture2D(tC,vWP.xz/38.),texture2D(tC,vWP.zx/113.),.4),pj=texture2D(tJ,vUv);
        vec3 pb=texture2D(uDet,vWP.xz/380.).rgb;
        diffuseColor.rgb*=(.56+.88*pc.b)*(.74+.5*pb.r)*pj.b*1.06;
        gPud=uWet*smoothstep(.55,.66,pb.b*.6+texture2D(uDet,vWP.xz/170.).r*.4);
        diffuseColor.rgb*=mix(1.,.55,uWet);`,
      ],
      ['roughnessmap_fragment', 'float roughnessFactor=mix(mix(pc.a,.9,.3),.34,uWet);roughnessFactor=mix(roughnessFactor,.06,gPud);'],
      [
        'normal_fragment_maps',
        '{vec2 gn=((pc.rg-.5)*.7+(pj.rg-.5)*1.6)*(1.-gPud*.9);normal=normalize(normal+toView(vec3(gn.x,0.,gn.y)));}',
      ],
    ],
  );
}
/* painted props, kerbs, rails, ledges: grain and grime on top of the plain vertex colour */
function propSurface(m, key, o = {}) {
  return surfPatch(
    m,
    'prop' + key,
    { tC: { value: W3.tConc } },
    'uniform sampler2D tC;vec4 pc;vec3 pT,pB;',
    [
      [
        'color_fragment',
        `#include <color_fragment>
        {vec3 fn=normalize(cross(dFdx(vWP),dFdy(vWP))),an=abs(fn);
        vec2 q=an.y>.6?vWP.xz:an.x>an.z?vWP.zy:vWP.xy;
        pT=an.y>.6?vec3(1.,0.,0.):an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.);pB=an.y>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);
        pc=texture2D(tC,q/34.);
        vec3 v=rinse(diffuseColor.rgb,${o.sat || '.84'},1.);
        float hot=step(1.2,max(v.r,max(v.g,v.b)));
        diffuseColor.rgb=mix(v*(.66+.68*pc.b)*(.80+.4*texture2D(uDet,q/vec2(70.,260.)).b),diffuseColor.rgb,hot);
        diffuseColor.rgb*=1.-uWet*.28*step(.5,fn.y);}`,
      ],
      ['roughnessmap_fragment', `float roughnessFactor=mix(roughness*(.72+.45*pc.a),.35,uWet*.6);`],
      ['normal_fragment_maps', `normal=normalize(normal+toView(pT*(pc.r-.5)+pB*(pc.g-.5))*${o.bump || '.55'});`],
    ],
  );
}
/* distant mountains: gullies and rock layers that the mesh is too coarse to hold */
function rockSurface(m) {
  return surfPatch(m, 'rock', {}, 'vec3 rN;', [
    [
      'color_fragment',
      `#include <color_fragment>
      {vec2 p=vec2(vWP.x+vWP.z*.35,vWP.y);
      vec3 a=texture2D(uDet,p/vec2(1700.,5200.)).rgb,b=texture2D(uDet,p/vec2(420.,1300.)+.3).rgb,c=texture2D(uDet,vec2(p.x/3800.,(p.y+a.r*260.)/520.)).rgb;
      diffuseColor.rgb*=(.45+.75*a.r)*(.55+.9*b.r)*(.72+.5*c.b);rN=vec3((a.b-.5)*1.1+(b.b-.5)*.9,(b.r-.5)*.7,0.);}`,
    ],
    ['normal_fragment_maps', 'normal=normalize(normal+toView(rN));'],
  ]);
}
/* facades: weathered paint, plaster grain, and glass that mirrors the street with a furnished room behind it */
function facadeSurface(m) {
  const gl2 = R3.capabilities.isWebGL2;
  return surfPatch(
    m,
    'facade',
    { tC: { value: W3.tConc } },
    `uniform sampler2D tC;${gl2 ? 'flat in float vQ;' : 'const float vQ=0.;'}varying vec3 vWN;
    float gGlass;vec3 gRoom,gT,gN3;vec4 pc;
    float h1(float n){return fract(sin(n*78.233)*43758.5453);}
    /* the ray through the window hits a wall, the floor or the ceiling of a box room one bay wide */
    vec3 room(vec2 f,vec3 r,float id){
      vec3 o=vec3(f,0.),b=vec3(step(0.,r.x),step(0.,r.y),1.15);
      r.x+=r.x>=0.?.0001:-.0001;r.y+=r.y>=0.?.0001:-.0001;
      vec3 t=(b-o)/r;float d=min(t.x,min(t.y,t.z));vec3 h=o+r*d;
      float w=h1(id+.5);
      vec3 wall=mix(vec3(.62,.55,.44),mix(vec3(.52,.58,.60),vec3(.66,.47,.38),step(.66,w)),step(.33,w));
      vec3 c=wall;
      if(t.z<=d){
        float k=floor(h.x*4.),s=.16+.34*h1(id*3.+k);
        c=mix(c*.95,vec3(.16,.11,.08)*(.7+h1(id+k*7.)),step(h.y,s)*step(.25,h1(id*5.+k)));
        c=mix(c,vec3(.35+.4*h1(id+9.),.38,.42-.2*h1(id+8.)),step(abs(h.x-.3-.4*h1(id+2.)),.13)*step(abs(h.y-.64),.1));
      }else if(t.y<=d)c=r.y>0.?vec3(.80)+vec3(1.6)*step(length(h.xz-vec2(.5,.55)),.12):vec3(.26,.18,.12);
      else c*=.78;
      return c*(.55+.6*h.y)*(1.25-.45*min(h.z,1.15));}`,
    [
      [
        'map_fragment',
        `#include <map_fragment>
        vec4 orm=texture2D(roughnessMap,vUv);
        {gN3=normalize(vWN);vec3 N=gN3;bool up=abs(N.y)>.6;
        gT=up?vec3(1.,0.,0.):normalize(vec3(N.z,0.,-N.x));
        vec2 q=up?vWP.xz:vec2(dot(vWP,gT),vWP.y);
        pc=texture2D(tC,q/40.);
        gGlass=up?0.:smoothstep(.20,.15,orm.g)*smoothstep(.20,.29,orm.b);
        vec2 cu=vUv*8.,f=cu-floor(cu);
        vec3 R=normalize(vWP-cameraPosition);
        gRoom=room(f,vec3(dot(R,gT),R.y,max(.05,-dot(R,N))),vQ);
        // run-off streaks and slow patches of sun-bleached or dirty paint
        float st=texture2D(uDet,vec2(q.x/46.,q.y/620.)).b,bg=texture2D(uDet,q/510.+.2).r;
        vec3 paint=rinse(vColor.rgb,.74,.84)*(.78+.42*bg)*(1.-.34*smoothstep(.52,.80,st));
        diffuseColor.rgb*=mix(vec3(1.),paint,orm.r);
        diffuseColor.rgb*=mix(.70+.60*pc.b,1.,gGlass);
        vec3 tint=mix(vec3(.20,.24,.26),vec3(.30,.33,.33),h1(vQ+3.));
        // curtains, goods on shelves and frames painted on the glass stay visible through it
        gRoom=mix(gRoom,diffuseColor.rgb*2.2,orm.b<.33?.75:.16);
        diffuseColor.rgb=mix(diffuseColor.rgb,tint,gGlass);}`,
      ],
      ['color_fragment', ''],
      [
        'roughnessmap_fragment',
        `#include <roughnessmap_fragment>
        roughnessFactor=mix(clamp(roughnessFactor*(.82+.25*pc.a),.3,1.),.055,gGlass);`,
      ],
      ['metalnessmap_fragment', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,gGlass);'],
      [
        'normal_fragment_maps',
        `vec3 flatN=normal;
        #include <normal_fragment_maps>
        {vec3 bt=abs(gN3.y)>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);
        normal=normalize(normal+toView(gT*(pc.r-.5)+bt*(pc.g-.5))*.6*(1.-gGlass));
        // no two panes hang quite straight, so each one mirrors a slightly different piece of the street
        vec2 w=(vec2(h1(vQ),h1(vQ+1.))-.5)*.022+vec2(sin(dot(vWP,gT)*.21+vQ),sin(vWP.y*.17+vQ*2.))*.004;
        normal=normalize(mix(normal,flatN+toView(gT*w.x+bt*w.y),gGlass));}`,
      ],
      [
        'emissivemap_fragment',
        `#include <emissivemap_fragment>
        {float warm=h1(vQ+.7),on=step(.22,h1(vQ+6.));
        vec3 bulb=mix(vec3(1.,.66,.34),vec3(.80,.90,1.),step(.84,warm));
        float lamp=dot(totalEmissiveRadiance,vec3(.34));
        vec3 lit=gRoom*bulb*lamp*(.35+1.1*h1(vQ+4.)*h1(vQ+4.))*on*.8;
        totalEmissiveRadiance=mix(totalEmissiveRadiance,lit+gRoom*.05*(1.-uNight),gGlass);}`,
      ],
    ],
    `\nvWN=normal;${gl2 ? 'vQ=float(gl_VertexID/4);' : ''}`,
    `varying vec3 vWN;${gl2 ? 'flat out float vQ;' : ''}\n`,
  );
}
