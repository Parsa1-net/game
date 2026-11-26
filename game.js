const $=i=>document.getElementById(i),T=THREE;
const show=i=>{document.querySelectorAll('.pn').forEach(e=>e.classList.toggle('on',e.id==i));$('hud').classList.toggle('on',i=='hud')};

/* ===== حساب کاربری (ذخیره در مرورگر) ===== */
const US=()=>JSON.parse(localStorage.px_users||'{}'),sv=u=>localStorage.px_users=JSON.stringify(u);
let me=localStorage.px_me||null;
const hs=async s=>crypto.subtle?[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('px'+s)))].map(x=>x.toString(16).padStart(2,'0')).join(''):'x'+btoa(unescape(encodeURIComponent(s)));
async function auth(reg){
  const n=$('u').value.trim(),p=$('pw').value;
  if(n.length<3||p.length<4)return $('am').textContent='نام کاربری حداقل ۳ و رمز حداقل ۴ حرف باشد';
  const u=US(),h=await hs(n+p);
  if(reg){if(u[n])return $('am').textContent='این نام کاربری قبلاً گرفته شده';u[n]={h,w:0,b:0,g:0};sv(u)}
  else if(!u[n]||u[n].h!=h)return $('am').textContent='نام کاربری یا رمز عبور اشتباه است';
  me=n;localStorage.px_me=n;lobbyUI();
}
$('li').onclick=()=>auth(0);$('su').onclick=()=>auth(1);
$('lo').onclick=()=>{localStorage.removeItem('px_me');location.href=location.href};
const RM=new URLSearchParams(location.search).get('room');
function lobbyUI(){
  const u=US()[me];$('hi').textContent='سلام '+me+' 👋';
  $('st').textContent=`بازی: ${u.g} · برد: ${u.w} · بهترین امتیاز: ${u.b}`;show('lobby');
  if(RM&&!peer){$('lm').textContent='در حال اتصال به اتاق...';join(RM)}
}

/* ===== شبکه (WebRTC با PeerJS) ===== */
let peer,conn,isHost=false,oppName='حریف',run=false;
const net=m=>{try{conn&&conn.open&&conn.send(m)}catch(e){}};
function mkPeer(id){peer=new Peer(id);peer.on('error',e=>{$('lm').textContent='خطای اتصال: '+e.type})}
$('mk').onclick=()=>{
  if(peer)return;isHost=true;mkPeer('pxs'+Math.random().toString(36).slice(2,8));
  peer.on('open',id=>{$('lk').value=location.origin+location.pathname+'?room='+id;$('lk').style.display=$('cp').style.display='';$('lm').textContent='لینک را برای دوستت بفرست؛ منتظر ورود او هستیم...'});
  peer.on('connection',c=>{if(conn)return c.close();setup(c)});
};
function join(id){id=id.trim().split('room=').pop();isHost=false;mkPeer();peer.on('open',()=>setup(peer.connect(id,{reliable:true})))}
$('jn').onclick=()=>{if(!peer&&$('jc').value)join($('jc').value)};
$('cp').onclick=()=>{navigator.clipboard.writeText($('lk').value);$('lm').textContent='لینک کپی شد'};
function setup(c){
  conn=c;
  c.on('open',()=>{$('lm').textContent='متصل شد!';net({t:'hello',n:me})});
  c.on('data',onData);
  c.on('close',()=>{if(run)finish(1);else $('lm').textContent='ارتباط قطع شد'});
}
function onData(d){
  switch(d.t){
    case'hello':oppName=d.n;if(isHost&&!run){net({t:'start'});begin()}break;
    case'start':if(!run)begin();break;
    case'p':O.tx=d.x;O.ty=d.y;O.tz=d.z;O.yaw=d.a;O.dead=d.D;E.visible=!d.D;break;
    case'sh':{const dist=Math.hypot(d.a[0]-P.x,d.a[2]-P.z);snd(d.w,Math.max(.15,1-dist/40));d.b.forEach(b=>tracer(new T.Vector3(...d.a),new T.Vector3(...b)));break}
    case'hit':hurt(d.d);break;
    case'boom':boom(d.i,false);break;
    case'kill':S.me++;break;
  }
}

