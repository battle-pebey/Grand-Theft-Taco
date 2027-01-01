/* Realistic people: Rocketbox avatars with walk/talk animation and mouth shapes.
   Same interface as Char3, which stays as the fallback and for the costumed characters. */
'use strict';
const RB={ready:false,models:{},clips:{},
  map:{brad:'Male_Adult_01',tourist:'Male_Adult_01',kyle:'Male_Adult_04',cletus:'Male_Adult_16',chente:'Business_Male_04',morales:'Police_Male_03',abuela:'Female_Adult_13',
    thug:'Wood_Male_01',thug2:'Male_Adult_07',heavy:'Security_Male_01',cop1:'Police_Male_01',cop2:'Police_Male_02',cop3:'Military_Male_02',mariachi:'Business_Male_01',investor:'Business_Male_06',tanner:'Male_Adult_10',
    civ0:'Male_Adult_02',civ1:'Female_Adult_01',civ2:'Male_Adult_08',civ3:'Female_Adult_08',civ4:'Male_Adult_09',civ5:'Female_Adult_17',civ6:'Male_Adult_13',civ7:'Female_Party_02',
    civ8:'Male_Adult_14',civ9:'Female_Adult_01',civ10:'Male_Adult_07',civ11:'Female_Adult_08',civ12:'Male_Adult_02',civ13:'Female_Adult_17'},
  has(L){return this.ready&&!!this.models[this.map[L]];},
  load(){if(!window.PEOPLE_GLB||!THREE.GLTFLoader)return;const loader=new THREE.GLTFLoader(),names=Object.keys(PEOPLE_GLB);
    Promise.all(names.map(n=>new Promise((ok,no)=>{const s=atob(PEOPLE_GLB[n]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);loader.parse(a.buffer,'',g=>ok([n,g]),no);}))).then(list=>{
      for(const[n,g]of list){if(n.startsWith('anim_')){const c={};for(const clip of g.animations){clip.tracks=clip.tracks.filter(t=>t.name.endsWith('.quaternion')||/^Bip01(_Pelvis)?\.position$/.test(t.name));c[clip.name]=clip;}this.clips[n.slice(5)]=c;}
        else{g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.material.envMapIntensity=.5;}});this.models[n]=g.scene;}}
      window.PEOPLE_GLB=null;this.ready=true;for(const k in POOL3)delete POOL3[k];
    }).catch(e=>console.error('People models failed to load',e));}};
const newChar=L=>RB.has(L)?new RChar(L):new Char3(L);

