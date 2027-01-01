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
    uDeep: { value: new THREE.Color(0.01, 0.09, 0.12) },
    uSh: { value: new THREE.Color(0.06, 0.36, 0.38) },
    uL: { value: 1 },
    uFog: { value: new THREE.Color(1, 1, 1) },
    uFd: { value: new THREE.Vector2(2000, 9000) },
    uDet: { value: W3.det },
  });
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uL;uniform sampler2D uF,uDet;uniform vec3 uSun,uSunC,uSky,uHor,uDeep,uSh,uFog;uniform vec2 uFd;varying vec3 vP;
   vec2 gn(vec2 p){float e=.012;float a=texture2D(uDet,p).r,b=texture2D(uDet,p+vec2(e,0.)).r,c=texture2D(uDet,p+vec2(0.,e)).r;return vec2(a-b,a-c)/e;}
   void main(){vec2 uv=vec2(vP.x/${W}.,1.-vP.z/${H}.);float inW=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);float f=mix(4.,texture2D(uF,clamp(uv,0.,1.)).r*5.-1.,inW);float d=length(cameraPosition-vP);float at=1./(1.+d*.0016);vec2 n2=(gn(vP.xz/340.+uT*vec2(.010,.014))+gn(vP.xz/150.-uT*vec2(.022,.012))*.7+gn(vP.xz/52.+uT*vec2(.03,-.04))*.45*at)*.085*at;vec3 n=normalize(vec3(n2.x,1.,n2.y));vec3 v=normalize(cameraPosition-vP);float fr=pow(1.-max(dot(n,v),0.),5.)*.92+.04;vec3 r=reflect(-v,n);vec3 sky=mix(uHor,uSky,smoothstep(0.,.5,r.y));vec3 col=mix(uSh,uDeep,smoothstep(.1,2.6,f))*uL;col=mix(col,sky,fr);float sp=pow(max(dot(r,uSun),0.),240.)*3.+pow(max(dot(r,uSun),0.),40.)*.14;col+=uSunC*sp;
   float nz=texture2D(uDet,vP.xz/90.+uT*.01).r;float w1=fract(uT*.055+nz*.12);float s1=(1.-w1)*1.15-.1;float foam=smoothstep(.10,.0,abs(f-s1))*sin(w1*3.14);float w2=fract(uT*.055+.5+nz*.12);float s2=(1.-w2)*1.15-.1;foam+=smoothstep(.10,.0,abs(f-s2))*sin(w2*3.14);foam+=smoothstep(.10,.0,f)*.5;foam*=.8;foam*=smoothstep(.3,.62,texture2D(uDet,vP.xz/34.+uT*.02).r+.18);col=mix(col,vec3(.92,.96,.97)*(.25+uL*.8),clamp(foam,0.,.92));float al=clamp(.5+f*.5,.35,.95);al=max(al,fr);al=max(al,foam);al*=smoothstep(-.06,.05,f);col=mix(col,uFog,smoothstep(uFd.x,uFd.y,d));gl_FragColor=vec4(col,al);
   #include <tonemapping_fragment>
   #include <encodings_fragment>
   }`,
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(44000, 44000), m);
  w.rotation.x = -PI / 2;
  w.position.set(W / 2, -4, H / 2);
  w.renderOrder = 1;
  w.frustumCulled = false;
  SC.add(w);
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
function buildSky() {
  const u = (W3.su = {
    uT: W3.uT,
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uTop: { value: new THREE.Color() },
    uHor: { value: new THREE.Color() },
    uSunC: { value: new THREE.Color() },
    uN: { value: 0 },
    uC: { value: 0.3 },
    uDet: { value: W3.det },
  });
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `uniform float uT,uN,uC;uniform vec3 uSun,uTop,uHor,uSunC;uniform sampler2D uDet;varying vec3 vD;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uHor,uTop,1.-exp(-y*4.2));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,1800.)*9.*(1.-uN*.6)+pow(s,60.)*.32+pow(s,7.)*.17)*(1.-uN*.75);
  if(d.y>.015){vec2 p=d.xz/(d.y+.11);float a=texture2D(uDet,p*.045+uT*.0006).r*.55+texture2D(uDet,p*.13+uT*.001).b*.3+texture2D(uDet,p*.42-uT*.0012).r*.15;float k=smoothstep(.60-uC*.32,.80-uC*.24,a)*smoothstep(.015,.2,d.y);float lt=texture2D(uDet,(p+uSun.xz*.25)*.045+uT*.0006).r;vec3 cc=mix(uHor*.8,vec3(1.)*(.22+.9*(1.-uN))+uSunC*.22,clamp(.55+(a-lt)*2.2,0.,1.));cc=mix(cc,uHor*.6,uN*.7);c=mix(c,cc,k*.88);if(uN>.05){vec2 g=floor(d.xz/(d.y+.35)*260.);float st=step(.9965,hs(g));c+=st*uN*(1.-k)*(.45+.55*hs(g+7.));}}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 20), m);
  s.frustumCulled = false;
  s.renderOrder = -10;
  SC.add(s);
  W3.sky = s;
}
/* sky colours through the day: [t, top, horizon, sun, sunIntensity, ambient, night] in sRGB */
const SKC = [
  [0, '#0a1230', '#1c2748', '#9db4e8', 0.75, 0.55, 1],
  [0.2, '#142048', '#3b3a5e', '#a9b6e0', 0.7, 0.52, 0.95],
  [0.255, '#4a6aa0', '#f0a878', '#ffb070', 1.5, 0.55, 0.25],
  [0.33, '#4f8ccc', '#cfdde4', '#ffe6c0', 2.55, 0.72, 0],
  [0.5, '#3f80cc', '#c4dbea', '#fff6e6', 2.9, 0.82, 0],
  [0.66, '#4a86c8', '#d6dcd8', '#ffe9c4', 2.65, 0.75, 0],
  [0.745, '#4d6ea8', '#f6b27a', '#ffb066', 2.3, 0.62, 0.06],
  [0.79, '#3d4a86', '#f0825a', '#ff8a50', 1.25, 0.46, 0.4],
  [0.84, '#1c2450', '#6a4a6e', '#a890c8', 0.7, 0.5, 0.85],
  [1, '#0a1230', '#1c2748', '#9db4e8', 0.75, 0.55, 1],
];
function envCanvas(k) {
  const c = mk(256, 128),
    g = c.getContext('2d'),
    q = g.createLinearGradient(0, 0, 0, 66);
  q.addColorStop(0, k[1]);
  q.addColorStop(1, k[2]);
  g.fillStyle = q;
  g.fillRect(0, 0, 256, 66);
  const b = g.createLinearGradient(0, 64, 0, 128);
  b.addColorStop(0, shade('#8a8274', k[6] > 0.5 ? -0.8 : -0.05));
  b.addColorStop(1, shade('#5a5248', k[6] > 0.5 ? -0.85 : -0.2));
  g.fillStyle = b;
  g.fillRect(0, 64, 256, 64);
  if (k[6] < 0.6) {
    const s = g.createRadialGradient(70, 36, 0, 70, 36, 34);
    s.addColorStop(0, 'rgba(255,255,245,1)');
    s.addColorStop(0.2, 'rgba(255,240,210,.7)');
    s.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = s;
    g.fillRect(30, 0, 90, 72);
  }
  for (let i = 0; i < 22; i++) {
    g.fillStyle = `rgba(255,255,255,${0.1 * (1 - k[6])})`;
    ell(g, h2(i, 1) * 256, 20 + h2(i, 2) * 36, 16 + h2(i, 3) * 20, 3);
    g.fill();
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = k[6] > 0.5 ? `rgba(255,190,110,${h2(i, 5) * 0.7})` : 'rgba(40,36,32,.35)';
    g.fillRect(h2(i, 4) * 256, 58 + h2(i, 6) * 6, 2 + h2(i, 7) * 9, 8);
  }
  return c;
}
function buildEnv() {
  try {
    const p = new THREE.PMREMGenerator(R3);
    W3.env = [];
    for (const i of [0, 2, 4, 6, 7]) {
      const t = new THREE.CanvasTexture(envCanvas(SKC[i]));
      t.encoding = THREE.sRGBEncoding;
      t.mapping = THREE.EquirectangularReflectionMapping;
      W3.env.push([SKC[i][0], p.fromEquirectangular(t).texture]);
      t.dispose();
    }
    p.dispose();
  } catch (e) {
    W3.env = null;
  }
}