/* ===== جهان بلوکی ===== */
const N=40;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(1234),H=[],sp=[[3,3],[N-4,N-4],[3,N-4],[N-4,3]],far=(a,b,d)=>sp.every(s=>Math.hypot(s[0]-a,s[1]-b)>d);
for(let i=0;i<N;i++){H[i]=[];for(let j=0;j<N;j++){let h=0;if(i==0||j==0||i==N-1||j==N-1)h=4;else if(R()<.06&&far(i,j,5))h=1+(R()*3|0);H[i][j]=h}}
for(let k=0;k<9;k++){let x=4+R()*30|0,z=4+R()*30|0,dx=R()<.5,l=3+R()*4|0,h=1+(R()*2|0);for(let q=0;q<l;q++){const a=x+(dx?q:0),b=z+(dx?0:q);if(a<N-1&&b<N-1&&far(a,b,5))H[a][b]=h}}
const BP=[];while(BP.length<8){const i=3+R()*34|0,j=3+R()*34|0;if(!H[i][j]&&far(i,j,6))BP.push([i+.5,j+.5])}
const gh=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);return i<0||j<0||i>=N||j>=N?9:H[i][j]};

const sc=new T.Scene();sc.background=new T.Color(0x87ceeb);sc.fog=new T.Fog(0x87ceeb,25,70);
const cam=new T.PerspectiveCamera(75,1,.05,100);cam.rotation.order='YXZ';sc.add(cam);
sc.add(new T.AmbientLight(0xffffff,.75));const dl=new T.DirectionalLight(0xffffff,.6);dl.position.set(20,40,10);sc.add(dl);
const rd=new T.WebGLRenderer({antialias:false});rd.setPixelRatio(.5);document.body.prepend(rd.domElement);
function resize(){rd.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;resize();

function tex(c,n=16,rep){
  const k=document.createElement('canvas');k.width=k.height=n;const x=k.getContext('2d');
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const f=(Math.random()-.5)*48;x.fillStyle=`rgb(${c.map(v=>Math.max(0,Math.min(255,v+f|0)))})`;x.fillRect(i,j,1,1)}
  const t=new T.CanvasTexture(k);t.magFilter=t.minFilter=T.NearestFilter;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep)}return t;
}
const mat=(c,n,rep)=>new T.MeshLambertMaterial({map:tex(c,n,rep)});
const BG=new T.BoxGeometry(1,1,1),mWall=mat([125,125,135]),mBlk=mat([150,100,60]);
const gnd=new T.Mesh(new T.PlaneGeometry(N,N),mat([80,160,70],16,N));gnd.rotation.x=-Math.PI/2;gnd.position.set(N/2,0,N/2);sc.add(gnd);
const B=[];
for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let y=0;y<H[i][j];y++){const m=new T.Mesh(BG,H[i][j]==4&&(i==0||j==0||i==N-1||j==N-1)?mWall:mBlk);m.position.set(i+.5,y+.5,j+.5);m.userData.k='w';sc.add(m);B.push(m)}
// بشکه‌های بمب
const BM=BP.map((p,i)=>{const m=new T.Mesh(new T.BoxGeometry(.8,.9,.8),mat([200,40,40],8));m.position.set(p[0],.45,p[1]);m.userData={k:'b',i};sc.add(m);return m});
// حریف
const E=new T.Group();E.visible=false;sc.add(E);
function bx(w,h,d,c,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c,8));m.position.set(x,y,z);m.userData.k='e';E.add(m)}
bx(.5,.5,.5,[224,172,130],0,1.55,0);bx(.55,.75,.3,[40,90,220],0,.95,0);bx(.2,.6,.2,[40,40,120],-.14,.3,0);bx(.2,.6,.2,[40,40,120],.14,.3,0);bx(.1,.1,.5,[30,30,30],.35,1.1,-.25);
const O={tx:0,ty:0,tz:0,yaw:0,dead:false};

/* ===== سلاح‌ها ===== */
const W=[{n:'تپانچه',d:20,r:.35,p:1,s:.01,l:.7},{n:'مسلسل',d:9,r:.09,p:1,s:.04,l:1},{n:'شاتگان',d:8,r:.85,p:7,s:.16,l:1.2},{n:'اسنایپر',d:70,r:1.3,p:1,s:0,l:1.6}];
const gun=new T.Mesh(new T.BoxGeometry(.12,.14,.6),new T.MeshLambertMaterial({color:0x333333}));gun.position.set(.3,-.28,-.55);cam.add(gun);
function setW(n){P.w=n;gun.scale.z=W[n].l;$('wl').innerHTML=W.map((w,i)=>`<span class="${i==n?'a':''}">${i+1} ${w.n}</span>`).join('')}