const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_d=new THREE.Vector3(),_q=new THREE.Quaternion(),_w=new THREE.Quaternion(),_p=new THREE.Quaternion(),_X=new THREE.Vector3(1,0,0);
class RChar{
  constructor(L){this.L=L;const file=RB.map[L],src=RB.models[file];this.g=new THREE.Group();this.m=new THREE.Group();this.inner=THREE.SkeletonUtils.clone(src);this.inner.scale.setScalar(U);this.m.add(this.inner);this.g.add(this.m);
    this.sc=1;this.by=0;this.wp=null;this.drop=0;this.w={idle:1,talk:0,walk:0,run:0};this.clock=Math.random()*9;this.face=[];this.bone={};
    this.inner.traverse(o=>{if(o.isBone)this.bone[o.name.replace('Bip01_','')]=o;if(o.isMesh&&o.morphTargetDictionary)this.face.push(o);});
    this.g.updateMatrixWorld(true);this.home=this.g.worldToLocal(this.bone.Pelvis.getWorldPosition(new THREE.Vector3()));
    this.mixer=new THREE.AnimationMixer(this.inner);const C=RB.clips[file.startsWith('Female')?'f':'m'];this.act={};
    for(const k of['idle','walk','run']){this.act[k]=this.mixer.clipAction(C[k]);}this.act.talk=this.mixer.clipAction((L.length+L.charCodeAt(0))%2?C.talk2:C.talk);
    for(const k in this.act){const a=this.act[k];a.play();a.setEffectiveWeight(this.w[k]);a.time=Math.random()*a.getClip().duration;}}
  weapon(w){if(this.wp===w)return;this.wp=w;if(this.wm){this.g.remove(this.wm);this.wm=null;}if(w&&w!=='fists'){this.wm=weaponMesh(w);this.g.add(this.wm);}}
  /* turn a bone so that it points along (x,y,z) in the character's own space (+Z is forward, +X is its left) */
  point(name,child,x,y,z,k=1){const b=this.bone[name],c=this.bone[child];if(!b||!c||k<=0)return;b.updateWorldMatrix(true,false);c.updateWorldMatrix(false,false);
    b.getWorldPosition(_a);c.getWorldPosition(_b);_b.sub(_a).normalize();this.g.getWorldQuaternion(_w);_d.set(x,y,z).normalize().applyQuaternion(_w);
    _q.setFromUnitVectors(_b,_d);b.getWorldQuaternion(_w);_q.multiply(_w);b.parent.getWorldQuaternion(_p).invert();_p.multiply(_q);b.quaternion.slerp(_p,k);}
  arm(s,u,f){this.point(s+'_UpperArm',s+'_Forearm',u[0],u[1],u[2]);this.point(s+'_Forearm',s+'_Hand',f[0],f[1],f[2]);}
  leg(s,t,c){this.point(s+'_Thigh',s+'_Calf',t[0],t[1],t[2]);this.point(s+'_Calf',s+'_Foot',c[0],c[1],c[2]);}
  pose(s,dt){const st=s.st,moving=st==='walk'||st==='panic',v=(s.sp||0)/1.12/U; /* metres per second */
    this.clock+=dt;const running=moving&&v>3,chat=(s.talk||s.gest)&&!moving&&!s.aim&&(st==='idle'||st==='sit');
    const want={idle:moving||chat?0:1,talk:chat?1:0,walk:moving&&!running?1:0,run:running?1:0},k=1-Math.exp(-dt*10);
    for(const n in want){this.w[n]=lerp(this.w[n],want[n],k);this.act[n].setEffectiveWeight(this.w[n]);}
    this.act.walk.timeScale=clamp(v/1.4,.6,2.2);this.act.run.timeScale=clamp(v/4,.6,1.8);this.mixer.update(dt);
    /* stay on the spot: the game moves people itself */
    this.inner.position.x=0;this.inner.position.z=0;this.g.updateWorldMatrix(true,true);this.g.worldToLocal(this.bone.Pelvis.getWorldPosition(_a));this.inner.position.x=this.home.x-_a.x;this.inner.position.z=this.home.z-_a.z;
    let drop=0;const t=s.t;
    if(st==='sit'){drop=.47;for(const[q,x]of[['L',.12],['R',-.12]])this.leg(q,[x,-.05,1],[0,-1,.12]);this.arm('L',[.15,-.75,.45],[-.05,-.15,1]);this.arm('R',[-.15,-.75,.45],[.05,-.15,1]);}
    if(st==='bike'){drop=.2;for(const[q,x]of[['L',.28],['R',-.28]])this.leg(q,[x,-.35,1],[0,-1,-.05]);this.arm('L',[.15,-.55,.8],[-.05,-.15,1]);this.arm('R',[-.15,-.55,.8],[.05,-.15,1]);}
    if(st==='panic'){const a=Math.sin(t*14)*.25;this.arm('L',[.5,1,a],[.1,1,.1-a]);this.arm('R',[-.5,1,-a],[-.1,1,.1+a]);}
    if(st==='dance'){const a=Math.sin(t*6+(s.ph||0));drop=Math.abs(a)*.05;this.arm('L',[.7,.2+a*.5,.4],[.1,1,.3]);this.arm('R',[-.7,.2-a*.5,.4],[-.1,1,.3]);}
    if(st==='air'){this.leg('L',[.05,-.6,.8],[0,-.8,-.6]);this.leg('R',[-.05,-1,-.1],[0,-.8,-.5]);this.arm('L',[.8,-.1,.5],[.5,.2,.8]);this.arm('R',[-.8,-.1,.5],[-.5,.2,.8]);}
    if(st==='swim'){drop=.75;const a=Math.sin(t*5);this.arm('L',[.4,a*.6,1],[.1,a*.4,1]);this.arm('R',[-.4,-a*.6,1],[-.1,-a*.4,1]);}
    if(s.aim){const p=s.pitch||0;this.arm('R',[-.08,p-.06,1],[.05,p,1]);if(s.aim!=='one')this.arm('L',[-.12,p-.4,.9],[-.6,p+.15,.8]);}
    if(st==='melee'||st==='throw'){const q=s.k;this.arm('R',[-.4+q*.7,lerp(.9,-.2,q),lerp(-.2,1,q)],[-.2+q*.5,lerp(1,-.2,q),lerp(.2,1,q)]);}
    if(s.look!==undefined&&this.bone.Head){const h=this.bone.Head;h.updateWorldMatrix(true,false);h.parent.getWorldQuaternion(_p);_d.set(0,1,0).applyQuaternion(_p.invert());_q.setFromAxisAngle(_d,clamp(s.look,-.9,.9));h.quaternion.premultiply(_q);}
    this.mouth(s.talk,dt);
    this.drop=lerp(this.drop,drop,1-Math.exp(-dt*14));this.inner.position.y=-this.drop*U;
    this.by=lerp(this.by,st==='down'?1:0,1-Math.exp(-dt*7));this.m.rotation.x=-this.by*PI/2;this.m.position.y=this.by*2.2;this.m.position.z=this.by*10;
    if(this.wm){this.g.updateWorldMatrix(true,true);this.g.worldToLocal(this.bone.R_Hand.getWorldPosition(this.wm.position));this.wm.quaternion.setFromAxisAngle(_X,s.aim?-PI/2-(s.pitch||0):0);}}
  mouth(talk,dt){const c=this.clock,seq=['aa','ee','pp','oh','aa','oh','ee','aa','pp'],i=Math.floor(c*9),cur=seq[(i*7+(i>>2))%seq.length],k=1-Math.exp(-dt*22),blink=(c%3.7)<.13?1:0;
    for(const o of this.face){const d=o.morphTargetDictionary,f=o.morphTargetInfluences;for(const n of['aa','ee','oh','pp'])if(n in d)f[d[n]]=lerp(f[d[n]],talk&&n===cur?(n==='pp'?.6:.65):0,k);for(const n of['blinkL','blinkR'])if(n in d)f[d[n]]=blink;}}
}
