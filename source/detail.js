/* real depth on every building: sills, lintels, balconies, awnings, doors, AC units, street clutter */
{const L={sill:[],lintel:[],cor:[],slab:[],rail:[],bar:[],ac:[],door:[],glassS:[],aw:[[],[],[],[]],plinth:[],hyd:[],bin:[],man:[]};
kinds.forEach(([h],k)=>lots[k].forEach(([x,y,z],n)=>{const fl=Math.min(5,Math.floor(h/4));
 L.plinth.push([x,.75,z]);L.cor.push([x,h+.05,z],[x,4.15,z]);
 for(let s=0;s<4;s++){const a=s*Math.PI/2,nx=Math.round(Math.sin(a)),nz=Math.round(Math.cos(a)),tx=nz,tz=-nx,at=(u,yy,out)=>[x+nx*(7.5+out)+tx*u,yy,z+nz*(7.5+out)+tz*u,a];
  const street=rand(n*7+s,k*13+n)<.75;
  for(let b=0;b<4;b++){const u=-7.5+3.75*(b+.5),r=rand(n*31+b+s*5,k+b*3);
   for(let f=0;f<fl;f++){if(f===0&&street)continue;const base=.2+f*4,q=rand(n+f*11+b*17,s*23+k);
    L.sill.push(at(u,base+.86,.1));L.lintel.push(at(u,base+3.38,.08));
    if(f&&q<.2){L.slab.push(at(u,base+.72,.55));L.rail.push(at(u,base+1.75,1.05));for(let i=-4;i<=4;i++)L.bar.push(at(u+i*.34,base+1.25,1.05))}
    else if(q>.86)L.ac.push(at(u,base+.55,.28))}
   if(street){if(r<.28){L.door.push(at(u,1.55,.06))}else{L.glassS.push(at(u,1.8,.05));if(r>.55)L.aw[(n+s)%4].push(at(u,3.25,.65))}}}}}));
for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x=blk(i),z=blk(j),r=rand(i*5+3,j*9+1);L.hyd.push([x+P/2-7.6,.6,z-18+r*30]);L.man.push([x+P/2,.07,z+r*20-10]);for(let q=0;q<3;q++)L.bin.push([x-P/2+7.8,.55,z-15+r*24+q*1.1])}
const put_=(geo,color,list,shadow,extra)=>{if(!list.length)return;const m=new THREE.InstancedMesh(geo,std(color,Object.assign({roughness:.85},extra)),list.length),d=new THREE.Object3D();list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(0,p[3]||0,0);d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.castShadow=!!shadow;m.receiveShadow=true;m.frustumCulled=false;town.add(m)};
const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
put_(B(2.3,.16,.32),0xcfc3ad,L.sill,1);put_(B(2.2,.22,.24),0xb8ab95,L.lintel,1);put_(B(15.5,.3,15.5),0xc9bca6,L.cor,1);put_(B(15.3,1.1,15.3),0x6d6258,L.plinth);
put_(B(2.9,.16,1.15),0x8f877a,L.slab,1);put_(B(2.9,.09,.09),0x161412,L.rail,0,{metalness:.6,roughness:.45});put_(B(.05,1,.05),0x161412,L.bar,0,{metalness:.6,roughness:.45});
put_(B(1.1,.75,.55),0xb9bcb8,L.ac,1,{metalness:.35,roughness:.55});put_(B(1.5,2.75,.14),0x4a2c1c,L.door);put_(B(2.9,2.3,.1),0x536a75,L.glassS,0,{metalness:.25,roughness:.1,emissive:0x141a1e});
const awn=B(3.1,.1,1.35);awn.rotateX(.28);[0x8e2f28,0x1f5b52,0xb98a2a,0x33456e].forEach((c,i)=>put_(awn,c,L.aw[i],1,{roughness:1}));
put_(new THREE.CylinderGeometry(.22,.28,.9,10),0xa82a1e,L.hyd,1,{metalness:.3,roughness:.5});put_(new THREE.IcosahedronGeometry(.4,1).scale(1,.75,1),0x3b3f47,L.bin,1,{roughness:.3,emissive:0x0c0d10});put_(new THREE.CylinderGeometry(.75,.75,.04,20),0x57534d,L.man,0,{metalness:.2,roughness:.6})}
