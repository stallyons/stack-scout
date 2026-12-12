# drive a TUI: python3 tui.py SECONDS_BETWEEN "line1" "line2" ... -- cmd args   (special lines: <enter> <down> <wait>)
import pty,os,sys,time,select,re,struct,fcntl,termios
i=sys.argv.index('--'); gap=float(sys.argv[1]); keys=sys.argv[2:i]; cmd=sys.argv[i+1:]
pid,fd=pty.fork()
if pid==0: os.environ['TERM']='xterm-256color'; os.execvp(cmd[0],cmd)
fcntl.ioctl(fd,termios.TIOCSWINSZ,struct.pack('HHHH',50,160,0,0)); out=b''
def pump(t):
    global out
    e=time.time()+t
    while time.time()<e:
        r,_,_=select.select([fd],[],[],.2)
        if r:
            try: d=os.read(fd,65536)
            except OSError: return
            out+=d
            if b'\x1b[6n' in d: os.write(fd,b'\x1b[1;1R')
            if b'\x1b[c' in d: os.write(fd,b'\x1b[?62c')
pump(1)
for k in keys:
    if k.startswith('<until:'):
        w=k[7:-1].encode(); e=time.time()+60; n=len(out)
        while time.time()<e and w not in out: pump(.5)
        pump(2); print('ready',w in out); continue
    m={'<enter>':b'\r','<down>':b'\x1b[B','<esc>':b'\x1b','<wait>':b''}
    try:
        if k in m: os.write(fd,m[k])
        else: os.write(fd,k.encode()); pump(1); os.write(fd,b'\r')
    except OSError: break
    pump(gap)
try: os.kill(pid,9)
except Exception: pass
t=re.sub(rb'\x1b\][^\x07\x1b]*(\x07|\x1b\\)|\x1b\[[0-9;?<>=]*[A-Za-z]|\x1b[=>()][0B]?',b'\n',out).decode('utf8','replace')
seen=set()
for l in re.split(r'[\r\n]+',t):
    l=l.strip()
    if len(l)>3 and l not in seen: seen.add(l); print(l[:220])
