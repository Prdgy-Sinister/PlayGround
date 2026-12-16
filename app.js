const $ = (s) => document.querySelector(s);
const money = (n) => '$' + Math.floor(n).toLocaleString('en-US');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const PARTS = [
  { id:'alternator', name:'Alternator', icon:'ϟ', base:230, cost:145 },
  { id:'gearbox', name:'Gearbox', icon:'⚙', base:470, cost:310 },
  { id:'wheel', name:'Alloy wheel', icon:'◉', base:185, cost:115 },
  { id:'door', name:'Body panel', icon:'▰', base:125, cost:75 },
  { id:'turbo', name:'Turbocharger', icon:'◉', base:690, cost:425 },
  { id:'catalyst', name:'Catalytic converter', icon:'▤', base:320, cost:195 },
  { id:'starter', name:'Starter motor', icon:'ϟ', base:155, cost:95 },
  { id:'radiator', name:'Radiator', icon:'▥', base:210, cost:130 },
  { id:'headlight', name:'Headlamp assembly', icon:'◉', base:145, cost:90 },
  { id:'bumper', name:'Bumper cover', icon:'▰', base:130, cost:80 },
  { id:'ecu', name:'Engine control unit', icon:'▣', base:380, cost:230 },
  { id:'fuelpump', name:'Fuel pump', icon:'ϟ', base:170, cost:105 },
  { id:'suspension', name:'Suspension strut', icon:'↕', base:190, cost:115 },
  { id:'brake', name:'Brake caliper', icon:'◈', base:135, cost:85 },
  { id:'alternator-belt', name:'Accessory belt', icon:'∞', base:55, cost:30 },
  { id:'injector', name:'Fuel injector set', icon:'ϟ', base:260, cost:160 },
  { id:'intake', name:'Intake manifold', icon:'⌁', base:290, cost:180 },
  { id:'exhaust', name:'Exhaust manifold', icon:'⌁', base:225, cost:140 },
  { id:'starter-battery', name:'12V battery', icon:'▣', base:95, cost:55 },
  { id:'windscreen', name:'Windscreen glass', icon:'▱', base:180, cost:110 },
  { id:'seat', name:'Seat assembly', icon:'▰', base:145, cost:90 },
  { id:'mirror', name:'Side mirror', icon:'◧', base:70, cost:40 },
  { id:'power-steering', name:'Steering rack', icon:'⊕', base:330, cost:205 }
];
const FITMENTS=['Compact · 1.8L','Sedan · 2.0L','Sport · 3.5L','Pickup · 5.7L','Diesel · HD'];
const CATALOG=PARTS.flatMap(p=>FITMENTS.map((fitment,i)=>({...p,id:`${p.id}-${i}`,family:p.id,name:`${p.name} · ${fitment}`,base:Math.round(p.base*[.82,1,1.18,1.3,1.12][i]),cost:Math.round(p.cost*[.82,1,1.18,1.3,1.12][i])})));
const ENGINES = [
  { name:'2.0L Ironhorse', config:'4-CYL · NATURALLY ASPIRATED', grade:'B-', value:1080, cost:430 },
  { name:'3.5L VQ V6', config:'V6 · DOHC', grade:'C+', value:1680, cost:690 },
  { name:'6.2L Big Block', config:'V8 · PERFORMANCE', grade:'B', value:2740, cost:1120 },
  { name:'5.0L Turbo Diesel', config:'DIESEL · TURBOCHARGED', grade:'C', value:2160, cost:880 },
  { name:'5.2L Viper V10', config:'V10 · PERFORMANCE', grade:'A-', value:3650, cost:1580 },
  { name:'6.0L Grand V12', config:'V12 · LUXURY', grade:'B+', value:4850, cost:2140 },
  { name:'3.0L Twin-Turbo V6', config:'V6 · TWIN-TURBOCHARGED', grade:'B', value:3180, cost:1390 }
];
const OFFERS = [
  { name:'1998 Kestrel LX', type:'SEDAN · 4-CYL', condition:28, price:1850, color:'#8e674e' },
  { name:'2006 Northstar 1500', type:'PICKUP · V8', condition:41, price:3280, color:'#777d68' },
  { name:'2011 Veloce GT', type:'COUPE · V6 TURBO', condition:35, price:4100, color:'#a65d42' }
];
const defaults = {
  cash:12500, day:1, reputation:12, xp:15, level:1, vehicles:[
    { name:'1996 Bracken Sedan', type:'SEDAN · 4-CYL', condition:26, color:'#86745a', source:'Starter salvage' },
    { name:'2002 Huron Compact', type:'COMPACT · V6', condition:39, color:'#637a70', source:'Starter salvage' }
  ], parts:Object.fromEntries(CATALOG.map(p=>[p.id,0])), engines:[], buildings:{parts:0,engine:0,crusher:0,land:0}, staff:0, automation:false, sales:0, dismantled:0, engineSales:0, itemsSold:0, contractDone:false, contractType:'dismantle', marketFactor:1, prices:Object.fromEntries(PARTS.map(p=>[p.id,1]))
};
let state;
try { state = { ...defaults, ...JSON.parse(localStorage.getItem('scrap-empire-save') || '{}') }; } catch { state = structuredClone(defaults); }
state.parts = { ...defaults.parts, ...(state.parts || {}) };
state.buildings = { ...defaults.buildings, ...(state.buildings || {}) };
state.prices = { ...defaults.prices, ...(state.prices || {}) };
state.vehicles ||= []; state.engines ||= []; state.buysThisContract ||= 0; state.order ||= makeOrder();
let activePanel = null, marketTab = 'inventory', toastTimer, silent = false;
function save(){ localStorage.setItem('scrap-empire-save', JSON.stringify(state)); }
function notify(msg){ const node=$('#toast'); node.textContent=msg; node.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>node.classList.remove('show'),2100); }
function currentContract(){
  const contracts=[
    {type:'dismantle',title:'Clear the north lot',desc:'Dismantle one vehicle and recover anything worth saving.',reward:540},
    {type:'parts',title:'Keep the locals rolling',desc:'Sell 3 recovered parts to a neighborhood mechanic.',reward:680},
    {type:'engine',title:'A second life for steel',desc:'Rebuild and sell one engine to a workshop client.',reward:920},
    {type:'buy',title:'Stock up the yard',desc:'Bring in one auction vehicle for the dismantling line.',reward:420}
  ];
  const c=contracts.find(x=>x.type===state.contractType)||contracts[0]; return c;
}
function contractProgress(){const t=state.contractType;if(t==='dismantle')return state.dismantled>0;if(t==='parts')return state.itemsSold>=3;if(t==='engine')return state.engineSales>0;if(t==='buy')return state.buysThisContract>0;return false;}
function updateHUD(){
  $('#cash').textContent=money(state.cash); $('#rep').textContent=state.reputation; $('#day').textContent=state.day;
  $('#level').textContent=String(state.level).padStart(2,'0'); $('#xpBar').style.width=`${Math.min(100,state.xp/2)}%`;
  $('#xpText').textContent=state.level>6?'Regional operator':state.level>3?'Established recycler':state.level>1?'Growing dismantler':'Rookie dismantler';
  const c=currentContract(), done=contractProgress(); $('#missionTitle').textContent=state.contractDone?'Contract complete':c.title;
  $('#missionDesc').textContent=state.contractDone?'Your reputation is growing. Come back tomorrow for a fresh contract.':done?'Objective complete — collect your reward.':c.desc;
  $('#missionReward').textContent=money(c.reward); $('#missionAction').innerHTML=state.contractDone?'COMPLETED ✓':done?'COLLECT REWARD <span>↗</span>':'VIEW JOB <span>↗</span>';
  $('#missionAction').disabled=state.contractDone;
  $('#auctionBadge').textContent=String(3+state.day%4);
  save();
}
function addXP(n){state.xp+=n;if(state.xp>=state.level*110){state.xp-=state.level*110;state.level++;state.reputation=Math.min(100,state.reputation+2);notify(`YARD LEVEL UP · ${state.level}`)}updateHUD();}
function doContractReward(){if(!contractProgress()||state.contractDone)return;const c=currentContract();state.cash+=c.reward;state.reputation=Math.min(100,state.reputation+4);state.contractDone=true;notify(`CONTRACT PAID · +${money(c.reward)}`);updateHUD();}

