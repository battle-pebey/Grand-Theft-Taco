'use strict';
/* ---------- water + sky ---------- */
function buildWater() {
  const c = mk(GW + 1, GH + 1),
    g = c.getContext('2d'),
    im = g.createImageData(GW + 1, GH + 1);
  for (let i = 0; i < F.water.length; i++) {
    const v = clamp((F.water[i] + 1) / 5, 0, 1) * 255;
    im.data[i * 4] = v;
    im.data[i * 4 + 1] = v;
    im.data[i * 4 + 2] = v;
    im.data[i * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = ctex(c, { linear: 1, nomip: 1 });
  const u = (W3.wu = {
    uT: W3.uT,
    uF: { value: t },
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uSunC: { value: new THREE.Color(1, 1, 1) },
    uSky: { value: new THREE.Color(0.5, 0.7, 0.9) },
    uHor: { value: new THREE.Color(0.7, 0.8, 0.9) },
    uDeep: { value: new THREE.Color(0.006, 0.06, 0.085) },
    uSh: { value: new THREE.Color(0.035, 0.25, 0.27) },
    uL: { value: 1 },
    uFog: { value: new THREE.Color(1, 1, 1) },
    uFd: { value: 0.0001 },
    uDet: { value: W3.det },
  });
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uL,uFd;uniform sampler2D uF,uDet;uniform vec3 uSun,uSunC,uSky,uHor,uDeep,uSh,uFog;varying vec3 vP;
   ${HAZE_GLSL}
   vec2 gn(vec2 p){float e=.012;float a=texture2D(uDet,p).r,b=texture2D(uDet,p+vec2(e,0.)).r,c=texture2D(uDet,p+vec2(0.,e)).r;return vec2(a-b,a-c)/e;}
   void main(){
   vec2 uv=vec2(vP.x/${W}.,1.-vP.z/${H}.);
   float inW=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.),f=mix(4.,texture2D(uF,clamp(uv,0.,1.)).r*5.-1.,inW);
   vec3 ray=vP-cameraPosition;float d=length(ray),at=1./(1.+d*.0011);
   vec2 w0=gn(vP.xz/720.+uT*vec2(.006,.009)),w1=gn(vP.xz/210.-uT*vec2(.016,.010)),w2=gn(vP.xz/64.+uT*vec2(.03,-.04));
   vec2 n2=(w0+w1*.75+w2*.5*at)*.07*(.35+.65*at);
   vec3 n=normalize(vec3(n2.x,1.,n2.y)),v=-ray/d;
   float fr=pow(1.-max(dot(n,v),0.),5.)*.96+.03;
   vec3 r=reflect(-v,n);r.y=abs(r.y);
   float rs=max(dot(r,uSun),0.);
   vec3 sky=mix(hazeColor(uFog,uSunC,dot(r,uSun)),mix(mix(uHor,mix(uSky,vec3(dot(uHor,vec3(.33))),.5),smoothstep(0.,.2,r.y)),uSky,smoothstep(.06,.62,r.y)),1.-exp(-r.y*9.));
   // light shining through the thin tops of the waves
   float crest=clamp((w0.x+w1.y)*.35+.25,0.,1.)*pow(max(dot(-v,uSun)*.5+.5,0.),2.);
   vec3 col=mix(uSh,uDeep,smoothstep(.1,2.6,f))*uL+uSh*crest*uSunC*.10;
   col=mix(col,sky,fr);
   col+=uSunC*(pow(rs,900.)*7.+pow(rs,120.)*.55);
   float nz=texture2D(uDet,vP.xz/90.+uT*.01).r,p1=fract(uT*.055+nz*.12),s1=(1.-p1)*1.15-.1;
   float foam=smoothstep(.10,.0,abs(f-s1))*sin(p1*3.14);
   float p2=fract(uT*.055+.5+nz*.12),s2=(1.-p2)*1.15-.1;
   foam+=smoothstep(.10,.0,abs(f-s2))*sin(p2*3.14);foam+=smoothstep(.10,.0,f)*.5;foam*=.8;
   foam*=smoothstep(.3,.62,texture2D(uDet,vP.xz/34.+uT*.02).r+.18);
   col=mix(col,(vec3(.55,.62,.68)*uL+uSunC*.22)*.9,clamp(foam,0.,.92));
   float al=clamp(.5+f*.5,.35,.95);al=max(al,fr);al=max(al,foam);al*=smoothstep(-.06,.05,f);
   col=mix(col,hazeColor(uFog,uSunC,dot(ray/d,uSun)),hazeAmount(ray,cameraPosition.y,uFd));
   gl_FragColor=vec4(col,al);
   #include <tonemapping_fragment>
   #include <encodings_fragment>
   }`,
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(44000, 44000), m);
  w.rotation.x = -PI / 2;
  w.position.set(W / 2, -4, H / 2);
  w.renderOrder = 1;
  w.frustumCulled = false;
  SC.add(inRefl(w));
  W3.water = w;
  // sea bed beyond the map edge
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(44000, 44000),
    new THREE.MeshStandardMaterial({ color: new THREE.Color(0.03, 0.12, 0.14), roughness: 1 }),
  );
  fl.rotation.x = -PI / 2;
  fl.position.set(W / 2, -90, H / 2);
  SC.add(fl);
  if (POOL.w) {
    const pm = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0.03, 0.42, 0.5),
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
      envMapIntensity: 1.4,
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(POOL.w, POOL.h), pm);
    p.rotation.x = -PI / 2;
    p.position.set(POOL.x, W3.poolY || 6, POOL.y);
    SC.add(p);
  }
}
/* tiling cloud picture: R puffy shapes, G fine break-up, B high streaks */
function cloudTex() {
  const S = 512,
    d = new Uint8Array(S * S * 4),
    grad = (x, y, f, s) => {
      const a = h2(((x % f) + f) % f, ((y % f) + f) % f, s) * TAU;
      return [Math.cos(a), Math.sin(a)];
    },
    layer = (fx, fy, seed) => {
      // gradient noise on an fx by fy grid, looked up once per grid point
      const g = [];
      for (let j = 0; j <= fy; j++) for (let i = 0; i <= fx; i++) g.push(grad(i % fx, j % fy, 997, seed));
      return (x, y) => {
        const a = (x / S) * fx,
          b = (y / S) * fy,
          i = a | 0,
          j = b | 0,
          u = a - i,
          v = b - j,
          U = u * u * u * (u * (u * 6 - 15) + 10),
          V = v * v * v * (v * (v * 6 - 15) + 10),
          k = j * (fx + 1) + i,
          A = g[k],
          B = g[k + 1],
          C = g[k + fx + 1],
          D = g[k + fx + 2];
        return lerp(
          lerp(A[0] * u + A[1] * v, B[0] * (u - 1) + B[1] * v, U),
          lerp(C[0] * u + C[1] * (v - 1), D[0] * (u - 1) + D[1] * (v - 1), U),
          V,
        );
      };
    },
    cells = (f, seed) => {
      const p = [];
      for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) p.push(h2(i, j, seed), h2(i, j, seed + 1));
      return (x, y) => {
        const a = (x / S) * f,
          b = (y / S) * f,
          i = a | 0,
          j = b | 0;
        let m = 9;
        for (let q = -1; q < 2; q++)
          for (let w = -1; w < 2; w++) {
            const k = (((j + q + f) % f) * f + ((i + w + f) % f)) * 2,
              X = i + w + p[k] - a,
              Y = j + q + p[k + 1] - b,
              D = X * X + Y * Y;
            if (D < m) m = D;
          }
        return 1 - Math.min(1, Math.sqrt(m));
      };
    };
  const n1 = layer(3, 3, 1),
    n2 = layer(7, 7, 2),
    n3 = layer(15, 15, 3),
    n4 = layer(31, 31, 4),
    n5 = layer(64, 64, 5),
    c1 = cells(8, 11),
    c2 = cells(18, 13),
    c3 = cells(44, 15),
    k1 = layer(3, 14, 21),
    k2 = layer(7, 40, 22),
    k3 = layer(16, 90, 23);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4,
        a = n1(x, y) * 0.9 + n2(x, y) * 0.55 + n3(x, y) * 0.28 + n4(x, y) * 0.14,
        b = c1(x, y) * 0.55 + c2(x, y) * 0.3 + c3(x, y) * 0.15;
      d[i] = clamp(0.5 + a * 0.62 + (b - 0.55) * 0.5, 0, 1) * 255;
      d[i + 1] = clamp(0.5 + n5(x, y) * 0.5 + n4(x, y) * 0.5 + (c3(x, y) - 0.5) * 0.5, 0, 1) * 255;
      d[i + 2] = clamp(0.5 + k1(x, y) * 0.8 + k2(x, y) * 0.5 + k3(x, y) * 0.3, 0, 1) * 255;
      d[i + 3] = 255;
    }
  return dataTex(d, S);
}
function buildSky() {
  const u = (W3.su = {
    uT: W3.uT,
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uTop: { value: new THREE.Color() },
    uHor: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() },
    uSunC: { value: new THREE.Color() }, // the sun's light, as strong as on the ground
    uMoon: { value: 0 },
    uN: { value: 0 },
    uC: { value: 0.3 },
    uDisc: { value: 1 },
    uCl: { value: cloudTex() },
  });
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform float uT,uN,uC,uMoon,uDisc;uniform vec3 uSun,uTop,uHor,uFog,uSunC;uniform sampler2D uCl;varying vec3 vD;
  ${HAZE_GLSL}
  float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float puff(vec2 p){
    vec2 w=uT*vec2(.0005,.00022);
    vec2 q=mat2(.80,.60,-.60,.80)*p;
    float m=texture2D(uCl,q*.019+w*.3+.17).r,a=texture2D(uCl,p*.071+w).r,b=texture2D(uCl,q*.23+w*1.6).r,c=texture2D(uCl,p*.77+w*2.).g;
    return clamp((m*.62+a*.40+b*.20+c*.07-(.985-uC*.50))*4.2,0.,1.);}
  void main(){
    vec3 d=normalize(vD);float y=max(d.y,0.),sd=dot(d,uSun),s=max(sd,0.),low=1.-smoothstep(.08,.55,uSun.y);
    // between a warm horizon and a blue top real air is pale, never purple
    float hl=dot(uHor,vec3(.25,.6,.15));
    vec3 mid=mix(uTop,hl*vec3(1.02,.99,.88),.52),c=mix(mix(uHor,mid,smoothstep(.0,.20,y)),uTop,smoothstep(.06,.62,y));
    // the side of the sky under a low sun is warmer, the far side cooler and darker
    c=mix(c,c*vec3(.80,.86,1.02),low*(1.-uN)*smoothstep(.3,-.8,sd)*.55);
    c=mix(c,uSunC*vec3(.30,.31,.29),pow(s,7.)*.30*(1.-uMoon)*(.35+.65*low));
    c+=uSunC*(pow(s,48.)*.09+pow(s,420.)*.35)*(1.-uMoon*.55);
    c+=vec3(1.,.50,.20)*.055*uN*exp(-y*7.);
    // high thin streaks, then puffy clouds lit from the sun's side
    if(d.y>.01){
      vec2 p=d.xz/(d.y+.11);
      float fade=smoothstep(.01,.16,d.y);
      float ci=texture2D(uCl,(mat2(.77,.64,-.64,.77)*p)*vec2(.031,.052)+uT*.00012).b*.7+texture2D(uCl,p*.31+.3).g*.3;
      ci=smoothstep(.46,.84,ci)*fade*.30*(1.-uC*.5);
      vec3 lit=uSunC*(.24+.5*pow(s,8.)),amb=mix(uTop,uHor,.55);
      c=mix(c,amb*.9+lit*.95,ci);
      float k=puff(p);
      vec2 l=uSun.xz/max(.25,uSun.y)*.22;
      l*=min(1.,.34/max(length(l),.001));
      float sh=puff(p+l*.45)*.5+puff(p+l)*.35+puff(p+l*2.)*.25;
      float t=exp(-sh*2.1),edge=1.-k;
      vec3 cc=amb*mix(.78,.42,k*.8)+lit*t*(1.05-.25*uC)+uSunC*pow(s,20.)*edge*.9;
      cc=mix(cc,uFog,exp(-d.y*7.)*.75);
      c=mix(c,cc,smoothstep(0.,.55,k)*fade*.96);
      if(uN>.05){
        vec2 g=d.xz/(d.y+.35)*170.,id=floor(g);float h=hs(id);vec2 o=fract(g)-.5-(vec2(hs(id+3.),hs(id+9.))-.5)*.6;
        float st=step(.986,h)*smoothstep(.16,.0,length(o))*(.55+.45*sin(uT*(2.+h*40.)+h*90.));
        c+=st*uN*uN*(1.-k)*(1.-ci)*fade*mix(vec3(1.,.82,.62),vec3(.7,.82,1.),hs(id+5.))*.9;
      }
      float mo=smoothstep(.99972,.99980,sd)*uMoon*(1.-k*.9);
      if(mo>0.){vec2 q=(d-uSun*sd).xz*60.;c=mix(c,vec3(1.05,1.02,.92)*(.72+.5*texture2D(uCl,q*.10+.2).r),mo*uDisc);}
      c+=uSunC*smoothstep(.99988,.99995,sd)*26.*(1.-uMoon)*(1.-k)*uDisc;
    }
    c=mix(hazeColor(uFog,uSunC,sd),c,1.-exp(-y*9.));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m);
  s.frustumCulled = false;
  s.renderOrder = -10;
  SC.add(inRefl(s));
  W3.sky = s;
}
/* sky colours through the day: [t, top, horizon, sun, sunIntensity, ambient, night] in sRGB */
const SKC = [
  [0, '#050914', '#111a2c', '#8fa8d8', 0.4, 0.34, 1],
  [0.2, '#0b142c', '#23283e', '#93a6d6', 0.4, 0.34, 0.95],
  [0.255, '#3f6596', '#d3a47e', '#ff9d5c', 1.7, 0.44, 0.25],
  [0.33, '#33709f', '#b4c6d0', '#ffdcb0', 3.4, 0.62, 0],
  [0.5, '#2a68a8', '#a6c2d6', '#fff1dc', 3.9, 0.72, 0],
  [0.66, '#316ba0', '#bcc9cc', '#ffe2b4', 3.7, 0.64, 0],
  [0.745, '#356391', '#dfb78c', '#ffb878', 3.4, 0.54, 0.03],
  [0.79, '#27406c', '#d08054', '#ff8444', 1.7, 0.4, 0.4],
  [0.84, '#0e1a34', '#332f46', '#8f9fd0', 0.4, 0.34, 0.88],
  [1, '#050914', '#111a2c', '#8fa8d8', 0.4, 0.34, 1],
];
