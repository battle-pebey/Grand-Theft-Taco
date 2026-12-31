import numpy as np,subprocess,base64,json
SR=32000;R=np.random.default_rng(7)
def hz(m): return 440*2**((m-69)/12)
def env(n,a=.005,d=.3): t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def pluck(m,dur,bright=.5):
    n=int(dur*SR);p=int(SR/hz(m));buf=R.uniform(-1,1,p);buf=bright*buf+(1-bright)*np.convolve(buf,np.ones(5)/5,'same')
    out=[];
    for _ in range(n//p+1): out.append(buf.copy()); buf=.996*.5*(buf+np.roll(buf,1))
    return np.concatenate(out)[:n]*env(n,.002,dur*.7)
def bass(m,dur):
    n=int(dur*SR);t=np.arange(n)/SR;f=hz(m);x=np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)+.15*np.sin(6*np.pi*f*t);return np.tanh(x*1.4)*env(n,.008,dur*.8)*np.minimum(1,(dur-t)*40)
def pad(ms,dur,a=.5):
    n=int(dur*SR);t=np.arange(n)/SR;x=sum(((hz(m)*d*t)%1*2-1) for m in ms for d in (.997,1.0,1.004))/len(ms)/3
    k=24;x=np.convolve(np.convolve(x,np.ones(k)/k,'same'),np.ones(k)/k,'same');return x*np.minimum(1,t/a)*np.minimum(1,(dur-t)/a)
def reed(m,dur):
    n=int(dur*SR);t=np.arange(n)/SR;f=hz(m)*(1+.004*np.sin(2*np.pi*5.5*t));ph=np.cumsum(f)/SR
    x=sum(np.sin(2*np.pi*ph*k)/k for k in (1,2,3,5))+sum(np.sin(2*np.pi*ph*1.006*k)/k for k in (1,3));return x/3*env(n,.03,dur)*np.minimum(1,(dur-t)*30)
def kick():
    t=np.arange(int(.35*SR))/SR;return np.sin(2*np.pi*(45*t+90*(1-np.exp(-t*28))/28))*np.exp(-t/.12)
def noise(d,dec,hp=True):
    n=int(d*SR);x=R.uniform(-1,1,n)
    if hp: x=np.diff(x,prepend=0)
    return x*env(n,.001,dec)
def snare(): return noise(.25,.07,False)*.7+np.sin(2*np.pi*190*np.arange(int(.25*SR))/SR)*env(int(.25*SR),.001,.05)*.6
def song(bpm,bars,fn):
    beat=60/bpm;L=int(bars*4*beat*SR);mix=np.zeros((L,2))
    def put(x,b,vol=1,pan=0):
        i=int(b*beat*SR)%L;idx=(np.arange(len(x))+i)%L
        np.add.at(mix[:,0],idx,x*vol*(1-max(0,pan)));np.add.at(mix[:,1],idx,x*vol*(1+min(0,pan)))
    for bar in range(bars): fn(bar,bar*4,put,beat)
    # small room reverb, loop-safe
    wet=sum(np.roll(mix,int(SR*d),axis=0)*g for d,g in ((.031,.18),(.053,.14),(.089,.11),(.149,.08),(.233,.05)))
    mix=np.tanh((mix+wet[:, ::-1])*1.1);return mix/np.abs(mix).max()*.85
CH=[(45,[57,60,64]),(41,[57,60,65]),(43,[55,59,62]),(40,[56,59,64])]   # Am F G E
def theme(bar,b,put,beat):
    root,c=CH[bar%4]
    put(pad(c,4*beat,.6),b,.22)
    for i,n in enumerate([0,1,2,1,2,0,2,1]): put(pluck(c[n]+12,beat*1.4,.35),b+i*.5,.34,-.4 if i%2 else .3)
    if bar>=4:
        for o,l in ((0,1.4),(1.5,.5),(2.5,1.2)): put(bass(root,l*beat),b+o,.5)
        for o in (0,1.75,2.5): put(kick(),b+o,.8)
        for o in (1,3): put(snare(),b+o,.42)
        for i in range(8): put(noise(.08,.018),b+i*.5,.2 if i%2 else .1,.4)
    if bar>=8 and bar%2==0:
        for o,n,l in ((0,76,1.5),(1.5,74,.5),(2,72,1),(3,71,1),(4,72,2.5),(6.5,69,1.5)): put(reed(n,l*beat),b+o,.17,.15)
