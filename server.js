const express=require('express'),http=require('http'),path=require('path');
const {Server}=require('socket.io');
const app=express(),server=http.createServer(app),io=new Server(server,{cors:{origin:"*"}});
app.use(express.static(path.join(__dirname,'public')));
app.get('/health',(_q,r)=>r.json({ok:true,game:'Turbo League',rooms:rooms.size}));
const rooms=new Map(),waiting=new Map();
const LIMITS={1:2,2:4,3:6};
function roomKey(mode){return `soccar-${mode}-${Math.random().toString(36).slice(2,7)}`}
function makeRoom(mode){return {id:roomKey(mode),mode,players:new Map(),ball:{x:0,y:1,z:0,vx:0,vy:0,vz:0},score:{blue:0,orange:0},last:Date.now(),started:Date.now()}}
io.on('connection',socket=>{
 let room=null;
 socket.on('join',data=>{
  const mode=Math.max(1,Math.min(3,Number(data?.mode)||1));
  let found=[...rooms.values()].find(r=>r.mode===mode&&r.players.size<LIMITS[mode]);
  if(!found){found=makeRoom(mode);rooms.set(found.id,found)}
  room=found;const team=room.players.size%2===0?'blue':'orange';
  const p={id:socket.id,name:String(data?.name||'Player').slice(0,16),color:data?.color||'#f0782b',team,x:team==='blue'?-4:4,y:0,z:team==='blue'?7:-7,yaw:team==='blue'?Math.PI:0,boost:100};
  room.players.set(socket.id,p);socket.join(room.id);
  socket.emit('joined',{room:room.id,players:room.players.size,team,capacity:LIMITS[mode]});
  io.to(room.id).emit('match',{players:room.players.size,capacity:LIMITS[mode],mode});
 });
 socket.on('drive',d=>{
  if(!room)return;const p=room.players.get(socket.id);if(!p)return;
  p.x=clamp(d.x,-20,20);p.y=clamp(d.y,0,12);p.z=clamp(d.z,-11,11);p.yaw=Number(d.yaw)||0;p.boost=clamp(d.boost,0,100);
  // One designated first player publishes the locally predicted ball until a full server physics authority is implemented.
  if(room.players.keys().next().value===socket.id&&d.ball){const b=d.ball;room.ball={x:clamp(b.x,-22,22),y:clamp(b.y,0,14),z:clamp(b.z,-13,13),vx:clamp(b.vx,-35,35),vy:clamp(b.vy,-35,35),vz:clamp(b.vz,-35,35)}}
 });
 socket.on('disconnect',()=>{if(!room)return;room.players.delete(socket.id);if(room.players.size===0)rooms.delete(room.id);else io.to(room.id).emit('match',{players:room.players.size,capacity:LIMITS[room.mode],mode:room.mode})});
});
function clamp(n,a,b){n=Number(n);return Number.isFinite(n)?Math.max(a,Math.min(b,n)):0}
setInterval(()=>{for(const r of rooms.values()){const now=Date.now(),dt=Math.min(.05,(now-r.last)/1000);r.last=now;const b=r.ball;b.vy-=17*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<1){b.y=1;b.vy=Math.abs(b.vy)*.68;if(Math.abs(b.vy)<.8)b.vy=0}if(Math.abs(b.x)>20.3){b.x=Math.sign(b.x)*20.3;b.vx*=-.7}if(Math.abs(b.z)>10.8){b.z=Math.sign(b.z)*10.8;b.vz*=-.7}const damp=Math.pow(.997,dt*60);b.vx*=damp;b.vy*=damp;b.vz*=damp;io.to(r.id).emit('state',{ball:b,players:[...r.players.values()]})}},33);
const port=process.env.PORT||3000;server.listen(port,()=>console.log(`Turbo League server listening on ${port}`));