/* ===== صدا ===== */
let AC;
function snd(w,v=1){
  AC=AC||new AudioContext();const d=[.12,.08,.25,.4,.9][w],len=AC.sampleRate*d|0,b=AC.createBuffer(1,len,AC.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<len;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/len,w==4?1.5:3);
  const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=[2500,3500,1500,1000,350][w];g.gain.value=.6*v;
  s.connect(f);f.connect(g);g.connect(AC.destination);s.start();
}

/* ===== بازیکن ===== */
const P={x:0,y:0,z:0,vy:0,yaw:0,pitch:0,hp:100,dead:false,inv:0,w:0,respawn:0},S={me:0,op:0};
let K={},md=0,nextFire=0,recoil=0,endAt=0,lastNet=0,msgT=0;
const RC=new T.Raycaster(),PG=new T.BoxGeometry(.18,.18,.18),PT=[];
const free=(x,z)=>[[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]].every(([a,b])=>gh(x+a,z+b)<=P.y+.5);
function spawn(s){
  P.x=s[0]+.5;P.z=s[1]+.5;P.y=0;P.vy=0;P.hp=100;P.dead=false;P.inv=2;
  P.yaw=Math.atan2(-(N/2-P.x),-(N/2-P.z));P.pitch=0;
}
function begin(){
  run=true;show('hud');S.me=S.op=0;endAt=performance.now()+120000;E.visible=true;
  spawn(sp[isHost?0:1]);setW(0);
}
function say(t){$('ms').textContent=t;msgT=1.5}
function hurt(d){
  if(!run||P.dead||P.inv>0)return;P.hp-=d;$('fl').style.opacity=.5;setTimeout(()=>$('fl').style.opacity=0,120);
  if(P.hp<=0){P.hp=0;P.dead=true;P.respawn=3;S.op++;net({t:'kill'})}
}
function tracer(a,b){
  const l=new T.Line(new T.BufferGeometry().setFromPoints([a.clone().add(new T.Vector3(0,-.15,0)),b]),new T.LineBasicMaterial({color:0xffe066}));
  sc.add(l);setTimeout(()=>{sc.remove(l);l.geometry.dispose()},70);
}
function fx(p){
  for(let i=0;i<24;i++){const m=new T.Mesh(PG,new T.MeshBasicMaterial({color:[0xff6a00,0xffd000,0x444444][i%3]}));m.position.copy(p);m.v=new T.Vector3(Math.random()-.5,Math.random()*.9,Math.random()-.5).multiplyScalar(9);m.l=.8;sc.add(m);PT.push(m)}
}
function boom(i,mine){
  const m=BM[i];if(!m.visible)return;m.visible=false;snd(4);fx(m.position);setTimeout(()=>m.visible=true,12000);
  if(mine)net({t:'boom',i});
  const d=Math.hypot(P.x-m.position.x,P.y+.9-m.position.y,P.z-m.position.z);if(d<4.5)hurt(90*(1-d/4.5)+10);
}
function shoot(now){
  const w=W[P.w];nextFire=now+w.r*1000;snd(P.w);recoil=1;
  const o=cam.getWorldPosition(new T.Vector3()),ends=[];let dmg=0;
  for(let p=0;p<w.p;p++){
    const d=new T.Vector3((Math.random()-.5)*w.s,(Math.random()-.5)*w.s,-1).normalize().applyQuaternion(cam.quaternion);
    RC.set(o,d);RC.far=60;
    const tg=[...B,...BM.filter(m=>m.visible)];if(!O.dead)tg.push(...E.children);
    const h=RC.intersectObjects(tg,false)[0],e=h?h.point:o.clone().addScaledVector(d,60);
    if(h){const u=h.object.userData;if(u.k=='e')dmg+=w.d;else if(u.k=='b')boom(u.i,true)}
    tracer(o,e);ends.push(e.toArray());
  }
  net({t:'sh',w:P.w,a:o.toArray(),b:ends});
  if(dmg){net({t:'hit',d:dmg});say('🎯 ضربه!')}
}
function finish(dc){
  if(!run)return;run=false;document.exitPointerLock&&document.exitPointerLock();
  const u=US(),r=u[me],win=dc||S.me>S.op,draw=!dc&&S.me==S.op;
  r.g++;if(win)r.w++;r.b=Math.max(r.b,S.me);sv(u);
  $('er').textContent=dc?'حریف خارج شد — تو بردی!':win?'🏆 بردی!':draw?'مساوی شد':'باختی';
  $('es').textContent=`${me} ${S.me} : ${S.op} ${oppName}`;show('end');
}