// A compact, procedural Three.js yard keeps the world crisp and cheap on mobile.
let THREE, renderer, scene, camera, yardRoot, worldObjects=[], carMeshes=[], cameraMode='yard', yaw=-.62, pitch=.76, zoom=1, pointer=null;
const canvas=$('#yard');
async function boot3D(){
  try { THREE=await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js'); build3D(); }
  catch(err){ console.warn('3D library unavailable; using local yard renderer.',err); buildFallback(); }
}
function mat(color,roughness=.82){return new THREE.MeshStandardMaterial({color,roughness,metalness:.08});}
function box(parent,x,y,z,w,h,d,material,rx=0,ry=0,rz=0){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cyl(parent,x,y,z,r,h,material,seg=12,rot=Math.PI/2){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),material);m.position.set(x,y,z);m.rotation.x=rot;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function labelTexture(text){const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#18221b';x.fillRect(0,0,512,128);x.fillStyle='#d8f36a';x.font='bold 54px Arial';x.fillText(text,24,82);x.strokeStyle='#65734b';x.lineWidth=5;x.strokeRect(4,4,504,120);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t});}
function buildBuilding(parent,x,z,w,d,height,name,color='#4a5548'){
  const group=new THREE.Group();group.position.set(x,0,z);parent.add(group);
  box(group,0,height/2,0,w,height,d,mat(color));box(group,0,height+.18,0,w+.35,.36,d+.35,mat('#303a32'));
  box(group,0,height*.43,d/2+.03,w*.45,height*.55,.08,mat('#202821'));
  box(group,0,height*.8,d/2+.08,w*.34,.13,.06,mat('#d8f36a'));
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(w*.75,.34),labelTexture(name));sign.position.set(0,height*.8,d/2+.12);group.add(sign);
  for(let i=-1;i<=1;i++){box(group,i*w*.24,height*.35,d/2+.1,.08,height*.61,.12,mat('#727b66'));}
  return group;
}
function buildCar(parent,x,z,color='#8b765d',scale=1,damaged=false){
  const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);parent.add(g);
  const bodymat=mat(color), glass= new THREE.MeshStandardMaterial({color:'#27383a',metalness:.25,roughness:.32}), tire=mat('#202321'), metal=mat('#71766c');
  box(g,0,.52,0,1.9,.45,3.8,bodymat,0,damaged?-.035:0,damaged?.03:0);
  box(g,0,.91,-.1,1.5,.57,1.72,bodymat,0,damaged?.08:0,0);
  box(g,0,.97,.72,1.35,.35,.035,glass);box(g,0,.97,-.92,1.34,.35,.04,glass);
  box(g,-.77,.68,0,.045,.24,1.4,metal);box(g,.77,.68,0,.045,.24,1.4,metal);
  for(const a of [-1,1]) for(const b of [-1,1]){cyl(g,a*.94,.34,b*1.22,.36,.19,tire,12);cyl(g,a*1.04,.34,b*1.22,.18,.2,metal,10);}
  box(g,0,.62,1.94,.72,.16,.08,mat('#d3bc79'));box(g,0,.62,-1.94,.7,.15,.08,mat('#a54e3f'));
  if(damaged){box(g,.36,1.25,-.28,.6,.11,.4,bodymat,0,0,.23);box(g,-.43,.34,.2,.4,.06,.7,mat('#48463b'),0,0,.1);}
  g.userData.isCar=true;return g;
}
function buildForklift(parent,x,z){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);const yellow=mat('#d6a53f');box(g,0,.48,0,1.15,.62,1.5,yellow);box(g,0,1.05,-.16,.85,.85,.1,mat('#454d42'));box(g,0,1.48,-.16,.8,.08,.08,mat('#687269'));box(g,0,.8,.85,.13,1.45,.12,mat('#454a40'));for(let a of [-1,1])for(let b of [-1,1])cyl(g,a*.49,.3,b*.52,.28,.16,mat('#1c211e'),10);box(g,0,.12,1.07,.75,.1,.38,mat('#b38a39'));return g;}
function buildCrane(parent,x,z){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);const yellow=mat('#b9a44f');box(g,0,2.1,0,.2,4.2,.2,yellow);box(g,1.3,4,0,2.8,.22,.24,yellow,0,0,-.08);box(g,2.5,2.6,0,.12,2.8,.12,mat('#6a6650'));box(g,2.9,1.15,0,1,.14,.16,yellow);box(g,2.4,.15,0,1.1,.3,1,mat('#454b41'));box(g,-.3,.15,0,.8,.3,1,mat('#454b41'));return g;}
function addYardObjects(){
  yardRoot=new THREE.Group();scene.add(yardRoot);worldObjects=[];carMeshes=[];
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(42,34),mat('#596350'));ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;yardRoot.add(ground);
  const concrete=mat('#62675a'), dark=mat('#292f29'), line=mat('#d5c795');
  box(yardRoot,0,-.03,0,14,.08,24,concrete);box(yardRoot,0,.02,0,8,.03,21,dark);
  for(let z=-10;z<11;z+=3.8){box(yardRoot,0,.05,z,7,.025,.08,line);}
  buildBuilding(yardRoot,-11, -7,8,7,3.6,'DISMANTLE BAY','#4b594b');
  buildBuilding(yardRoot,10,-8,8,7,3.9,'PARTS DEPOT',state.buildings.parts?'#586148':'#414a40');
  if(state.buildings.engine)buildBuilding(yardRoot,10,1,8,7,3.7,'ENGINE WORKS','#545c44');else buildBuilding(yardRoot,10,1,8,7,3.7,'FUTURE SITE','#363e37');
  if(state.buildings.crusher)buildBuilding(yardRoot,-10,4,7,6,3.2,'METAL CRUSHER','#595347');
  // chain-link yard fence, posts and amber hazard markers
  for(let z=-14;z<=14;z+=2.5){box(yardRoot,-18,.9,z,.1,1.8,.1,mat('#74776a'));box(yardRoot,18,.9,z,.1,1.8,.1,mat('#74776a'));}
  box(yardRoot,-18,.85,0,.08,1.5,28,mat('#62695d'));box(yardRoot,18,.85,0,.08,1.5,28,mat('#62695d'));
  for(let i=0;i<Math.max(1,state.vehicles.length);i++){
    const v=state.vehicles[i],x=-5+(i%3)*4,z=6+Math.floor(i/3)*3.2;
    carMeshes.push(buildCar(yardRoot,x,z,v.color||'#82745a',.9,true));
  }
  buildForklift(yardRoot,4,7);buildCrane(yardRoot,-12,2);
  // barrels, tires, pallets and stacks of salvaged steel
  for(let i=0;i<4;i++){cyl(yardRoot,-15+i*.9,.38,8,.34,.75,mat(i%2?'#9a583b':'#71804c'),12,0);}
  for(let i=0;i<3;i++){cyl(yardRoot,15,.36,4+i*1.1,.48,.19,mat('#252925'),16);}
  for(let i=0;i<3;i++)box(yardRoot,-15,.2+i*.34,-3,.9,.28,1.2,mat(i===2?'#92907b':'#777b6e'),0,0,.06);
  // fitted orange safety bollards
  for(let i=0;i<4;i++){cyl(yardRoot,-5+i*3,.43,12,.09,.86,mat('#db8843'),8,0);}
  worldObjects.push(yardRoot);
}
function build3D(){
  renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  scene=new THREE.Scene();scene.background=new THREE.Color('#73836e');scene.fog=new THREE.Fog('#73836e',30,68);
  camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,100);camera.position.set(23,20,28);
  scene.add(new THREE.HemisphereLight('#d8e6d2','#40443a',2.2));const sun=new THREE.DirectionalLight('#ffe3b3',3);sun.position.set(-12,23,11);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-28;sun.shadow.camera.right=28;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;scene.add(sun);
  // industrial skyline and warm late-afternoon light
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(200,40),new THREE.MeshBasicMaterial({color:'#87917a'}));sky.position.set(0,13,-30);scene.add(sky);
  for(let i=0;i<12;i++){const h=4+(i*7%11),w=2+(i*3%4);box(scene,-26+i*4,h/2,-24,w,h,1,mat(i%2?'#626d5d':'#6d7563'));}
  addYardObjects();resize3D();animate();
}
function buildFallback(){
  const ctx=canvas.getContext('2d');
  function draw(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);const w=innerWidth,h=innerHeight;ctx.clearRect(0,0,w,h);const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#677966');sky.addColorStop(.52,'#808671');sky.addColorStop(1,'#343c32');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);ctx.fillStyle='#515c4c';ctx.beginPath();ctx.moveTo(w*.5,h*.25);ctx.lineTo(w*.96,h*.55);ctx.lineTo(w*.5,h*.91);ctx.lineTo(w*.04,h*.55);ctx.closePath();ctx.fill();ctx.strokeStyle='#7c826c';ctx.lineWidth=2;ctx.stroke();
    const iso=(x,z)=>[w*.5+(x-z)*Math.min(w/52,h/35),h*.51+(x+z)*Math.min(w/120,h/90)];
    const block=(x,z,bw,bd,color,label)=>{let p=iso(x,z),sx=Math.min(w/52,h/35);ctx.fillStyle='#30372e';ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+bw*sx,p[1]+bw*sx*.5);ctx.lineTo(p[0]+(bw+bd)*sx,p[1]+(bw-bd)*sx*.5);ctx.lineTo(p[0]+bd*sx,p[1]-bd*sx*.5);ctx.closePath();ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(p[0]+bd*sx,p[1]-bd*sx*.5);ctx.lineTo(p[0]+(bw+bd)*sx,p[1]+(bw-bd)*sx*.5);ctx.lineTo(p[0]+(bw+bd)*sx,p[1]+(bw-bd)*sx*.5-40);ctx.lineTo(p[0]+bd*sx,p[1]-bd*sx*.5-40);ctx.closePath();ctx.fill();ctx.fillStyle='#30382f';ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+bd*sx,p[1]-bd*sx*.5);ctx.lineTo(p[0]+bd*sx,p[1]-bd*sx*.5-40);ctx.lineTo(p[0],p[1]-40);ctx.closePath();ctx.fill();ctx.fillStyle='#d8f36a';ctx.font='bold 8px Arial';ctx.fillText(label,p[0]+bd*sx+3,p[1]-20);};
    block(-13,-8,8,7,'#485646','DISMANTLE');block(5,-9,8,7,'#485646','PARTS DEPOT');if(state.buildings.engine)block(5,0,8,7,'#586047','ENGINE WORKS');
    for(let i=0;i<state.vehicles.length;i++){let p=iso(-7+(i%3)*4,5+Math.floor(i/3)*3);ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(-.27);ctx.fillStyle=state.vehicles[i].color||'#82745a';ctx.fillRect(-18,-10,38,19);ctx.fillStyle='#263337';ctx.fillRect(-10,-8,17,9);ctx.fillStyle='#161a17';ctx.fillRect(-14,6,8,5);ctx.fillRect(11,6,8,5);ctx.restore();}
    const fp=iso(4,7);ctx.fillStyle='#d1a342';ctx.fillRect(fp[0]-7,fp[1]-13,18,14);ctx.fillStyle='#31382f';ctx.fillRect(fp[0]+8,fp[1]-22,3,28);ctx.fillRect(fp[0]+11,fp[1]+1,14,3);requestAnimationFrame(draw);
  }draw();
}
function resize3D(){if(renderer){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}}
function refreshYard(){if(scene&&yardRoot){scene.remove(yardRoot);yardRoot=null;addYardObjects();}else if(!THREE){} }
function buyVehicle(i){const o=OFFERS[i];if(state.vehicles.length>=(state.buildings.land?10:4)){notify('YARD FULL · EXPAND YOUR PROPERTY FIRST');return;}if(!o||state.cash<o.price){notify('NOT ENOUGH CASH FOR THIS LOT');return;}state.cash-=o.price;state.vehicles.push({name:o.name,type:o.type,condition:o.condition,color:o.color,source:'Auction lot'});state.buysThisContract=(state.buysThisContract||0)+1;addXP(18);refreshYard();notify(`${o.name} · TOWED TO THE YARD`);updateHUD();renderPanel();}
function dismantleVehicle(i){const v=state.vehicles[i];if(!v)return;const baseParts=3+Math.floor(v.condition/24)+(state.buildings.parts?2:0);for(let n=0;n<baseParts;n++){const p=CATALOG[Math.floor(Math.random()*CATALOG.length)];state.parts[p.id]=(state.parts[p.id]||0)+1+Math.floor(Math.random()*2);}
  const scrap=Math.round((480+(100-v.condition)*8+Math.random()*180)*state.marketFactor);state.cash+=scrap;
  if(Math.random()<(state.buildings.engine?.54:.34)){const templates=ENGINES;const e=templates[Math.floor(Math.random()*templates.length)];state.engines.push({name:e.name,config:e.config,grade:e.grade,value:e.value,repairCost:e.cost,condition:Math.floor(25+Math.random()*34),rebuilt:false});}
  state.vehicles.splice(i,1);state.dismantled++;state.sales+=scrap;state.reputation=Math.min(100,state.reputation+1);addXP(24);refreshYard();notify(`SALVAGED · ${money(scrap)} SCRAP + ${baseParts} PARTS`);updateHUD();renderPanel();}
