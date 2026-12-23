import re,base64,subprocess,numpy as np,wave,os,tempfile
s=open('/home/claude/forged-vanguards/index.html').read();a=s.index('const AUD={');K={}
for m in re.finditer(r'(?<=[{,\s])(\w{1,12}):"((?:@@A:)?[A-Za-z0-9+/=]+|data:audio[^"]+)"',s[a:a+16000000]):
    if m.group(1) in K:continue
    K[m.group(1)]=m.group(2)
print([k for k in K][:140])
R=44100;D=tempfile.mkdtemp()
def load(k):
    v=K[k];raw=open('/home/claude/forged-vanguards/assets/audio/'+v[4:]+'.bin','rb').read() if v[:4]=='@@A:' else base64.b64decode(v.split(',')[-1])
    open(D+'/x','wb').write(raw);return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',D+'/x','-f','f32le','-ac','1','-ar',str(R),'-'],capture_output=True).stdout,np.float32).copy()
def crush(x,hold=5,bits=5):
    p=np.abs(x).max()+1e-9;y=x/p
    n=len(y)//hold*hold;y=np.repeat(y[:n].reshape(-1,hold).mean(1),hold)
    y=np.tanh(2.2*y)/np.tanh(2.2);q=2**(bits-1);y=np.round(y*q)/q
    r=lambda z:np.sqrt((z**2).mean())+1e-9
    y*=r(x)/r(y)*1.05;return y/max(1,np.abs(y).max())
want=[k for k in ['bullet','mg','laser1','flame','elec','rkfire','fire','rkp3','grenade','emp','boom','ghit'] if k in K]
out=[];t=0;g=lambda s:np.zeros(int(R*s),np.float32)
for k in want:
    x=load(k)
    if len(x)<800:continue
    e=np.where(np.abs(x)>.01*np.abs(x).max())[0];x=x[e[0]:e[-1]+1]
    if len(x)>2.2*R:x=x[:int(2.2*R)];x[-4000:]*=np.linspace(1,0,4000)
    x*=.6/np.abs(x).max();c=crush(x);print(k,round(len(x)/R,2),'at',round(t,1));z=[x,g(.35),c,g(.9)];out+=z;t+=sum(map(len,z))/R
y=np.concatenate(out);w=wave.open('/tmp/c.wav','wb');w.setparams((1,2,R,0,'NONE',''));w.writeframes((np.clip(y,-1,1)*32000).astype('<i2').tobytes());w.close()
subprocess.run('ffmpeg -y -v error -i /tmp/c.wav -b:a 192k /mnt/user-data/outputs/game-sounds-arcade.mp3',shell=True);print(t)
