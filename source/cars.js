<script>
/* ===== realistic cars: replaces the toy car models ===== */
(()=>{const old=window.put3,cache={};let env=null;
function envMap(){if(env)return env;const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#7f8c99');gr.addColorStop(.45,'#e4ddd0');gr.addColorStop(.52,'#6b5d4d');gr.addColorStop(1,'#1d1a17');g.fillStyle=gr;g.fillRect(0,0,512,256);
 for(let i=0;i<60;i++){g.fillStyle='rgba(40,34,30,'+(.2+Math.random()*.4)+')';const w=8+Math.random()*26,h=10+Math.random()*40;g.fillRect(Math.random()*512,128-h,w,h)}
 const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(ren);env=p.fromEquirectangular(t).texture;p.dispose();return env}
const P=(color,metal,rough,extra)=>new THREE.MeshStandardMaterial(Object.assign({color,metalness:metal,roughness:rough,envMap:envMap()},extra));
/* side profiles: [z (front is +), y] */
const S={sedan:{body:[[-2.3,.45],[-2.32,1.02],[-1.55,1.12],[1.0,1.08],[2.15,.88],[2.32,.62],[2.28,.38]],cab:[[-1.55,1.08],[-.95,1.62],[.35,1.64],[1.15,1.06]]},
 'sports-sedan':{body:[[-2.3,.42],[-2.3,.98],[-1.6,1.04],[.9,.96],[2.2,.72],[2.36,.5],[2.25,.34]],cab:[[-1.5,1.0],[-.7,1.42],[.25,1.42],[1.15,.94]]},
 suv:{body:[[-2.25,.52],[-2.3,1.3],[1.05,1.28],[2.15,1.08],[2.3,.78],[2.22,.45]],cab:[[-2.25,1.26],[-2.1,1.98],[.45,2.0],[1.15,1.26]]},
 van:{body:[[-2.3,.5],[-2.32,1.3],[1.6,1.22],[2.3,.9],[2.25,.45]],cab:[[-2.3,1.26],[-2.2,2.3],[.9,2.32],[1.7,1.2]]},
 truck:{body:[[-2.55,.6],[-2.55,1.3],[1.2,1.3],[2.35,1.12],[2.45,.78],[2.35,.5]],cab:[[-.55,1.26],[-.45,2.05],[.75,2.05],[1.35,1.26]]}};
function prism(pts,w,bev,mat,arches,taper){const s=new THREE.Shape();pts.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));
 if(arches){const y=pts[pts.length-1][1],r=.53;arches.slice().sort((p,q)=>q-p).forEach(z=>{s.lineTo(z+r,y);s.absarc(z,y+.02,r,0,Math.PI,false);s.lineTo(z-r,y)})}
 const g=new THREE.ExtrudeGeometry(s,{depth:w-bev*2,bevelEnabled:true,bevelThickness:bev,bevelSize:bev*.7,bevelSegments:5,curveSegments:14});g.translate(0,0,-(w-bev*2)/2);g.rotateY(-Math.PI/2);
 const p=g.attributes.position,ys=pts.map(q=>q[1]),lo=Math.min(...ys),hi=Math.max(...ys),zs=pts.map(q=>q[0]),zl=Math.max(...zs.map(Math.abs));
 for(let i=0;i<p.count;i++){const t=Math.max(0,(p.getY(i)-lo)/(hi-lo||1)),n=Math.min(1,Math.abs(p.getZ(i))/(zl+.1));p.setX(i,p.getX(i)*(1-(taper||0)*t*t)*(1-.09*n*n*n*n))}
 g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m}