function rebuildEngine(i){const e=state.engines[i];if(!e||e.rebuilt)return;if(state.buildings.engine<1){notify('BUILD AN ENGINE WORKS FIRST');return;}const cost=Math.round(e.repairCost*(state.staff>0?.85:1));if(state.cash<cost){notify('NOT ENOUGH CASH FOR THE REBUILD');return;}state.cash-=cost;e.rebuilt=true;e.condition=92;e.grade=e.grade.replace('C','B').replace('-','');e.value=Math.round(e.value*1.72);state.reputation=Math.min(100,state.reputation+2);addXP(28);notify(`${e.name} · REBUILT TO GRADE ${e.grade}`);updateHUD();renderPanel();}
function sellEngine(i){const e=state.engines[i];if(!e||!e.rebuilt)return;const sale=Math.round(e.value*(.9+Math.random()*.2)*state.marketFactor);state.cash+=sale;state.engineSales++;state.sales+=sale;state.engines.splice(i,1);state.reputation=Math.min(100,state.reputation+3);addXP(34);notify(`ENGINE SOLD · ${money(sale)}`);updateHUD();renderPanel();}
function sellPart(id,qty=1,bonus=1){const p=CATALOG.find(x=>x.id===id);qty=Math.min(qty,state.parts[id]||0);if(!p||qty<1)return;const unit=Math.round(p.base*state.marketFactor*(state.prices[id]||1)*bonus);const revenue=unit*qty;state.parts[id]-=qty;state.cash+=revenue;state.itemsSold+=qty;state.sales+=revenue;addXP(Math.min(14,qty*2));notify(`${qty} × ${p.name} SOLD · +${money(revenue)}`);updateHUD();renderPanel();}
function restock(id,qty=1){const p=CATALOG.find(x=>x.id===id);if(!p)return;const cost=Math.round(p.cost*state.marketFactor*qty);if(state.cash<cost){notify('NOT ENOUGH CASH TO RESTOCK');return;}state.cash-=cost;state.parts[id]=(state.parts[id]||0)+qty;updateHUD();notify(`${p.name} RESTOCKED`);renderPanel();}
function buildUpgrade(key){const items={parts:{name:'Parts depot',cost:3600,desc:'Unlock the parts distribution department and recover more components.'},engine:{name:'Engine works',cost:4200,desc:'A proper rebuild bay unlocks engine repairs and premium sales.'},crusher:{name:'Metal crusher',cost:5100,desc:'Turn low-grade hulks into higher-value scrap on the daily run.'},land:{name:'Expand the yard',cost:6200,desc:'Buy the neighboring lot and expand your vehicle holding capacity.'}};const item=items[key];if(!item||state.buildings[key])return;if(state.cash<item.cost){notify('NOT ENOUGH CASH FOR THIS BUILD');return;}state.cash-=item.cost;state.buildings[key]=1;state.reputation=Math.min(100,state.reputation+2);addXP(30);refreshYard();notify(`${item.name.toUpperCase()} · CONSTRUCTION COMPLETE`);updateHUD();renderPanel();}
function hireStaff(){if(state.staff>=5){notify('YOUR CREW IS AT CAPACITY');return;}const cost=850+state.staff*650;if(state.cash<cost){notify('NOT ENOUGH CASH TO HIRE');return;}state.cash-=cost;state.staff++;state.reputation=Math.min(100,state.reputation+1);addXP(16);notify('NEW YARD TECH HIRED · DAILY WAGES APPLY');updateHUD();renderPanel();}
function nextDay(){state.day++;state.marketFactor=clamp(.86+Math.random()*.32,.75,1.3);let wages=70+state.staff*175+Object.values(state.buildings).reduce((a,b)=>a+b,0)*24;if(state.cash<wages){wages=Math.max(0,state.cash);notify(`DAY ${state.day} · ${money(wages)} OPERATING COSTS`);}else{state.cash-=wages;notify(`DAY ${state.day} · MARKET ${state.marketFactor>1?'UP':'SHIFTED'} · −${money(wages)} COSTS`);}
  if(state.staff>0&&state.vehicles.length>0&&state.automation){const v=state.vehicles.shift(),scrap=Math.round((410+(100-v.condition)*7)*state.marketFactor);state.cash+=scrap;state.sales+=scrap;state.dismantled++;const p=CATALOG[Math.floor(Math.random()*CATALOG.length)];state.parts[p.id]=(state.parts[p.id]||0)+1;notify(`CREW PROCESSED ${v.name} · +${money(scrap)}`);refreshYard();}
  if(state.buildings.crusher&&state.vehicles.length===0){const bonus=Math.round(360*state.marketFactor);state.cash+=bonus;notify(`CRUSHER CONTRACT · +${money(bonus)}`);}
  state.contractDone=false;state.contractType=['dismantle','parts','engine','buy'][Math.floor(Math.random()*4)];state.buysThisContract=0;state.order=makeOrder();updateHUD();if(activePanel)renderPanel();}

