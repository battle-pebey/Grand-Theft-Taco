import re,wave,sys,numpy as np,subprocess
from piper import PiperVoice,SynthesisConfig
from piper.phonemize_espeak import EspeakPhonemizer
EN=EspeakPhonemizer()
MAP=[('dʒ','tʃ'),('æ','a'),('ɑː','a'),('ɑ','a'),('ʌ','a'),('ɐ','a'),('ə','a'),('ɚ','eɾ'),('ɝ','eɾ'),('ɜː','eɾ'),('ɜ','e'),('ɛ','e'),('ɪ','i'),('ᵻ','i'),('iː','i'),('ʊ','u'),('uː','u'),('ɔː','o'),('ɔ','o'),('oʊ','o'),('ɹ','ɾ'),('ð','d'),('θ','t'),('z','s'),('ʒ','tʃ'),('v','b'),('h','x'),('ŋ','ŋ'),('ː','')]
def accent(t):
    out=[]
    for sent in EN.phonemize('en-us',t):
        s=''.join(sent)
        for a,b in MAP: s=s.replace(a,b)
        out.append(list(s))
    return out
def render(v,text,path,spanish=False,length=1.08):
    cfg=SynthesisConfig(length_scale=length)
    sents=v.phonemize(text) if spanish else accent(text)
    au=np.concatenate([np.concatenate([np.ravel(v.phoneme_ids_to_audio(v.phonemes_to_ids(p),cfg)[0] if isinstance(v.phoneme_ids_to_audio(v.phonemes_to_ids(p),cfg),tuple) else v.phoneme_ids_to_audio(v.phonemes_to_ids(p),cfg)),np.zeros(3000,np.float32)]) for p in sents])
    au=au/max(1e-4,np.abs(au).max())*.9
    subprocess.run(['ffmpeg','-v','0','-y','-f','f32le','-ar',str(v.config.sample_rate),'-ac','1','-i','-','-b:a','40k',path],input=au.astype(np.float32).tobytes(),check=True)
    return au,v.config.sample_rate
def load(n):
    import glob
    d=f'vits-piper-{n}/';return PiperVoice.load(d+n+'.onnx',d+n+'.onnx.json')
