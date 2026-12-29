import numpy as np, wave
SR=48000;N=SR*56;L=np.zeros(N);R=np.zeros(N);rng=np.random.default_rng(3)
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
# drums and bass by section: sparse intro, full groove after the hit, thin under NF2 and the balance beat
B=np.zeros(N)
for i in range(int(56*2)):
    t=i*.5;full=(4<=t<33) or (43<=t<54);mid=33<=t<43
    if (full and True) or (mid and i%2==0):add(kick(),t,.85)
    if full and i%2==1:add(clap(),t,.34,.1)
    if full or mid:
        add(hat(),t+.25,.22,.3)
        if full:add(hat(.025),t+.125,.09,-.3);add(hat(.025),t+.375,.11,-.3)
    if full or mid:
        r=roots[int(t//2)%4]
        for o,n in((.0,0),(.25,0),(.375,12)):
            if o==0 and full:continue
            if mid and o==.375:continue
            add(bass(m(r+n)),t+o,.33)
        if i%4==0:add(stab([m(n) for n in ch[r]]),t+.0,.055,-.2);add(stab([m(n) for n in ch[r]]),t+.75,.045,.25)
t=T(2);add(filt(rng.normal(size=len(t))*(t/2)**3,400,2500),0,.10)            # riser into the hit
add(whoosh(.7,.93),1.36,.6,.5)
add(pock(),2,1);add(kick(),2,1);add(whoosh(.9,.3),3.25,.35,-.4)
for w in(8,14,19,23,28,33,37,43,51):add(whoosh(),w-.45,.36,rng.uniform(-.4,.4))
for h in(4.25,8.5,51.5):add(pock(),h if h!=51.5 else 51.5,.35)
sc=[62,65,67,69,72,74,77,79,81,84,86,89,91,93,96,98]
for i in range(16):add(pluck(m(sc[i]-12)),14.5+i*.09,.20,-.6+i*.08)
for i in range(20):add(pluck(m(sc[i%16]-5)),16+i*.08,.13,.6-i*.06)
add(pock(),29,.8);add(pock(),31,.8)
for i in range(12):add(pluck(m(sc[i]-12),.4),40+i*.06,.13,-.5+i*.09)
t=T(2.4);add(np.sin(2*np.pi*146*t)*np.sin(2*np.pi*13/2*t)*np.exp(-t*1.9),33.9,.16)  # hum that dies away
t=T(2.2);add(sum(np.sin(2*np.pi*m(n)*t) for n in(50,62,65,69,74))*np.exp(-t*1.7)*np.minimum(1,t*300),54,.09);add(kick(),54,.8)
x=np.stack([L,R],1);x=np.tanh(x*1.15);x*=.84/np.abs(x).max();x[-SR//4:]*=np.linspace(1,0,SR//4)[:,None]
w=wave.open('audio.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());print('ok',np.sqrt((x**2).mean()))
