"""Original mono sample bank: procedural percussion, synthesized speech, synthetic crowd.
Requires NumPy/SciPy and FFmpeg with libflite. No downloaded assets."""
import numpy as np, scipy.signal as sg, subprocess, json, base64
from pathlib import Path
R=22050
rng=np.random.default_rng(771)
bank={}
def time(d): return np.arange(round(d*R))/R
def band(x,lo,hi): return sg.sosfilt(sg.butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),x)
def fade(x):
    n=min(round(R*.0015),len(x)//2); m=min(round(R*.012),len(x)//2); x[:n]*=np.linspace(0,1,n);x[-m:]*=np.linspace(1,0,m);return x
def put(k,x):
    x=fade(np.asarray(x,dtype=float).copy())
    x=x/max(1e-6,np.max(np.abs(x)))*.87
    # 8-bit mu-law compression; decoded once into reusable AudioBuffers.
    a=np.sign(x)*np.log1p(255*np.abs(x))/np.log(256)
    bank[k]=base64.b64encode(np.round((a+1)*127.5).clip(0,255).astype(np.uint8).tobytes()).decode()
def sweep(f0,f1,t,d): return np.sin(2*np.pi*(f0*t+(f1-f0)*t*t/(2*d)))
def noise(t,lo,hi): return band(rng.normal(0,1,len(t)),lo,hi)
def amb(x,delays=((.061,.20),(.109,.13),(.177,.07))):
    y=x.copy()
    for d,g in delays:
        i=round(d*R)
        if i<len(x): y[i:]+=x[:-i]*g
    return y
def impact(k,base,metal=False,decay=15):
    t=time(.27);x=.24*noise(t,600,5300)*np.exp(-t*65)
    for i,f in enumerate([base,base*1.59,base*2.86,base*4.12]):
        x+=np.sin(2*np.pi*f*t+.1*i)*np.exp(-t*(decay+i*13))/(i+1)
    if metal:x+=.24*sweep(230,81,t,.27)*np.exp(-t*21)
    put(k,amb(x))
impact('wall',410,False,24);impact('wood',287,False,34);impact('paddle',158,True,17)
def effect(k,d,frequencies):
    t=time(d);x=np.zeros(len(t));window=d/len(frequencies)
    for i,f in enumerate(frequencies):
        z=t-i*window;v=np.maximum(z,0)
        x+=((z>=0)*np.exp(-v*12/window*.19)*(.66*np.sin(2*np.pi*f*v)+.27*np.sin(2*np.pi*f*2*v)+.12*np.sin(2*np.pi*f*3.01*v)))
    put(k,amb(x))
effect('beat',.22,[587,880]);effect('perfect',.36,[659,988,1319])
effect('combo',.64,[392,523,659,784]);effect('goal',.54,[330,523,784]);effect('loss',.47,[352,264,147])
effect('ready',.20,[450,680]);effect('pickup',.48,[330,495,742,990]);effect('upgrade',.38,[350,525,700])
effect('menu',.11,[540,810]);effect('confirm',.24,[392,660,880])
t=time(.64);put('spike',amb(.6*sweep(850,67,t,.64)*np.exp(-t*7)+.47*noise(t,300,5700)*np.exp(-t*10)+.32*np.sin(2*np.pi*56*t)*np.exp(-t*13)))
t=time(.46);put('glitch',amb(noise(t,220,3900)*np.exp(-t*6)*(np.sin(t*2*np.pi*31)>.1)+.24*sweep(220,70,t,.46)*np.exp(-t*9)))
for k,fl in [('phantom',520),('multi',370),('invert',230),('particle',650)]:
    t=time(.42);put(k,amb(.65*sweep(fl,fl*.6 if k=='invert' else fl*2.1,t,.42)*np.exp(-t*7)+.24*noise(t,800,4500)*(0.6+0.4*np.sin(2*np.pi*19*t))*np.exp(-t*9)))
def speech(text,voice='rms'):
    cmd=['ffmpeg','-v','error','-f','lavfi','-i',f'flite=text={text}:voice={voice}','-af','silenceremove=start_periods=1:start_threshold=-48dB,highpass=f=100,lowpass=f=4400,acompressor=threshold=0.08:ratio=3:attack=4:release=80','-f','f32le','-ac','1','-ar',str(R),'pipe:1']
    x=np.frombuffer(subprocess.check_output(cmd),dtype='<f4').astype(float)
    return x
for k,words in {'v_ready':'Ready','v_go':'Go','v_perfect':'Perfect timing','v_combo2':'Double combo','v_combo3':'Triple combo','v_combo4':'Four times','v_combo5':'Maximum combo','v_spike':'Power strike','v_point':'Nice shot','v_match':'Match point','v_win':'Outstanding','v_lose':'Round complete','v_draw':'Dead heat','v_survive':'You survived'}.items():
    x=speech(words)
    # AM/radio color, saturation, short arena PA slap.
    t=time(len(x)/R);x=np.tanh(x*3.0)*(.91+.09*np.sin(2*np.pi*82*t));x=np.pad(x,(0,round(.19*R)))
    put(k,amb(x,((.054,.22),(.127,.12))))
# Approximate arcade audience: layered claps, varied synthetic whoops, filtered room/noise.
for k,d,people in [('crowd',1.25,8),('crowd_big',2.25,21)]:
    t=time(d);x=.05*noise(t,300,4800)*np.sin(np.pi*t/d)**.8
    clap_t=time(.085);cl= noise(clap_t,700,7000)*np.exp(-clap_t*65)
    for p in range(people):
        for onset in np.arange(rng.uniform(.015,.30),d-.16,rng.uniform(.19,.38)):
            idx=int(onset*R);end=min(len(x),idx+len(cl));x[idx:end]+=cl[:end-idx]*rng.uniform(.06,.19)
        onset=rng.uniform(.01,min(.65,d*.45));duration=rng.uniform(.35,min(.75,d-onset));z=time(duration);f=rng.uniform(190,510)
        phase=2*np.pi*(f*z+f*.23*z*z/max(.2,duration))+.26*np.sin(2*np.pi*6*z)
        whoop=(np.sin(phase)+.37*np.sin(phase*2)+.14*np.sin(phase*3))*np.sin(np.pi*z/duration)**1.6
        idx=int(onset*R);end=min(len(x),idx+len(z));x[idx:end]+=whoop[:end-idx]*rng.uniform(.025,.065)
    put(k,amb(x,((.07,.22),(.121,.18),(.19,.12))))
Path(__file__).with_name('audio-bank.js').write_text('window.PrimSoundBank='+json.dumps(bank,separators=(',',':'))+';\n')
print(len(bank),'samples;',sum(len(base64.b64decode(v))/R for v in bank.values()),'seconds;',Path(__file__).with_name('audio-bank.js').stat().st_size,'encoded bytes')