/* ===== ورودی ===== */
onkeydown=e=>{
  if(!run)return;K[e.code]=1;
  if(e.code.startsWith('Digit')){const n=+e.code.slice(5)-1;if(n>=0&&n<4)setW(n)}
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
};
onkeyup=e=>K[e.code]=0;onblur=()=>K={};
onmousedown=e=>{if(run&&e.target==rd.domElement){md=1;rd.domElement.requestPointerLock&&rd.domElement.requestPointerLock()}};onmouseup=()=>md=0;
onmousemove=e=>{if(document.pointerLockElement){P.yaw-=e.movementX*.0025;P.pitch=Math.max(-1.4,Math.min(1.4,P.pitch-e.movementY*.0025))}};

/* ===== حلقه بازی ===== */
function upd(dt,now){
  if(K.ArrowLeft)P.yaw+=2.2*dt;if(K.ArrowRight)P.yaw-=2.2*dt;
  if(K.ArrowUp)P.pitch=Math.min(1.4,P.pitch+1.6*dt);if(K.ArrowDown)P.pitch=Math.max(-1.4,P.pitch-1.6*dt);
  if(P.inv>0)P.inv-=dt;
  if(P.dead){P.respawn-=dt;say(`حذف شدی! بازگشت تا ${Math.ceil(P.respawn)} ثانیه`);msgT=1;
    if(P.respawn<=0){const s=sp.slice().sort((a,b)=>Math.hypot(b[0]-O.tx,b[1]-O.tz)-Math.hypot(a[0]-O.tx,a[1]-O.tz))[0];spawn(s)}}
  else{
    const f=(K.KeyW?1:0)-(K.KeyS?1:0),s=(K.KeyD?1:0)-(K.KeyA?1:0);
    if(f||s){const k=5.2*dt/Math.hypot(f,s),sn=Math.sin(P.yaw),cs=Math.cos(P.yaw),dx=(-sn*f+cs*s)*k,dz=(-cs*f-sn*s)*k;
      if(free(P.x+dx,P.z))P.x+=dx;if(free(P.x,P.z+dz))P.z+=dz}
    if(K.Space&&P.y<=gh(P.x,P.z)+.01)P.vy=8;
    P.vy-=22*dt;P.y+=P.vy*dt;const g=gh(P.x,P.z);if(P.y<=g){P.y=g;P.vy=0}
    if((K.KeyF||K.Enter||md)&&now>=nextFire)shoot(now);
  }
  cam.position.set(P.x,P.y+1.6,P.z);cam.rotation.set(P.pitch,P.yaw,0);
  recoil=Math.max(0,recoil-dt*8);gun.position.z=-.55+recoil*.1;gun.visible=!P.dead;
  // حریف
  const k=Math.min(1,dt*15);E.position.x+=(O.tx-E.position.x)*k;E.position.y+=(O.ty-E.position.y)*k;E.position.z+=(O.tz-E.position.z)*k;E.rotation.y=O.yaw;
  // ذرات
  for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.position.addScaledVector(p.v,dt);p.v.y-=15*dt;p.l-=dt;p.scale.setScalar(Math.max(.01,p.l));if(p.l<=0){sc.remove(p);p.material.dispose();PT.splice(i,1)}}
  // شبکه
  if(now-lastNet>66){lastNet=now;net({t:'p',x:P.x,y:P.y,z:P.z,a:P.yaw,D:P.dead})}
  // HUD
  const rem=Math.max(0,(endAt-now)/1000|0);
  $('top').textContent=`${me} ${S.me}   ⏱ ${rem/60|0}:${String(rem%60).padStart(2,'0')}   ${S.op} ${oppName}`;
  $('hf').style.width=P.hp+'%';
  if(msgT>0){msgT-=dt;if(msgT<=0)$('ms').textContent=''}
  if(now>=endAt)finish(0);
}
let last=performance.now();
(function loop(){
  requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
  if(run)upd(dt,now);else{cam.position.set(N/2+Math.sin(now/4000)*14,12,N/2+Math.cos(now/4000)*14);cam.lookAt(N/2,1,N/2)}
  rd.render(sc,cam);
})();
if(me&&US()[me])lobbyUI();