function makeOrder(){const wanted=[];const picks=[...CATALOG].sort(()=>Math.random()-.5).slice(0,3);for(const p of picks)wanted.push({id:p.id,qty:1+Math.floor(Math.random()*2)});return {wanted,fulfilled:false};}
function fulfillOrder(){const order=state.order;if(!order||order.fulfilled)return;for(const line of order.wanted)if((state.parts[line.id]||0)<line.qty){notify('ORDER INCOMPLETE · RECOVER OR RESTOCK THE REQUESTED PARTS');return;}
  let revenue=0;for(const line of order.wanted){const p=CATALOG.find(x=>x.id===line.id);state.parts[line.id]-=line.qty;revenue+=Math.round(p.base*state.marketFactor*(state.prices[p.id]||1)*1.32)*line.qty;state.itemsSold+=line.qty;}
  state.cash+=revenue;state.sales+=revenue;state.order.fulfilled=true;state.reputation=Math.min(100,state.reputation+2);addXP(18);notify(`MECHANIC ORDER FULFILLED · +${money(revenue)}`);updateHUD();renderPanel();
}
function adjustPrice(id,delta){state.prices[id]=clamp(Math.round(((state.prices[id]||1)+delta)*100)/100,.7,1.5);notify(`ASKING PRICE · ${Math.round(state.prices[id]*100)}%`);updateHUD();renderPanel();}
function sourceCore(i){const t=ENGINES[i],cost=Math.round(t.cost*1.35);if(state.buildings.engine<1){notify('BUILD AN ENGINE WORKS FIRST');return;}if(state.cash<cost){notify('NOT ENOUGH CASH TO SOURCE THIS CORE');return;}state.cash-=cost;state.engines.push({name:t.name,config:t.config,grade:'C-',value:t.value,repairCost:t.cost,condition:24+Math.floor(Math.random()*24),rebuilt:false});notify(`${t.name.toUpperCase()} CORE ARRIVED AT THE STAND`);updateHUD();renderPanel();}
function panelHeader(kicker,title,subtitle){return `<div class="panel-topline"><span>${kicker}</span><button class="panel-close" data-action="close" aria-label="Close">×</button></div><h1 class="panel-title">${title}</h1><p class="panel-subtitle">${subtitle}</p>`;}
function vehicleCard(v,i,action='dismantle',label='DISMANTLE'){return `<article class="vehicle-card"><div class="car-thumb" style="--car:${v.color||'#83765f'}"><span>▧</span></div><div><div class="card-title">${v.name}</div><div class="card-meta">${v.type} · ${v.source||'Yard stock'}</div><div class="card-meta condition">${v.condition}% estimated condition</div></div><div class="card-action"><button class="primary-btn" data-action="${action}" data-i="${i}">${label}</button></div></article>`;}
function renderYard(){const vehicles=state.vehicles.length?`<div class="card-list">${state.vehicles.map((v,i)=>vehicleCard(v,i)).join('')}</div>`:`<div class="info-strip">No vehicles in the yard. Head to the auction to source your next salvage lot.</div>`;
  const stock=Object.values(state.parts).reduce((a,b)=>a+b,0),ready=state.engines.filter(e=>e.rebuilt).length;
  return panelHeader('NORTH LOT · OPERATIONS','The scrapyard','Your operation runs on smart salvage. Inspect each incoming wreck, strip reusable components, and send the rest to the metal pile.')+`<div class="stat-grid"><div class="mini-stat"><small>VEHICLES</small><b>${state.vehicles.length} / ${state.buildings.land?10:4}</b></div><div class="mini-stat"><small>PART SKUS</small><b>${stock} units</b></div><div class="mini-stat"><small>ENGINES</small><b>${state.engines.length} cores</b></div></div><div class="section-label">SALVAGE QUEUE <span>${state.vehicles.length} WAITING</span></div>${vehicles}<div class="section-label">SHIFT REPORT</div><div class="data-card"><div class="inventory-row"><div><strong>Lifetime sales</strong><small>Reclaimed parts + scrap + engines</small></div><b>${money(state.sales)}</b></div><div class="inventory-row"><div><strong>Vehicles processed</strong><small>Recovery rate improves with upgrades</small></div><b>${state.dismantled}</b></div><div class="inventory-row"><div><strong>Engine units ready</strong><small>Complete rebuilds earn premium prices</small></div><b>${ready}</b></div></div><div class="section-label">QUICK ACTIONS</div><div class="inline-row"><button class="secondary-btn" data-action="open" data-panel="auction">SOURCE A VEHICLE</button><button class="secondary-btn" data-action="open" data-panel="market">MANAGE PARTS</button></div>`;
}
function renderAuction(){return panelHeader('SALVAGE NETWORK · LIVE LOTS','Vehicle auction','Bid-free salvage lots from insurers, impound yards, and local suppliers. Tow-in is included. Every wreck is a different parts opportunity.')+`<div class="info-strip">AUCTION TIP · Lower condition usually means more recoverable components. Yard capacity: ${state.vehicles.length}/${state.buildings.land?10:4} vehicles.</div><div class="section-label">TODAY’S VERIFIED LOTS <span>REFRESHES DAILY</span></div><div class="card-list">${OFFERS.map((o,i)=>`<article class="vehicle-card"><div class="car-thumb" style="--car:${o.color}"><span>▧</span></div><div><div class="card-title">${o.name}</div><div class="card-meta">${o.type}</div><div class="card-meta condition">${o.condition}% · EST. ${money(Math.round((100-o.condition)*28))} PARTS VALUE</div></div><div class="card-action"><span class="price">${money(o.price)}</span><button class="primary-btn" data-action="buy" data-i="${i}" ${state.cash<o.price?'disabled':''}>BUY LOT</button></div></article>`).join('')}</div><div class="section-label">SUPPLIER CONTRACTS</div><div class="contract-card"><div class="panel-topline"><span>ROADRUNNER TOWING</span><span class="engine-grade">INCLUDED</span></div><p class="card-meta">All auction purchases arrive directly in your holding lot. No delivery fee.</p></div>`;}
function renderWorkshop(){const engines=state.engines.length?state.engines.map((e,i)=>`<article class="engine-card"><div class="engine-head"><div><div class="engine-name">${e.name}</div><div class="engine-type">${e.config}</div></div><span class="engine-grade">GRADE ${e.grade}</span></div><div class="engine-meter"><i style="width:${e.rebuilt?e.condition:Math.min(100,e.condition)}%"></i></div><div class="engine-stats"><span>${e.rebuilt?'REBUILT · READY TO SELL':`CORE CONDITION · ${e.condition}%`}</span><span>${e.rebuilt?money(e.value):`REBUILD ${money(e.repairCost)}`}</span></div>${e.rebuilt?`<button class="primary-btn" data-action="engine-sell" data-i="${i}">SELL TO WORKSHOP · ${money(Math.round(e.value*state.marketFactor))}</button>`:`<button class="primary-btn" data-action="engine-rebuild" data-i="${i}" ${state.buildings.engine&&state.cash>=e.repairCost?'':'disabled'}>REBUILD ENGINE</button>`}</article>`).join(''):`<div class="info-strip">No engine cores on the stand. Strip a vehicle for a chance at a recoverable engine, or source a core below.</div>`;
  const locked=!state.buildings.engine;
  return panelHeader('REBUILD DIVISION · BAY 01','Engine works','Inspect, repair, grade, and test engines before selling complete powertrains to mechanics and performance shops.')+`<div class="stat-grid"><div class="mini-stat"><small>ON THE STAND</small><b>${state.engines.length}</b></div><div class="mini-stat"><small>REBUILT</small><b>${state.engines.filter(e=>e.rebuilt).length}</b></div><div class="mini-stat"><small>SALES</small><b>${state.engineSales}</b></div></div>${locked?`<div class="info-strip">The starter yard has a basic dismantle bay. Build Engine Works in Empire management to unlock rebuilds and core sourcing.</div><button class="lime-btn" data-action="open" data-panel="empire" style="margin-top:12px">BUILD ENGINE WORKS ↗</button>`:`<div class="section-label">REBUILD QUEUE</div>${engines}<div class="section-label">SOURCE ENGINE CORES <span>${ENGINES.length} CONFIGURATIONS</span></div><div class="card-list">${ENGINES.map((e,i)=>`<article class="vehicle-card"><div class="car-thumb"><span>⚙</span></div><div><div class="card-title">${e.name}</div><div class="card-meta">${e.config}</div></div><div class="card-action"><span class="price">${money(Math.round(e.cost*1.35))}</span><button class="primary-btn" data-action="source-core" data-i="${i}">SOURCE</button></div></article>`).join('')}</div>`}`;
}
function renderOrder(){const order=state.order;if(!order)return '';const ready=order.wanted.every(line=>(state.parts[line.id]||0)>=line.qty);return `<article class="contract-card"><div class="panel-topline"><span>OPEN MECHANIC ORDER · #${1000+state.day}</span><span class="engine-grade">${order.fulfilled?'FULFILLED':'×1.32 PAYOUT'}</span></div>${order.fulfilled?'<p class="card-meta">A fresh order arrives when you advance the business day.</p>':`<div class="order-lines">${order.wanted.map(line=>{const p=CATALOG.find(x=>x.id===line.id);return `<div class="inventory-row"><div><strong>${p.name}</strong><small>Mechanic wholesale request</small></div><b class="qty">×${line.qty}</b></div>`}).join('')}</div><button class="primary-btn" data-action="fulfill-order" ${ready?'':'disabled'} style="margin-top:11px;width:100%">${ready?'FULFILL ORDER':'WAITING FOR STOCK'}</button>`}</article>`;}
function renderMarket(){const allStock=CATALOG.filter(p=>(state.parts[p.id]||0)>0);const inventory=allStock.length?allStock.map(p=>`<div class="inventory-row"><div><strong>${p.name}</strong><small>Market ${money(Math.round(p.base*state.marketFactor*(state.prices[p.id]||1)))} · ask ${Math.round((state.prices[p.id]||1)*100)}%</small></div><b class="qty">×${state.parts[p.id]}</b><button class="secondary-btn" data-action="sell-part" data-id="${p.id}">SELL</button></div>`).join(''):`<div class="info-strip">Your shelves are empty. Dismantle a vehicle to recover components, or source stock from suppliers.</div>`;
  return panelHeader('PARTS DEPARTMENT · 120+ SKUS','Parts & orders','Run a working used-parts counter. Stock fitment-specific components, set your asking price, and fulfill mechanic orders for a wholesale premium.')+`<div class="stat-grid"><div class="mini-stat"><small>ON SHELVES</small><b>${Object.values(state.parts).reduce((a,b)=>a+b,0)} units</b></div><div class="mini-stat"><small>MARKET INDEX</small><b>${Math.round(state.marketFactor*100)}%</b></div><div class="mini-stat"><small>UNIQUE SKUS</small><b>${CATALOG.length}</b></div></div>${renderOrder()}<div class="market-tabs"><button class="${marketTab==='inventory'?'selected':''}" data-action="tab" data-tab="inventory">INVENTORY</button><button class="${marketTab==='supplier'?'selected':''}" data-action="tab" data-tab="supplier">SUPPLIER CATALOG · ${CATALOG.length}</button></div>${marketTab==='inventory'?`<div class="section-label">RECOVERED STOCK <span>${allStock.length} LINES</span></div><div class="data-card">${inventory}</div>`:`<div class="inline-row"><input id="catalogSearch" type="search" placeholder="Search 120 fitment-specific parts…" aria-label="Search parts catalog"><button class="secondary-btn" data-action="bulk-restock">BUY 5</button></div><div class="section-label">WHOLESALE SUPPLY <span id="catalogCount">${CATALOG.length} PARTS</span></div><div class="data-card" id="catalogList">${catalogRows('',24)}</div><button class="secondary-btn" id="moreCatalog" data-action="catalog-more" style="width:100%;margin-top:9px">LOAD MORE PARTS</button>`}`;
}
function catalogRows(query='',limit=24){const list=CATALOG.filter(p=>p.name.toLowerCase().includes(query.toLowerCase()));return list.slice(0,limit).map(p=>`<div class="inventory-row"><div><strong>${p.name}</strong><small>Wholesale ${money(Math.round(p.cost*state.marketFactor))} · resale ${money(Math.round(p.base*state.marketFactor))}</small></div><b>${money(Math.round(p.cost*state.marketFactor))}</b><button class="secondary-btn" data-action="restock" data-id="${p.id}">BUY</button></div>`).join('')||'<div class="info-strip">No matching components. Try a broader search.</div>';}
function animate(){requestAnimationFrame(animate);if(!renderer)return;const target=new THREE.Vector3(0,0,0);if(cameraMode==='overhead'){camera.position.lerp(new THREE.Vector3(0,36,.1),.06);camera.lookAt(target);}else{const dist=30/zoom;const desired=new THREE.Vector3(Math.sin(yaw)*dist,Math.max(9,Math.sin(pitch)*dist),Math.cos(yaw)*dist);camera.position.lerp(desired,.08);camera.lookAt(target);}renderer.render(scene,camera);}

