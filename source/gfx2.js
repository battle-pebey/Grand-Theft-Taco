<script>
(()=>{
/* ambient occlusion from the depth buffer (works with animated people), then haze */
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const F=`uniform sampler2D tColor,tDepth;uniform mat4 ip;uniform vec2 px;uniform float f;varying vec2 v;
vec3 pos(vec2 u){vec4 p=ip*vec4(u*2.-1.,texture2D(tDepth,u).x*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 c=texture2D(tColor,v).rgb;float d=texture2D(tDepth,v).x;if(d<.99999){vec3 P=pos(v);
 vec3 a=pos(v+vec2(px.x,0.))-P,b=P-pos(v-vec2(px.x,0.)),e=pos(v+vec2(0.,px.y))-P,g=P-pos(v-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(e.z)<abs(g.z)?e:g));
 float rnd=fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453)*6.283,o=0.,R=1.1,sc=R*f/max(1.,-P.z);
 for(int i=0;i<16;i++){float k=(float(i)+.5)/16.,an=rnd+float(i)*2.399;vec3 s=pos(v+vec2(cos(an),sin(an))*k*sc*vec2(px.x/px.y,1.))-P;float l=length(s);
  o+=max(0.,dot(n,s/max(l,.001))-.12)*smoothstep(R*1.6,R*.3,l);}
 c*=1.-clamp(o/16.*2.1,0.,.72)*smoothstep(140.,50.,-P.z);}
 gl_FragColor=vec4(c,1.);}`;
window.AOPass=function(scene,camera){const self=this;this.enabled=true;this.needsSwap=true;this.clear=false;this.renderToScreen=false;this.camera=camera;let rt=null;
 const mat=new THREE.ShaderMaterial({uniforms:{tColor:{value:null},tDepth:{value:null},ip:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},f:{value:1}},vertexShader:V,fragmentShader:F,depthTest:false,depthWrite:false});
 const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);q.frustumCulled=false;qs.add(q);
 this.setSize=(w,h)=>{if(rt)rt.dispose();rt=new THREE.WebGLRenderTarget(w,h,{depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});mat.uniforms.px.value.set(1/w,1/h)};
 this.render=(ren,write)=>{const cam=self.camera;ren.setRenderTarget(rt);ren.clear();ren.render(scene,cam);const u=mat.uniforms;u.tColor.value=rt.texture;u.tDepth.value=rt.depthTexture;u.ip.value.copy(cam.projectionMatrix).invert();u.f.value=cam.projectionMatrix.elements[5]*.5;ren.setRenderTarget(self.renderToScreen?null:write);ren.render(qs,qc)};
};
/* clouds in the sky, wet-look asphalt, grain on the ground, longer softer shadows */
let done=false;const iv=setInterval(()=>{if(!window.gtaOn||done)return;done=true;clearInterval(iv);
 ren.shadowMap.type=THREE.PCFSoftShadowMap;
 scene.traverse(o=>{const m=o.material;if(!m)return;
  if(m.uniforms&&m.uniforms.sd&&m.uniforms.low){const old=m.fragmentShader,vs=m.vertexShader;m.vertexShader=vs.replace('void main(){','varying vec3 cd;void main(){cd=normalize(position);');
   m.fragmentShader='varying vec3 cd;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nz(p);p*=2.03;a*=.5;}return s;}'+old.replace(/\}\s*$/,'if(cd.y>.0){vec2 q=cd.xz/(cd.y+.12)*1.6;float c=smoothstep(.45,.8,fb(q))*smoothstep(0.,.18,cd.y);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(vec3(.55,.56,.6),vec3(1.,.93,.82),fb(q*1.7+3.))*(.35+.75*gl_FragColor.g),c*.85);}}');m.needsUpdate=true}
  else if(m.isMeshStandardMaterial&&m.map&&!m.bumpMap&&m.map.wrapS===THREE.RepeatWrapping){m.bumpMap=m.map;m.bumpScale=.1;if(o.geometry&&o.geometry.parameters&&o.geometry.parameters.width>300){m.bumpScale=.025;m.roughness=.62;m.metalness=.08;m.envMapIntensity=.6}m.needsUpdate=true}});
 scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow){Object.assign(o.shadow.camera,{left:-55,right:55,top:55,bottom:-55,far:160});o.shadow.camera.updateProjectionMatrix();o.shadow.normalBias=.04;if(o.shadow.map){o.shadow.map.dispose();o.shadow.map=null}}});
},600);
})();
</script>