const PAINT=[0x5b1a1a,0x1d2a44,0xbfc3c7,0x121316,0x55614a,0x8a6a3a,0xe8e6e0,0x3c4046];let n_=0;
function car(type,paint,police){const s=S[type]||S.sedan,g=new THREE.Group(),taxi=type==='taxi';
 if(taxi)paint=0xf1f0ec;if(police)paint=0x0c0d10;if(paint==null)paint=PAINT[n_++%PAINT.length];
 const body=new THREE.MeshPhysicalMaterial({color:paint,metalness:.55,roughness:.38,clearcoat:1,clearcoatRoughness:.06,envMap:envMap()}),glass=P(0x1b242c,.9,.06),black=P(0x141416,.2,.7),chrome=P(0xc9ccd1,1,.18),pink=P(0xd8327f,.4,.35);
 const mesh_=(geo,m,x,y,z,name)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);if(name)o.name=name;o.castShadow=true;g.add(o);return o},bx=(w,h,d,m,x,y,z)=>mesh_(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const fz=Math.max(...s.body.map(p=>p[0]))+.12,bz=Math.min(...s.body.map(p=>p[0]))-.12;
 const b=prism(s.body,2.02,.16,body,[fz-.85,bz+.9],.07);b.name='body';g.add(b);
 g.add(prism(s.cab,1.76,.09,glass,null,.2));
 /* roof and pillars over the glass */
 const top=Math.max(...s.cab.map(p=>p[1])),zs=s.cab.filter(p=>p[1]>top-.1).map(p=>p[0]),z0=Math.min(...zs),z1=Math.max(...zs);bx(1.42,.09,z1-z0+.1,taxi?pink:body,0,top+.09,(z0+z1)/2);
 for(const x of[-1,1]){const h=top-s.cab[0][1],pl=bx(.05,h*1.03,.11,body,x*.79,(top+s.cab[0][1])/2,(z0+z1)/2);pl.rotation.z=x*Math.atan(.17/h);const fz1=Math.max(...s.cab.map(p=>p[0]));const l=Math.hypot(fz1-z1,h),ap=bx(.06,l,.09,body,x*.79,(top+s.cab[0][1])/2,(fz1+z1)/2);ap.rotation.set(-Math.atan((fz1-z1)/h),0,x*Math.atan(.17/h),'ZYX')}
 const front=Math.max(...s.body.map(p=>p[0]))+.12,back=Math.min(...s.body.map(p=>p[0]))-.12;
 const tire=new THREE.CylinderGeometry(.44,.44,.34,22),rim=new THREE.CylinderGeometry(.27,.27,.36,14),hub=new THREE.CylinderGeometry(.08,.08,.39,8),arch=new THREE.CylinderGeometry(.54,.54,.06,22,1,false,0,Math.PI);[tire,rim,hub].forEach(q=>q.rotateZ(Math.PI/2));arch.rotateZ(Math.PI/2);
 for(const x of[-.92,.92])for(const z of[front-.85,back+.9]){mesh_(tire,black,x,.44,z);mesh_(rim,chrome,x,.44,z);mesh_(hub,black,x,.44,z);for(let k=0;k<5;k++){const sp=bx(.37,.05,.46,black,x*.999,.44,z);sp.rotation.x=k*Math.PI/5;sp.scale.set(.99,.8,1)}}
 bx(2.02,.22,.2,black,0,.52,front-.06);bx(2.02,.22,.2,black,0,.55,back+.06);bx(1.0,.2,.04,chrome,0,.78,front);for(let k=0;k<4;k++)bx(.92,.018,.02,chrome,0,.7+k*.05,front+.035);for(const x of[-1.0,1.0]){for(const z of[.35,-.75])bx(.03,.05,.22,chrome,x*.995,1.0,z);bx(.04,.14,2.0,black,x*.99,.52,-.05)}for(const x of[-.55,.55]){const ex=mesh_(new THREE.CylinderGeometry(.07,.07,.16,10),chrome,x,.45,back-.02);ex.rotation.x=Math.PI/2}bx(.95,.14,.05,black,0,.78,front+.01);bx(.5,.16,.04,P(0xf4f4ee,.1,.6),0,.74,back);
 for(const x of[-.72,.72]){bx(.36,.16,.06,P(0xfff6da,.2,.1,{emissive:0x9a8a55}),x,.82,front-.02);bx(.34,.18,.06,P(0x8e0f0f,.3,.2,{emissive:0x4a0000}),x,.9,back+.02)}
 for(const x of[-1.02,1.02]){bx(.14,.14,.24,body,x,s.cab[0][1]+.14,Math.max(...s.cab.map(p=>p[0]))-.15);bx(.02,.05,.24,chrome,x*.98,1.0,-.1);bx(.015,.5,.02,black,x*.975,.82,.2)}
 if(type==='truck'){for(const x of[-.93,.93])bx(.1,.35,1.9,body,x,1.45,-1.55);bx(1.96,.35,.1,body,0,1.45,back+.18)}
 if(taxi){bx(1.99,.2,3.2,pink,0,.98,-.1);bx(.6,.2,.3,P(0xffe27a,.1,.4,{emissive:0x6a5200}),0,top+.25,(z0+z1)/2)}
 if(police){bx(1.99,.42,1.3,P(0xdfe2e6,.4,.35),0,.92,-.05);bx(.55,.14,.3,P(0xff2a20,.2,.3,{emissive:0xaa0000}),-.32,top+.22,(z0+z1)/2);bx(.55,.14,.3,P(0x2a55ff,.2,.3,{emissive:0x0022aa}),.32,top+.22,(z0+z1)/2)}
 return g}
window.put3=(g,n,o)=>{const police=n==='police-car',type=police?'suv':n;if(!S[type]&&n!=='taxi')return old(g,n,o);if(!o.keep)while(g.children.length)g.remove(g.children[0]);
 const c=car(type,o.paint===0xc81e2e?0x6e1414:o.paint,police),turn=new THREE.Group();turn.rotation.y=o.ry||0;turn.position.y=o.y||0;c.scale.setScalar((o.len||o.h*2.4||4.8)/4.8);turn.add(c);g.add(turn)};
})();
</script>
