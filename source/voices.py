import json,re,subprocess,base64,os,say
from say import *
base=[m for m in say.MAP if m[0]!='ː']
say.MAP=base
ES=set('eso órale mijo compadre tía abuela no manches vámonos sana colita de rana toma policía señora perdón por favor carrito salsa verde caramba la frontera ramón meche chuy beto tacos tortillas churros tamales pan dulce rosa panadería rancho desmadre pueblo chiquito banco grande papá tío santa'.split())
def accent(t):
    out=[]
    for part in re.split(r'(?<=[.!?])\s+',t.strip()):
        runs=[]
        for w in part.split():
            es=re.sub(r'[^\wáéíóúñü]','',w.lower()) in ES
            if runs and runs[-1][0]==es: runs[-1][1].append(w)
            else: runs.append([es,[w]])
        ph=[]
        for es,ws in runs:
            s=' '.join(''.join(x) for x in say.EN.phonemize('es-419' if es else 'en-us',' '.join(ws))).rstrip('.!? ')
            if not es:
                s=re.sub(r'(^|\s)([ˈˌ]?)ɹ',r'\1\2r',s)
                for a,b in say.MAP: s=s.replace(a,b)
            ph.append(s)
        p=part.rstrip('”"')[-1:]
        out.append(list(' '.join(ph)+(p if p in '.!?' else '.')))
    return out
say.accent=accent
src=open('../gta19.js').read()
i=src.index('const L={');j=src.index('};',i)+2
L=json.loads(subprocess.run(['node','-e',src[i:j]+'console.log(JSON.stringify(L))'],capture_output=True,text=True,check=True).stdout)
story=open('../gta19.js').read()
i=story.index('const CH=[');j=story.index('}];',i)+3
CH=json.loads(subprocess.run(['node','-e','const bx=()=>0;'+story[i:j]+'console.log(JSON.stringify(CH))'],capture_output=True,text=True,check=True).stdout)
es=load('es_MX-claude-high');en=load('en_US-joe-medium')
# speaker -> pitch factor (accented Mexican voice)
CAST={'Beto':.83,'Don Ramón':.74,'Chuy':.92,'Rosa':1.06,'Tía Meche':1.0}
VOX={}
def clip(who,text):
    if who=='Narrator':
        render(en,text,'c.mp3',spanish=True,length=1.0);af='anull'
    else:
        k=CAST[who];render(es,text,'c.mp3',length=1.15*k);sr=es.config.sample_rate;af=f'asetrate={int(sr*k)},aresample={sr}'
    subprocess.run(['ffmpeg','-v','0','-y','-i','c.mp3','-af',af,'-b:a','40k','d.mp3'],check=True)
    VOX[text]='data:audio/mpeg;base64,'+base64.b64encode(open('d.mp3','rb').read()).decode()
    return
for k,v in L.items():
    for t in v: clip('Beto',t)
i=src.index('{const M=');j=src.index('\n',i)
for k,v in json.loads(src[i+9:src.index(';for(const k in M)',i)]).items():
    for t in v: clip('Beto',t)
for t in ['Sir, step into the vehicle. It has air conditioning.','Six hundred meters later.']: clip('Narrator',t)
for c in CH:
    for who,t,*_ in c['talk']:
        if who!='Trump': clip(who,t)
open('vox.js','w').write('<script>window.VOX='+json.dumps(VOX,ensure_ascii=False)+'</script>\n')
print(len(VOX),os.path.getsize('vox.js')//1024,'KB')
