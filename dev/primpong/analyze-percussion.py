"""Build an attack map from a supplied source track, no BPM-generated notes.
Wood-like means short, mid-band attack with weak low-end/high-end dominance;
instrument identities are estimates rather than isolated stems."""
import argparse,json,subprocess
from pathlib import Path
import numpy as np
from scipy.signal import stft,find_peaks
from scipy.ndimage import median_filter
p=argparse.ArgumentParser()
p.add_argument('file',type=Path);p.add_argument('output',type=Path);args=p.parse_args()
sr=22050;hop=110
x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(args.file),'-vn','-ac','1','-ar',str(sr),'-f','f32le','-']),dtype=np.float32)
f,t,Z=stft(x,fs=sr,nperseg=1024,noverlap=1024-hop,boundary=None)
mag=np.abs(Z).astype(np.float32)
# Remove sustained tonal components with a 150ms time median.
floor=median_filter(mag,size=(1,31),mode='nearest')
attack=np.maximum(mag-floor,0)
# Attack salience: rapid positive changes over bands, plus absolute strength.
ranges=[(40,190),(190,650),(650,2200),(2200,5500),(5500,10000)]
band=np.stack([np.sqrt(np.sum(attack[(f>=a)&(f<b)]**2,axis=0)) for a,b in ranges])
scale=np.maximum(np.percentile(band,96,axis=1),1e-7)
rel=band/scale[:,None]
flux=np.maximum(0,rel-np.roll(rel,2,axis=1));flux[:,:2]=0
salience=(flux*np.array([.82,1.05,1.2,.95,.7])[:,None]).sum(0)
smax=max(np.percentile(salience,99),1e-7)
peaks,_=find_peaks(salience,distance=round(.085*sr/hop),height=.15*smax,prominence=.10*smax)
out=[]
for i in peaks:
 if t[i]<.09:continue
 # Use 25ms of attack energy near the peak; classify relative instrument bands.
 v=np.max(rel[:,max(0,i-2):i+6],axis=1)
 # Use physical spectrum as a second constraint to avoid tagging hi-hats as wood.
 raw=np.max(band[:,max(0,i-2):i+6],axis=1)
 low=v[0];mid=(v[1]+v[2])*.5;high=(v[3]+v[4])*.5
 strength=float(np.clip(salience[i]/smax,0,1))
 dry=raw[1]+raw[2]
 if low>mid*1.45 and low>high*1.05:kind='KICK'
 elif mid>=low*.94 and mid>=high*.78 and dry>=raw[0]*.62 and dry>=raw[4]*1.45:kind='WOOD'
 elif high>mid*1.26:kind='HAT'
 else:kind='ACCENT'
 # Avoid quiet noise and keep the actual attack timestamp.
 if strength<.32 and kind!='WOOD':continue
 out.append([round(float(t[i]),3),kind,round(strength,2)])
# Retain the most salient hit of each instrument within small duplicate clusters.
clean=[]
for e in out:
 if clean and e[0]-clean[-1][0]<.11:
  if e[2]>clean[-1][2]:clean[-1]=e
 else:clean.append(e)
result={'version':1,'source':args.file.name,'duration':round(len(x)/sr,3),'hits':clean,'analysis':'Percussive residual; relative low/mid/high onset bands. WOOD denotes estimated dry mid-band attacks, not source-separated instrument stems.'}
args.output.write_text(json.dumps(result,separators=(',',':')))
from collections import Counter
print('Total',len(clean),Counter(e[1] for e in clean))
for start in range(0,int(result['duration']),10):
 a=[e for e in clean if start<=e[0]<start+10];print(f'{start:03d}-{start+10:03d}',Counter(e[1] for e in a))
