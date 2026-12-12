"""A four-phrase piano and glass bell nocturne in D major, 6/8."""
import numpy as np
from scipy.signal import fftconvolve
from scipy.io.wavfile import write
rng=np.random.default_rng(295)
fs=32000
beat=1/3
N=fs*64
mix=np.zeros((N,2))
def note(key,offset,gain,style='piano'):
 f=440*2**((key-69)/12)
 t=np.arange(fs*4)/fs
 wave=0
 if style=='pad':
  for j in [-.004,0,.003]:
   wave+=.42*np.sin(2*np.pi*f*(1+j)*t)
  wave*=np.sin(t*np.pi/4)**2
 elif style=='glass':
  for amp,j in [(1,1),(.28,2.007),(.13,3.02),(.14,4.16)]:
   wave+=amp*np.sin(2*np.pi*f*j*t)*np.exp(-t*j**.5*1.36)
  wave*=1-np.exp(-t*101)
 else:
  for j,amp in enumerate([0,1,.46,.23,.115,.083,.04,.037,.015]):
   if j==0: continue
   p=2*np.pi*f*t*j*(1+.00018*j*j)
   wave+=amp*(np.sin(p)+.42*np.sin(p*1.0017))*np.exp(-t*(.87+.0019*f+.51*(j-1)))
  wave*=(1-np.exp(-t*250))*np.exp(-np.maximum(t-1.9,0)*6)
 pan=np.clip(.47+(key-60)*.012+rng.uniform(-.12,.12),.15,.85)
 start=round((offset*beat+rng.uniform(-.012,.012))*fs)
 mix[np.arange(start,start+len(t))%N]+=gain*wave[:,None]*np.sqrt([1-pan,pan])
chords=[[38,45,54,61,64],[33,45,52,57,61],[35,42,50,57,62],[30,42,49,54,57],[31,43,50,57,59],[38,45,54,57,62],[40,47,55,59,62],[33,45,52,59,61]]
mel=[
[69,0,74,76,0,78],[76,0,0,73,0,69],[71,0,69,66,0,62],[64,66,69,0,0,0],
[67,0,71,74,0,76],[78,0,76,74,0,69],[71,0,67,64,66,67],[69,0,0,0,64,66],
[69,0,74,78,0,81],[80-2,76,73,0,69,0],[74,0,76,78,0,81],[85,0,81,78,0,76],
[74,0,71,67,0,69],[66,0,69,74,0,76],[79,0,78,76,0,71],[73,0,0,0,0,69],
[66,0,69,0,76,74],[73,0,69,64,0,0],[66,0,62,59,0,62],[64,0,69,66,0,0],
[67,69,71,74,0,79],[78,0,74,69,0,66],[67,0,64,62,0,64],[61,0,0,64,0,69],
[74,0,0,76,78,81],[76,0,0,73,0,69],[71,0,74,78,0,76],[73,69,66,0,0,0],
[62,0,67,71,0,74],[69,0,66,62,0,0],[64,0,67,71,0,69],[69,0,0,0,0,0]]
for bar,phrase in enumerate(mel):
 c=chords[bar%8]
 if bar==30:c=chords[6]
 for i,k in enumerate(phrase):
  o=bar*6+i
  if k:
   note(k,o,.66 if i in (0,3) else .49)
   if i==0 and bar%4!=3:note(k+12,o+.07,.148,'glass')
  if i==0 or bar<30:note(c[[0,1,2,4,3,2][i]],o,.34 if i==0 else .195)
  if i==0:
   for k in c[1:4]:note(k,o,.078,'pad')
for i in range(2):
 reverb=rng.normal(size=fs*3)*np.exp(-np.arange(fs*3)*2.7/fs)
 reverb[:900]=0
 wet=fftconvolve(mix[:,i],reverb/(reverb@reverb)**.5)
 wet[:len(wet)-N]+=wet[N:]
 mix[:,i]+=.37*wet[:N]+.103*np.roll(mix[:,1-i],int(fs*.5))
mix=np.tanh(mix*.57);mix*=.91/np.max(np.abs(mix))
write('bloom.wav',fs,(mix*32767).astype('int16'))
