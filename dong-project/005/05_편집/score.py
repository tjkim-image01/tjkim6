from pathlib import Path
import numpy as np,soundfile as sf
from scipy import signal
from functools import lru_cache
sr=48000
rng=np.random.default_rng(94)
N=sr*60
times=np.arange(N)/sr
mix=np.zeros((N,2))
@lru_cache(None)
def source(kind,n):
 items=[(int(f.stem[4:])+(12 if kind=='vsco' else 0),f) for f in Path('.work/bank').glob(kind+'*.wav')]
 root,f=min(items,key=lambda t:abs(t[0]-n))
 a,fs=sf.read(f,frames=round(44100*6),dtype='float32')
 xp=np.arange(len(a));xi=np.arange(0,len(a)-1,fs/sr*2**((n-root)/12))
 a=np.stack([np.interp(xi,xp,x) for x in a.T],axis=1)
 a/=np.sqrt(np.mean(a[:sr]**2))
 return a
def key(t,n,d,g,bow=False):
 if not n:return
 pos=int((t+rng.normal(0,.012))*sr)
 a=source('vsco' if bow else 'vcsl',n)[:min(N-pos,round(sr*d))]
 x=np.arange(len(a))/sr
 if bow:env=(np.minimum(1,x/.77)*np.minimum(1,(len(a)/sr-x)/.87))**1.4
 else:env=(np.minimum(1,x/.004)*np.minimum(1,(len(a)/sr-x)/.58))**1.5
 mix[pos:pos+len(a)]+=a*env[:,None]*g
# 20 bars, a descending answer for the handwritten line
bars=[
(38,45,53,64,69,72),(34,41,50,65,69,74),(41,48,57,64,69,72),(36,43,52,62,67,0),
(38,45,53,65,69,76),(34,41,50,65,69,74),(41,48,57,64,69,72),(40,48,55,62,67,72),
(38,45,53,64,69,77),(34,41,50,65,69,76),(43,50,58,62,65,74),(45,52,55,61,64,72),
(34,41,53,62,69,74),(36,43,52,62,67,0),(0,0,0,0,0,0),(38,45,53,64,69,72),
(34,41,50,65,69,74),(36,43,52,62,67,76),(41,48,57,60,65,72),(41,48,57,64,67,69)]
for j,(lo,f,mid,up,hi,top) in enumerate(bars):
 t=.06+j*3
 key(t,lo,3.64,.48);key(t+.028,mid,3.18,.29)
 key(t+.055,top,3.47,.50)
 if j==19:
  key(t+.12,65,2.8,.29);continue
 key(t+.72,f,2.62,.28);key(t+1.44,up,2.12,.36)
 key(t+1.51,hi,2.37,.38)
 if j in [0,4,8,12,15,16,18]:key(t+2.29,top-2 if j in [4,8] else hi-2,1.63,.29)
 if j in [1,5,9,10,11,17]:key(t+2.21,mid+7,1.96,.21)
 if j in [0,1,2,3,5,6,7,8,9,10,11,12,15,16,17,18]:
  key(t,lo+12,3.78,.25 if j<6 else .35,True)
  key(t+.09,[57,53,52,55,0,57,60,55,57,53,58,57,53,0,0,53,57,55,53][j],3.8,.19,True)
key(43.48,69,3.12,.32)
key(44.28,67,2.87,.22)
key(51.78,72,2.70,.28)
for j in range(2):
 ir=rng.normal(size=int(sr*2.9))*np.exp(-np.arange(int(sr*2.9))/(sr*.49))
 ir[:1530]=0;ir/=np.linalg.norm(ir)
 mix[:,j]+=.29*signal.fftconvolve(mix[:,j],ir)[:N]
mix=signal.sosfilt(signal.butter(2,[44,6900],btype='bandpass',fs=sr,output='sos'),mix,axis=0)
mix/=np.sqrt(np.mean(mix**2))
mix*=np.interp(times,[0,.54,1.7,6,13,19,22,26,34,38,40.5,43.6,45,49,52,54,55,57,58.55,60],[.083,.066,.034,.038,.036,.037,.05,.034,.041,.032,.011,.013,.036,.043,.033,.049,.028,.026,.061,0])[:,None]
mix*=np.minimum(1,(60-times[:,None])/1.24)
sf.write('04_사운드/귀국길.wav',mix,sr,subtype='PCM_24')
# A low pass-by at the head and a distant cabin rumble at the window.
air=np.zeros_like(mix)
for j in range(2):
 a=signal.sosfilt(signal.butter(2,[52,360],btype='bandpass',fs=sr,output='sos'),rng.normal(size=N))
 a/=np.std(a)
 air[:,j]=a*(.019*np.exp(-((times-.86-.26*j)/1.22)**2)+.006*np.exp(-((times-23)/2.25)**2)+.006*np.exp(-((times-50)/2.65)**2))*np.minimum(1,times/.31)
sf.write('04_사운드/기류.wav',air,sr)
