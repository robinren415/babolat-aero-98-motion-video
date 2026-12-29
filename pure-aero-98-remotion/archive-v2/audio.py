import numpy as np, wave
SR=48000;N=SR*51;L=np.zeros(N);R=np.zeros(N);rng=np.random.default_rng(3)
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

for i in range(26):   # slow pad so the bed never stops moving
    t0=i*2.
    if t0>=49:break
    t=T(3.4);e=np.sin(np.pi*np.clip(t/3.4,0,1))**1.4;x=sum(np.sin(2*np.pi*m(n-12)*q*t+j)/k for j,n in enumerate(ch[roots[i%4]]) for q in(.998,1.002) for k in(1,2,3));x=filt(x,120,900+500*np.sin(i))*e;add(x,max(0,t0-.7),.035,-.35);add(np.roll(x,240),max(0,t0-.7),.035,.35)
for i in range(102):
    t=i*.5;full=6<=t<31.5 or 40<=t<49.5;mid=3<=t<6 or 31.5<=t<40
    if full or mid and i%2==0:add(kick(),t,.8)
    if full and i%2==1:add(clap(),t,.28,.1)
    if full or mid:add(hat(),t+.25,.18,.3)
    if full:add(hat(.025),t+.125,.08,-.3);add(hat(.025),t+.375,.10,-.3)
    if full or mid:
        for o,n in((.25,0),(.375,12)):
            if not(mid and o==.375):add(bass(m(roots[int(t//2)%4]+n)),t+o,.30)
        if full and i%4==0:add(stab([m(n) for n in ch[roots[int(t//2)%4]]]),t+.75,.045,.25)
for w in(2.7,5.5,8.9,12.1,14.9,19.5,22.65,26.65,31.5,35.2,40.05,47.35):  # each move breathes in and out around its fastest moment
    add(whoosh(1.5,.5),w-.75,.34,-.35);add(whoosh(1.4,.5),w-.66,.24,.4)
add(kick(),3,1);add(pock(),6,.3);add(pock(),48,.35)
sc=[62,65,67,69,72,74,77,79,81,84,86,89,91,93,96,98]
for i in range(16):add(pluck(m(sc[i]-12)),15.2+i*.075,.18,-.6+i*.08)
for i in range(20):add(pluck(m(sc[i%16]-5)),16.4+i*.06,.12,.6-i*.06)
add(pock(),28,.9);add(pock(),29.5,.9)
for i in range(12):add(pluck(m(sc[i]-12),.4),37.5+i*.06,.12,-.5+i*.09)
t=T(2.4);add(np.sin(2*np.pi*146*t)*np.sin(2*np.pi*6.5*t)*np.exp(-t*1.9),32.2,.15)
t=T(1.5);add(sum(np.sin(2*np.pi*m(n)*t) for n in(50,62,65,69,74))*np.exp(-t*1.9)*np.minimum(1,t*300),49.5,.09);add(kick(),49.5,.8)
x=np.stack([L,R],1);x=np.tanh(x*1.15);x*=.84/np.abs(x).max();x[-SR//2:]*=np.linspace(1,0,SR//2)[:,None]**1.5
w=wave.open('public/audio.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());print('ok',np.sqrt((x**2).mean()))