function renderEmpire(){
  const staffCost=850+state.staff*650;
  const upgrades=[
    ['parts','Parts depot','3600',state.buildings.parts,'Unlock recovery bonuses and the parts distribution department.'],
    ['engine','Engine works','4200',state.buildings.engine,'Rebuild and source 4-CYL, V6, V8, V10, V12, diesel, and turbo engines.'],
    ['crusher','Metal crusher','5100',state.buildings.crusher,'Earn a daily crusher contract for passive scrap revenue.'],
    ['land','Expand the yard','6200',state.buildings.land,'Increase vehicle capacity from 4 to 10 holding slots.']
  ];
  return panelHeader('OWNER’S OFFICE · BUSINESS SYSTEMS','Build your empire','Control operating capacity, improve recovery, and hire the crew needed to scale beyond a single north-lot operation.')+`<div class="stat-grid"><div class="mini-stat"><small>YARD VALUE</small><b>${money(state.sales+state.cash)}</b></div><div class="mini-stat"><small>CREW</small><b>${state.staff} / 5</b></div><div class="mini-stat"><small>REPUTATION</small><b>${state.reputation} / 100</b></div></div><div class="section-label">PROPERTY & EQUIPMENT</div><div class="card-list">${upgrades.map(([key,name,cost,built,desc])=>`<article class="contract-card"><div class="panel-topline"><span>${name.toUpperCase()}</span><span class="engine-grade">${built?'INSTALLED':money(Number(cost))}</span></div><p class="card-meta">${desc}</p><button class="primary-btn" data-action="build" data-key="${key}" ${built?'disabled':''}>${built?'UPGRADE COMPLETE':'BUILD '+money(Number(cost))}</button></article>`).join('')}</div><div class="section-label">EMPLOYMENT & AUTOMATION</div><div class="contract-card"><div class="panel-topline"><span>YARD CREW</span><span class="engine-grade">${state.staff} HIRED</span></div><p class="card-meta">Staff reduce rebuild cost, earn operating wages, and can automate dismantling on the next day.</p><div class="inline-row"><button class="secondary-btn" data-action="hire" ${state.staff>=5?'disabled':''}>HIRE TECH · ${money(staffCost)}</button><button class="secondary-btn" data-action="automation" ${state.staff?'': 'disabled'}>${state.automation?'AUTOMATION ON':'AUTOMATION OFF'}</button></div></div><div class="section-label">DAILY OPERATIONS</div><button class="lime-btn" data-action="next-day" style="width:100%">ADVANCE TO DAY ${state.day+1} ↗</button>`;
}

