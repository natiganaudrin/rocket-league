import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const $=id=>document.getElementById(id),screens=['menu','play','garage','training','profile','settings','game'];
function show(n){screens.forEach(s=>$(s).classList.toggle('hidden',s!==n))}
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>show(b.dataset.page));document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>show('menu'));
$('playBtn').onclick=()=>show('play');let playlist=1;
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{playlist=+b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>x.classList.toggle('selected',x===b))});
const save=(k,v)=>localStorage.setItem('tl_'+k,JSON.stringify(v)),load=(k,d)=>{try{return JSON.parse(localStorage.getItem('tl_'+k))??d}catch{return d}};
let profile=load('profile',{name:'PLAYER',games:0,goals:0,wins:0,color:'#12a9e8',boost:'#38dcff',wheel:'sport'});
function renderProfile(){$('profileName').textContent=profile.name;$('nameInput').value=profile.name;$('gamesPlayed').textContent=profile.games;$('goalsScored').textContent=profile.goals;$('winsCount').textContent=profile.wins}
$('editProfile').onclick=()=>show('profile');$('saveProfile').onclick=()=>{profile.name=$('nameInput').value.trim().slice(0,16)||'PLAYER';save('profile',profile);renderProfile();show('menu')};renderProfile();
let carColor=profile.color,boostColor=profile.boost;
$('carColor').value=carColor;$('boostColor').value=boostColor;$('wheelStyle').value=profile.wheel;
$('carColor').onchange=e=>{carColor=e.target.value;document.querySelector('.car-body').style.background=carColor};
$('boostColor').onchange=e=>boostColor=e.target.value;
$('wheelStyle').onchange=e=>document.querySelectorAll('.wheel').forEach(w=>w.style.borderColor=e.target.value==='gold'?'#d8ae48':e.target.value==='dark'?'#202832':'#647c8b');
$('saveGarage').onclick=()=>{profile.color=carColor;profile.boost=boostColor;profile.wheel=$('wheelStyle').value;save('profile',profile);show('menu')};
$('startTraining').onclick=()=>startGame('training','bots',$('trainingArena').value);
$('startMatch').onclick=()=>startGame('match',$('opponents').value,$('arena').value);
$('leaveMatch').onclick=()=>{if(matchType==='match'&&remaining<295){profile.games++;if(blueScore>orangeScore)profile.wins++;profile.goals+=blueScore;save('profile',profile);renderProfile()}stopGame();show('menu')};
let renderer,scene,camera,clock,raf,car,ball,ballVel,carVel,boost=100,yaw=Math.PI,vertical=0,grounded=true,jumpCount=0,airPitch=0,airRoll=0;
let blueScore=0,orangeScore=0,remaining=300,matchType='match',botCars=[],remoteCars=new Map(),socket=null,online=false,goalPause=0,arenaName='stadium',demolitionTimer=0;
const keys={};window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(!keys[k]&&k===' '&&jumpCount===1&&!grounded)keys.doubleTap=true;keys[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(k==='r'&&car){car.position.set(0,0,7);carVel.set(0,0,0);vertical=0}});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function mat(c,r=.6,m=0){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
function box(w,h,d,m,x,y,z,parent=scene){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function buildCar(color){const g=new THREE.Group(),paint=mat(color,.3,.28),glass=new THREE.MeshStandardMaterial({color:0x9bdff6,roughness:.18,transparent:true,opacity:.58}),rubber=mat(0x10151c,.85),rim=mat(0x8fa9b8,.3,.75);
box(1.85,.55,3.05,paint,0,.62,0,g);box(1.35,.62,1.45,glass,0,1.15,-.12,g);
for(const x of [-.98,.98])for(const z of [-.94,.94]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.25,18),rubber);w.rotation.z=Math.PI/2;w.position.set(x,.36,z);g.add(w);let r=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.26,16),rim);r.rotation.z=Math.PI/2;r.position.copy(w.position);g.add(r)}
box(1.55,.12,.25,mat(0x07121b),0,.42,1.45,g);const flame=new THREE.Mesh(new THREE.ConeGeometry(.24,1.1,12),new THREE.MeshBasicMaterial({color:boostColor,transparent:true,opacity:.85}));flame.rotation.x=-Math.PI/2;flame.position.set(0,.62,-1.9);flame.visible=false;g.add(flame);g.userData.flame=flame;return g}
function arena(){
scene=new THREE.Scene();let sky=arenaName==='urban'?0x566b88:arenaName==='mannfield'?0xa0b9a2:0x82b9d4;scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,55,120);
scene.add(new THREE.HemisphereLight(0xeaf8ff,0x34506b,1.8));const sun=new THREE.DirectionalLight(0xffffff,2.1);sun.position.set(-20,35,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;scene.add(sun);
let turf=mat(arenaName==='mannfield'?0x4f8051:arenaName==='urban'?0x315b68:0x267d58),wall=mat(arenaName==='urban'?0x273b50:0x19364b),white=mat(0xeaf6f6),blue=mat(0x159bd2,.35,.15),orange=mat(0xf0782b,.35,.15);
box(42,.6,24,turf,0,-.35,0);box(42,2,.5,wall,0,1,-12);box(42,2,.5,wall,0,1,12);
for(const x of [-21,21]){box(.5,2,7.3,wall,x,1,-8.35);box(.5,2,7.3,wall,x,1,8.35);box(.5,4,.5,x<0?blue:orange,x,2,0);box(.5,.5,9,x<0?blue:orange,x,4,0);box(4,.12,9,x<0?blue:orange,x<0?-23:23,.04,0)}
const mark=(w,d,x,z)=>box(w,.025,d,white,x,.015,z);mark(.1,24,0,0);mark(42,.1,0,0);
const ring=new THREE.Mesh(new THREE.RingGeometry(3.9,4,.035,96),white);ring.rotation.x=-Math.PI/2;ring.position.y=.02;scene.add(ring);
for(let i=-1;i<=1;i++)mark(.06,24,i*10,0);
// Curved-looking corner transitions and ceiling collision surfaces are represented by boundary geometry.
for(const x of [-20.7,20.7])for(const z of [-11.7,11.7]){let c=new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,2,24,1,true,0,Math.PI/2),wall);c.position.set(x,1,z);scene.add(c)}
const pads=[];for(const [x,z,big] of [[-15,-8,false],[-15,8,false],[-8,0,false],[0,-9,false],[0,9,false],[8,0,false],[15,-8,false],[15,8,false],[-19,0,true],[19,0,true]]){let p=new THREE.Mesh(new THREE.CylinderGeometry(big?.9:.48,big?.9:.48,.1,24),new THREE.MeshStandardMaterial({color:0xf5c84a,emissive:0x7d4d08,emissiveIntensity:.7}));p.position.set(x,.08,z);scene.add(p);p.userData={x,z,big,value:big?100:12,cool:0};pads.push(p)}scene.userData.pads=pads;
const roof=box(42,.35,24,mat(0x142c3c),0,13,0);roof.visible=false;scene.userData.roof=roof;
const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat(0x426b80));floor.rotation.x=-Math.PI/2;floor.position.y=-.72;scene.add(floor)}
function init(){const host=$('viewport');host.innerHTML='';renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;host.appendChild(renderer.domElement);camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,180);clock=new THREE.Clock()}
function startGame(type,opponent,whichArena){stopGame();matchType=type;online=opponent==='online'&&type==='match';arenaName=whichArena||'stadium';$('matchLabel').textContent=type==='training'?'ENTRAÎNEMENT LIBRE':`SOCCAR · ${playlist}v${playlist}`;$('game').classList.remove('hidden');screens.filter(s=>s!=='game').forEach(s=>$(s).classList.add('hidden'));init();arena();car=buildCar(carColor);scene.add(car);car.position.set(0,0,7);carVel=new THREE.Vector3();yaw=Math.PI;vertical=0;grounded=true;jumpCount=0;boost=100;ball=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),mat(0xf3f5f7,.25,.12));ball.castShadow=true;scene.add(ball);ball.position.set(0,1,0);ballVel=new THREE.Vector3();blueScore=orangeScore=0;remaining=type==='training'?0:300;goalPause=0;botCars=[];
if(type==='match'&&!online){for(let i=0;i<playlist;i++){let b=buildCar(i===0?0xf0782b:0xf3a04d);scene.add(b);b.position.set(i?3:0,0,-7-i*2);botCars.push({mesh:b,vel:new THREE.Vector3(),yaw:0,index:i,role:i===0?'attacker':'defender',demo:0})}}
if(online)connectOnline();$('queueStatus').textContent=online?'Recherche / connexion au serveur…':'';updateHud();animate()}
function stopGame(){if(raf)cancelAnimationFrame(raf);raf=null;if(socket){socket.disconnect();socket=null}remoteCars.clear();if(renderer){renderer.dispose();renderer=null}}
function connectOnline(){if(typeof io==='undefined'){$('queueStatus').textContent='Socket.IO absent : déploie le serveur Node fourni.';return}socket=io({transports:['websocket','polling']});socket.on('connect',()=>{socket.emit('join',{mode:playlist,name:profile.name,color:carColor});$('serverStatus').textContent='● CONNECTÉ AU SERVEUR';$('queueStatus').textContent='Connecté · en attente de joueurs…'});socket.on('joined',d=>$('queueStatus').textContent=`Salon ${d.room} · ${d.players} joueur(s)`);socket.on('connect_error',()=>{$('queueStatus').textContent='Serveur inaccessible. Vérifie son URL et son déploiement.'});socket.on('state',d=>{if(d.ball){ball.position.set(d.ball.x,d.ball.y,d.ball.z);ballVel.set(d.ball.vx,d.ball.vy,d.ball.vz)}for(const p of d.players||[]){if(p.id===socket.id)continue;let r=remoteCars.get(p.id);if(!r){r=buildCar(p.color||0xf0782b);scene.add(r);remoteCars.set(p.id,r)}r.position.lerp(new THREE.Vector3(p.x,p.y,p.z),.7);r.rotation.y=p.yaw}});socket.on('match',d=>{$('queueStatus').textContent=`Match trouvé · ${d.players} joueurs`})}
function updateHud(){$('blueScore').textContent=blueScore;$('orangeScore').textContent=orangeScore;$('boostNumber').textContent=Math.round(boost);$('boostFill').style.width=boost+'%';$('clock').textContent=matchType==='training'?'∞':`${Math.floor(remaining/60)}:${String(Math.floor(remaining%60)).padStart(2,'0')}`}
function announce(t){$('goalText').textContent=t;$('goalText').style.opacity=1;goalPause=1.6}
function kickoff(){car.position.set(0,0,7);carVel.set(0,0,0);yaw=Math.PI;vertical=0;ball.position.set(0,1,0);ballVel.set(0,0,0);botCars.forEach((b,i)=>{b.mesh.position.set(i?3:0,0,-7-i*2);b.vel.set(0,0,0)})}
function goal(team){if(goalPause>0)return;if(team==='blue')blueScore++;else orangeScore++;updateHud();announce('GOAL !');}
function update(dt){if(goalPause>0){goalPause-=dt;if(goalPause<=0){$('goalText').style.opacity=0;kickoff()}return}
if(matchType==='match'){remaining=Math.max(0,remaining-dt);if(remaining===0){announce(blueScore===orangeScore?'ÉGALITÉ !':blueScore>orangeScore?'VICTOIRE !':'MATCH TERMINÉ');matchType='finished';profile.games++;profile.goals+=blueScore;if(blueScore>orangeScore)profile.wins++;save('profile',profile);renderProfile();return}}
const fwd=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),forward=keys.z||keys.arrowup||keys.w,back=keys.s||keys.arrowdown,left=keys.q||keys.arrowleft||keys.a,right=keys.d||keys.arrowright,speed=carVel.length(),sens=+$('sensitivity').value,drifting=keys.control||keys.ctrl;
if(left)yaw+=2.5*sens*dt*(speed>.5?Math.sign(carVel.dot(fwd)||1):1);if(right)yaw-=2.5*sens*dt*(speed>.5?Math.sign(carVel.dot(fwd)||1):1);
if(forward)carVel.addScaledVector(fwd,32*dt);if(back)carVel.addScaledVector(fwd,-19*dt);
const boosting=keys.shift&&boost>0&&speed>.5;if(boosting){carVel.addScaledVector(fwd,48*dt);boost=Math.max(0,boost-34*dt);car.userData.flame.visible=true}else car.userData.flame.visible=false;if(matchType==='training')boost=Math.min(100,boost+24*dt);else if(!boosting)boost=Math.min(100,boost+8*dt);
carVel.multiplyScalar(Math.pow(drifting?.975:.988,dt*60));if(carVel.length()>28)carVel.setLength(28);car.position.addScaledVector(carVel,dt);
car.position.x=THREE.MathUtils.clamp(car.position.x,-19.2,19.2);car.position.z=THREE.MathUtils.clamp(car.position.z,-10.2,10.2);if(Math.abs(car.position.x)>19.1)carVel.x*=-.25;if(Math.abs(car.position.z)>10.1)carVel.z*=-.3;
// Jump and directional flips: second jump gives a forward/back/side impulse based on held direction.
if(keys[' ']&&grounded){vertical=10;jumpCount=1;grounded=false;keys[' ']=false}
else if(keys[' ']&&!grounded&&jumpCount===1){vertical=8;jumpCount=2;let side=(right?1:0)-(left?1:0),long=(forward?1:0)-(back?1:0);let flipDir=new THREE.Vector3(Math.sin(yaw)*long+Math.cos(yaw)*side,0,Math.cos(yaw)*long-Math.sin(yaw)*side);if(flipDir.lengthSq()<.1)flipDir.set(Math.sin(yaw),0,Math.cos(yaw));carVel.addScaledVector(flipDir.normalize(),13);airPitch=long?-.85:0;airRoll=side?side*.9:0;keys[' ']=false}
vertical-=24*dt;car.position.y+=vertical*dt;
const nearWall=Math.abs(car.position.x)>18.8||Math.abs(car.position.z)>9.8;
if(nearWall&&car.position.y<5&&speed>5){car.position.y=Math.max(.15,car.position.y);vertical=Math.max(vertical,0);grounded=false}
if(car.position.y<0){car.position.y=0;vertical=0;grounded=true;jumpCount=0;airPitch=airRoll=0}
car.rotation.set(grounded?0:airPitch,yaw,drifting?(left?.15:right?-.15:0)+airRoll:airRoll);
// Ball gravity, bounces and car hit
ballVel.y-=17*dt;ball.position.addScaledVector(ballVel,dt);if(ball.position.y<1){ball.position.y=1;ballVel.y=Math.abs(ballVel.y)*.68;if(Math.abs(ballVel.y)<.8)ballVel.y=0}
if(Math.abs(ball.position.z)>10.8){ball.position.z=Math.sign(ball.position.z)*10.8;ballVel.z*=-.72}
if(Math.abs(ball.position.x)>20.3){if(Math.abs(ball.position.z)<4.4&&ball.position.y<4.2)goal(ball.position.x>0?'blue':'orange');else{ball.position.x=Math.sign(ball.position.x)*20.3;ballVel.x*=-.7}}
const ccenter=car.position.clone().add(new THREE.Vector3(0,.72,0)),delta=ball.position.clone().sub(ccenter),dist=delta.length();
if(dist<2){const n=delta.normalize();const impact=Math.max(3,3-ballVel.clone().sub(carVel).dot(n));ballVel.addScaledVector(n,impact);ball.position.addScaledVector(n,2-dist);ballVel.y+=Math.max(0,speed*.16)}
// Bot tactics: one attacker pressures the ball, one defender shades the goal; high ball triggers a jump attempt.
botCars.forEach((b,i)=>{const target=ball.position.clone();if(b.role==='defender'){target.x*=.55;target.z=ball.position.z>0?-7:7}else target.z+=i*1.7;const diff=target.clone().sub(b.mesh.position),desired=Math.atan2(diff.x,diff.z);let da=((desired-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;b.yaw+=THREE.MathUtils.clamp(da,-3.3*dt,3.3*dt);const dir=new THREE.Vector3(Math.sin(b.yaw),0,Math.cos(b.yaw));b.vel.addScaledVector(dir,Math.abs(da)>1.7?8*dt:22*dt);b.vel.multiplyScalar(.982);if(b.vel.length()>15)b.vel.setLength(15);b.mesh.position.addScaledVector(b.vel,dt);b.mesh.position.x=THREE.MathUtils.clamp(b.mesh.position.x,-19,19);b.mesh.position.z=THREE.MathUtils.clamp(b.mesh.position.z,-10,10);b.mesh.rotation.y=b.yaw;if(ball.position.y>3&&diff.length()<8&&b.mesh.position.y===0)b.mesh.position.y=.6*Math.sin(performance.now()/120);let bd=ball.position.clone().sub(b.mesh.position.clone().add(new THREE.Vector3(0,.7,0)));if(bd.length()<2){ballVel.addScaledVector(bd.normalize(),8);ballVel.y+=2}});
// Demolition: high-speed boost impact on opponent bot
botCars.forEach(b=>{if(car.position.distanceTo(b.mesh.position)<2.1&&boosting&&speed>19&&b.demo<=0){b.demo=3;b.mesh.visible=false;demolitionTimer=1.2;$('demoText').textContent='DÉMOLITION !';$('demoText').style.opacity=1;setTimeout(()=>$('demoText').style.opacity=0,1100)}if(b.demo>0){b.demo-=dt;if(b.demo<=0){b.mesh.visible=true;b.mesh.position.set((Math.random()-.5)*8,0,-8);b.vel.set(0,0,0)}}});
// Boost pickup respawns
for(const p of scene.userData.pads){p.userData.cool=Math.max(0,p.userData.cool-dt);if(p.userData.cool===0&&!p.visible)p.visible=true;if(p.visible&&Math.hypot(p.userData.x-car.position.x,p.userData.z-car.position.z)<1.5){boost=Math.min(100,boost+p.userData.value);p.visible=false;p.userData.cool=p.userData.big?10:4}}
ballVel.multiplyScalar(Math.pow(.997,dt*60));if(ballVel.length()>32)ballVel.setLength(32);
if(online&&socket?.connected){socket.emit('drive',{x:car.position.x,y:car.position.y,z:car.position.z,yaw,boost,ball:{x:ball.position.x,y:ball.position.y,z:ball.position.z,vx:ballVel.x,vy:ballVel.y,vz:ballVel.z}})}
updateHud();let distCam=$('cameraMode').value==='wide'?14:10,targetCam=new THREE.Vector3(car.position.x-Math.sin(yaw)*distCam,car.position.y+6.5+(distCam-10)*.35,car.position.z-Math.cos(yaw)*distCam);camera.position.lerp(targetCam,1-Math.pow(.001,dt));camera.lookAt(car.position.x,car.position.y+1,car.position.z)}
function animate(){raf=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.033);if(matchType!=='finished')update(dt);renderer.render(scene,camera)}
window.addEventListener('resize',()=>{if(renderer&&camera){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}});$('serverStatus').textContent='● MODE LOCAL';