def cumbia(bar,b,put,beat):
    root,c=CH[[0,0,3,3,2,2,3,0][bar%8]]
    for o,n in ((0,root),(1.5,root+7),(2,root+12),(3,root+7)): put(bass(n,beat*.8),b+o,.55)
    for i in range(4):
        put(noise(.14,.05),b+i,.22,.35);put(noise(.05,.015),b+i+.5,.2,.35);put(noise(.05,.015),b+i+.75,.2,.35)
        put(kick(),b+i,.55)
        for m in c: put(pluck(m,beat*.35,.6),b+i+.5,.2,-.35)
    put(snare(),b+1,.2);put(snare(),b+3,.2)
    mel=[[76,0,76,74,72,0,69,0],[72,74,76,0,81,0,76,0],[80,0,80,77,76,0,71,0],[74,76,77,76,74,72,71,0]][bar%4]
    if bar%8>=2:
        for i,n in enumerate(mel):
            if n: put(reed(n,beat*.55),b+i*.5,.3,.1)
def chase(bar,b,put,beat):
    root=[33,33,36,35][bar%4]
    for i in range(16): put(bass(root+12+(12 if i%8==6 else 0),beat*.22),b+i*.25,.42)
    for i in range(4): put(kick(),b+i,.95);put(noise(.1,.03),b+i+.5,.28)
    put(snare(),b+1,.6);put(snare(),b+3,.6)
    if bar%8>=4:
        for i,n in enumerate([69,0,72,71,0,69,75,0]):
            if n: put(reed(n,beat*.4),b+i*.5,.22)
    put(pad([root+24,root+27,root+31],4*beat,.1),b,.2)
def cine(bar,b,put,beat):
    root,c=CH[[0,1,0,3][bar%4]]
    put(pad(c+[root],4*beat,1.2),b,.4);put(bass(root-12+12,beat*3),b,.3)
    for o,n in ((0,c[2]+12),(1.5,c[1]+12),(2,c[0]+12)): put(pluck(n,beat*2.5,.3),b+o,.3,.2)
    put(kick(),b,.35)
out={}
for name,bpm,bars,fn in (('theme',88,16,theme),('radio',96,16,cumbia),('chase',146,16,chase),('cine',66,8,cine)):
    x=song(bpm,bars,fn).astype(np.float32)
    subprocess.run(['ffmpeg','-v','0','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','96k',name+'.mp3'],input=x.tobytes(),check=True)
    out[name]='data:audio/mpeg;base64,'+base64.b64encode(open(name+'.mp3','rb').read()).decode();print(name,round(len(x)/SR),'s')
js='''<script>
/* ===== soundtrack: original tracks, crossfaded by what is happening ===== */
(()=>{const T='''+json.dumps(out)+''';const P={};let started=false,sel=0;const STATIONS=[['Radio Santa Rosa','radio'],['Nightdrive','theme'],['Radio off',null]];
for(const k in T){const a=new Audio(T[k]);a.loop=true;a.volume=0;P[k]=a}
music=function(){started=true};
window.nextStation=()=>{sel=(sel+1)%STATIONS.length;return STATIONS[sel][0]};
setInterval(()=>{let want=null,vol=0;const R=window.ROAM;if(window.ac&&ac.state==='suspended')ac.resume();
 if(started&&!(typeof muted!=='undefined'&&muted)){if(document.body.classList.contains('cin')){want='cine';vol=.3}else if(window.gtaStars>0){want='chase';vol=.55}else if(R&&R.driving){want=STATIONS[sel][1];vol=.6}else{want='theme';vol=.28}}
 for(const k in P){const a=P[k],t=k===want?vol:0;if(t>0&&a.paused)a.play().catch(()=>{});a.volume=Math.max(0,Math.min(1,a.volume+Math.max(-.04,Math.min(.04,t-a.volume))));if(!t&&a.volume<.001&&!a.paused)a.pause()}},80);
})();
</script>
'''
open('music.js','w').write(js)