function renderPanel(){
  if(!activePanel) return;
  const renderers={yard:renderYard,auction:renderAuction,workshop:renderWorkshop,market:renderMarket,empire:renderEmpire};
  $('#panelContent').innerHTML=(renderers[activePanel]||renderYard)();
}

function openPanel(name){
  activePanel=name;
  $('#panelWrap').classList.add('open');
  $('#panelWrap').setAttribute('aria-hidden','false');
  document.querySelectorAll('.dock-item').forEach(b=>b.classList.toggle('active',b.dataset.panel===name));
  renderPanel();
}

function closePanel(){
  activePanel=null;
  $('#panelWrap').classList.remove('open');
  $('#panelWrap').setAttribute('aria-hidden','true');
}

function toggleAutomation(){
  if(state.staff<1){notify('HIRE A YARD TECH FIRST');return;}
  state.automation=!state.automation;
  notify(state.automation?'CREW AUTOMATION ENABLED':'CREW AUTOMATION PAUSED');
  updateHUD();renderPanel();
}

function toggleCatalogMore(){
  const list=$('#catalogList');
  if(!list) return;
  const query=$('#catalogSearch')?.value||'';
  list.dataset.limit=String((Number(list.dataset.limit||24))+24);
  list.innerHTML=catalogRows(query,Number(list.dataset.limit));
}

