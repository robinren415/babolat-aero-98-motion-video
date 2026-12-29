import numpy as np, wave, json, sys
V='-vertical' if 'vertical' in sys.argv else ''
J=json.load(open(f'src/timing{V}.json'));RT=lambda s:float(np.interp(s,J['story'],J['real']))  # story time -> time in the cut
SR=48000;N=SR*J['dur'];L=np.zeros(N);R=np.zeros(N);rng=np.random.default_rng(3)
def add(x,t,g=1,pan=0):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)];L[i:i+len(x)]+=x*g*np.cos((pan+1)*np.pi/4);R[i:i+len(x)]+=x*g*np.sin((pan+1)*np.pi/4)
T=lambda d:np.arange(int(d*SR))/SR
def filt(x,lo,hi):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/np.sqrt(1+(f/hi)**6)*(1-1/(1+(f/max(lo,1))**4)),len(x))
def kick():t=T(.32);return np.sin(2*np.pi*(48*t+9*(1-np.exp(-t*32))))*np.exp(-t*11)
def hat(d=.05):t=T(d*3);return filt(rng.normal(size=len(t))*np.exp(-t/d*2.2),7000,15000)
def clap():t=T(.22);return filt(rng.normal(size=len(t))*(np.exp(-t*26)+.5*np.exp(-((t-.012)/.004)**2)),900,6500)
def pock():
    t=T(.5);return .9*np.sin(2*np.pi*(410*t+5*(1-np.exp(-t*60))))*np.exp(-t*30)+.6*np.sin(2*np.pi*172*t)*np.exp(-t*17)+.7*filt(rng.normal(size=len(t))*np.exp(-t*90),500,5000)+.16*np.sin(2*np.pi*605*t)*np.exp(-t*9)
def whoosh(d=.8,peak=.55):
    t=T(d);n=rng.normal(size=len(t));e=np.where(t<peak*d,(t/(peak*d))**2.5,np.clip(1-(t-peak*d)/((1-peak)*d),0,1)**2);a=filt(n,250,900);b=filt(n,900,3800);return (a*(1-e*.5)+b*e)*e
def pluck(f,d=.5,b=.994):
    p=int(SR/f);buf=rng.uniform(-1,1,p);buf=(buf+np.roll(buf,1))/2;o=np.empty(int(d*SR))
    for i in range(0,len(o),p):
        m=min(p,len(o)-i);o[i:i+m]=buf[:m];buf=b*(buf+np.roll(buf,1))/2
    return o*np.minimum(1,np.arange(len(o))[::-1]/800)
def bass(f,d=.22):t=T(d);x=sum(np.sin(2*np.pi*f*k*t)/k**1.5 for k in(1,2,3,4));return x*np.exp(-t*6)*np.minimum(1,t*400)*np.minimum(1,(d-t)*120)
def stab(fs,d=.34):
    t=T(d);x=sum(np.sin(2*np.pi*f*q*k*t)/k for f in fs for q in(.997,1.003) for k in(1,2,3,5));return filt(x*np.exp(-t*9)*np.minimum(1,t*500),200,3200)
m=lambda n:440*2**((n-69)/12)
roots=[38,38,41,36];ch={38:[62,65,69,72],41:[60,65,69,72],36:[60,64,67,71]}


E=J['dur'];OUT=32.0
for i in range(E//2+1):   # slow pad so the bed never stops moving
    t0=i*2.
    if t0>=OUT:break
    t=T(3.4);e=np.sin(np.pi*np.clip(t/3.4,0,1))**1.4;x=sum(np.sin(2*np.pi*m(n-12)*q*t+j)/k for j,n in enumerate(ch[roots[i%4]]) for q in(.998,1.002) for k in(1,2,3));x=filt(x,120,900+500*np.sin(i))*e;add(x,max(0,t0-.7),.035,-.35);add(np.roll(x,240),max(0,t0-.7),.035,.35)
arp=[0,2,1,3,2,1,3,2]
for i in range(E*2):
    t=i*.5
    if t>=OUT:break
    thin=20.5<=t<22.5;full=t>=3 and not thin;c=ch[roots[int(t//2)%4]];bs=m(roots[int(t//2)%4])
    if t>=1.5 and (not thin or i%2==0):add(kick(),t,.82)
    if full and i%2==1:add(clap(),t,.3,.1)
    if t>=1.5:
        for k in range(4):add(hat(.05 if k==2 else .022),t+k*.125,(.19 if k==2 else .085)*(1 if full else .6),.3-.2*k)   # sixteenths drive the pace
    if t>=1.5:
        for o,n in((.125,0),(.25,0),(.375,12)):add(bass(bs*2**(n/12),.13),t+o,.26 if full else .16)
    if full:
        for k in range(4):add(pluck(m(c[arp[(i*4+k)%8]]+12),.24,.985),t+k*.125,.055,.5*np.sin(i*4+k))
        if i%4==1:add(stab([m(n) for n in c]),t+.25,.045,.25)
for w in J['moves']:add(whoosh(1.15,.5),w-.575,.12,-.35);add(whoosh(1.05,.5),w-.49,.085,.4)
# every hit below was measured in the simulation: same moment, loudness from its speed, side from its position
def pitch(x,k):return np.interp(np.arange(0,len(x),k),np.arange(len(x)),x)
def tap():t=T(.16);return .8*np.sin(2*np.pi*(250*t+3*(1-np.exp(-t*70))))*np.exp(-t*38)+.35*filt(rng.normal(size=len(t))*np.exp(-t*110),300,2600)
def thud():t=T(.4);return np.sin(2*np.pi*(62*t+4*(1-np.exp(-t*40))))*np.exp(-t*13)+.4*filt(rng.normal(size=len(t))*np.exp(-t*60),150,1800)
last=-1
for h in J['events']:
    g=min(1,h['v']/110)**1.3
    if h['k']=='string' and h['v']>30:add(pitch(pock(),rng.uniform(.94,1.08)),h['t'],.95*g if h['t']<13 else .55*g,np.clip(h['x']/60,-.7,.7))
    elif h['t']-last>.022:add(pitch(tap(),rng.uniform(.8,1.25)),h['t'],.5*g,np.clip(h['x']/60,-.8,.8));last=h['t']
for k,l in enumerate(J['lands']):
    add(thud(),l,.6);fall=2*.42*.34   # first bounce lands this much later
    add(thud(),l+fall,.2)
sc=[62,65,67,69,72,74,77,79,81,84,86,89,91,93,96,98]
for i in range(16):add(pluck(m(sc[i]-12)),RT(15.2+i*.075),.17,-.6+i*.08)
for i in range(20):add(pluck(m(sc[i%16]-5)),RT(16.4+i*.06),.11,.6-i*.06)
add(pock(),RT(28),1);add(pock(),RT(29.5),.85)                                   # the two simulated contacts
for i in range(12):add(pluck(m(sc[i]-12),.4),RT(37.5+i*.06),.12,-.5+i*.09)
t=T(2);add(np.sin(2*np.pi*146*t)*np.sin(2*np.pi*6.5*t)*np.exp(-t*2.2),RT(32.2),.14)
t=T(2);add(sum(np.sin(2*np.pi*m(n)*t) for n in(50,62,65,69,74))*np.exp(-t*1.7)*np.minimum(1,t*300),OUT,.09);add(kick(),OUT,.85)
x=np.stack([L,R],1);x=np.tanh(x*1.15);x*=.84/np.abs(x).max();x[-SR//2:]*=np.linspace(1,0,SR//2)[:,None]**1.5
w=wave.open(f'public/audio{V}.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());print('audio ok',round(float(np.sqrt((x**2).mean())),3))