function bulkRestock(){
  const catalogItem=CATALOG[Math.floor(Math.random()*CATALOG.length)];
  restock(catalogItem.id,5);
}

$('#panelScrim').addEventListener('click',closePanel);
$('#panelContent').addEventListener('click',(event)=>{
  const button=event.target.closest('[data-action]');
  if(!button) return;
  const action=button.dataset.action;
  const i=Number(button.dataset.i);
  if(action==='close')closePanel();
  if(action==='open')openPanel(button.dataset.panel);
  if(action==='dismantle')dismantleVehicle(i);
  if(action==='buy')buyVehicle(i);
  if(action==='engine-rebuild')rebuildEngine(i);
  if(action==='engine-sell')sellEngine(i);
  if(action==='source-core')sourceCore(i);
  if(action==='sell-part')sellPart(button.dataset.id,1);
  if(action==='restock')restock(button.dataset.id,1);
  if(action==='fulfill-order')fulfillOrder();
  if(action==='tab'){marketTab=button.dataset.tab;renderPanel();}
  if(action==='catalog-more')toggleCatalogMore();
  if(action==='bulk-restock')bulkRestock();
  if(action==='build')buildUpgrade(button.dataset.key);
  if(action==='hire')hireStaff();
  if(action==='automation')toggleAutomation();
  if(action==='next-day')nextDay();
});

$('#panelContent').addEventListener('input',(event)=>{
  if(event.target.id==='catalogSearch'){
    const list=$('#catalogList');
    if(list){list.dataset.limit='24';list.innerHTML=catalogRows(event.target.value,24);}
  }
});

document.querySelectorAll('.dock-item').forEach(button=>button.addEventListener('click',()=>{
  const name=button.dataset.panel;
  if(activePanel===name)closePanel();else openPanel(name);
}));

$('#missionAction').addEventListener('click',()=>{if(contractProgress()&&!state.contractDone){doContractReward();}else openPanel(state.contractDone?'empire':'yard');});
$('#missionCard').addEventListener('dblclick',()=>openPanel('empire'));
$('#contractRefresh').addEventListener('click',()=>notify(state.contractDone?'Contract completed — advance to the next day.':'Complete the current objective before refresh.'));
$('#dayBtn').addEventListener('click',nextDay);
$('#mapBtn').addEventListener('click',()=>{cameraMode=cameraMode==='yard'?'overhead':'yard';$('#cameraLabel').textContent=cameraMode==='yard'?'YARD VIEW':'OVERHEAD';notify(cameraMode==='yard'?'YARD CAMERA':'OVERHEAD CAMERA');});
$('#soundBtn').addEventListener('click',()=>{silent=!silent;$('#soundBtn').querySelector('b').textContent=silent?'SOUND OFF':'SOUND ON';notify(silent?'AMBIENT SOUND OFF':'AMBIENT SOUND ON');});
$('#onboardBtn').addEventListener('click',()=>{$('#onboard').classList.add('hidden');openPanel('auction');});

canvas.addEventListener('pointerdown',(event)=>{pointer={x:event.clientX,y:event.clientY};canvas.setPointerCapture?.(event.pointerId);});
canvas.addEventListener('pointermove',(event)=>{if(!pointer)return;const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;yaw+=dx*.006;pitch=clamp(pitch-dy*.004,.42,1.15);pointer={x:event.clientX,y:event.clientY};});
canvas.addEventListener('pointerup',()=>pointer=null);
canvas.addEventListener('pointercancel',()=>pointer=null);
canvas.addEventListener('wheel',(event)=>{zoom=clamp(zoom*(event.deltaY>0?.92:1.08),.72,1.65);});

window.addEventListener('resize',resize3D);
updateHUD();
if(localStorage.getItem('scrap-empire-onboard')!==null)$('#onboard').classList.add('hidden');
$('#onboardBtn').addEventListener('click',()=>localStorage.setItem('scrap-empire-onboard','seen'),{once:true});
boot3D();
