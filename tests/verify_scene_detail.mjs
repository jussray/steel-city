import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const start=html.indexOf('function tree(x,z){'),end=html.indexOf('\nfor(let z=-30;',start);
const cs=html.indexOf('function vehicle(x,z,color){'),ce=html.indexOf('\nfor(const v of',cs);
assert.ok(start>=0&&end>start&&cs>=0&&ce>cs);
const calls=[];const world=Object.fromEntries(['rod','pyramid','box','ellipsoid','quad'].map(k=>[k,(...a)=>calls.push([k,...a])]));let randomCalls=0;const R=(a,b)=>{randomCalls++;return(a+b)/2;};
new Function('world','R',html.slice(start,end)+'\n'+html.slice(cs,ce)+'\ntree(2,3);vehicle(5,6,"#112233");')(world,R);
assert.equal(randomCalls,6,'tree must preserve seeded random stream');
assert.equal(calls.filter(x=>x[0]==='ellipsoid').length,14,'rounded tree canopy and vehicle wheels');
assert.equal(calls.filter(x=>x[0]==='quad').length,5,'tapered car cabin faces');
console.log('Scene geometry contract verified');

const ms=html.indexOf('const c=(h)=>'),me=html.indexOf('const STEEL_HILL=',ms);
const fs=html.indexOf('function addFacadeFinish('),fe=html.indexOf('function tower(',fs);
const ss=html.indexOf('function addStreetFinish('),se=html.indexOf('// Dark river',ss);
assert.ok(ms>=0&&me>ms&&fs>=0&&fe>fs&&ss>=0&&se>ss,'scene detail must be implemented');
const {Mesh,addFacadeFinish,addStreetFinish}=new Function(html.slice(ms,me)+html.slice(fs,fe)+html.slice(ss,html.indexOf('addStreetFinish(world);',ss))+';return {Mesh,addFacadeFinish,addStreetFinish};')();
const facade=new Mesh(),street=new Mesh();
const faces=addFacadeFinish(facade,0,0,10,8,24,2);
const paving=addStreetFinish(street);
assert.equal(faces,40);
assert.ok(paving>100&&paving<200);
assert.equal(facade.v.length,faces*360);
assert.equal(street.v.length,paving*360);
for(let i=0;i<street.v.length;i+=10){
 assert.ok(street.v.slice(i,i+10).every(Number.isFinite));
 assert.ok(street.v[i+1]<.02&&street.v[i+1]>-.07,'street stays flush with roadway');
}
for(let i=0;i<facade.v.length;i+=10){
 assert.ok(Math.abs(facade.v[i])<=5.08&&Math.abs(facade.v[i+2])<=4.08,'trim remains shallow');
 assert.ok(facade.v[i+1]>3&&facade.v[i+1]<24,'trim avoids doors and rooftops');
}
console.log('Facade and street mesh bounds verified');

const shadowStart=html.indexOf('function sceneContactShadow('),shadowEnd=html.indexOf('function yGround(',shadowStart);
assert.ok(shadowStart>=0&&shadowEnd>shadowStart,'contact shadow data must exist');
const shadow=new Function(html.slice(shadowStart,shadowEnd)+';return sceneContactShadow;')();
assert.equal(shadow(2,0,4,0,true).join(','),'2,0,4,1');
assert.equal(shadow(2,7,4,6,true)[3],1-1/3);
assert.equal(shadow(2,9,4,6,true)[3],0);
assert.equal(shadow(2,0,4,0,false)[3],0);
assert.ok(html.includes('uniform vec4 uContactShadow;')&&html.includes('gl.uniform4fv(loc.contactShadow,sceneContactShadow('));
assert.ok(html.includes('lit*=1.0-contact*0.42;'),'contact occlusion must affect actual world shading');
console.log('Contact shadow state and renderer binding verified');

const ps=html.indexOf('function steelHeroPose('),pe=html.indexOf('function renderHero(',ps);
assert.ok(ps>=0&&pe>ps,'shared hero pose must exist');
const pose=new Function(html.slice(ps,pe)+';return steelHeroPose;')();
const p=pose(Math.PI/2,1,false,0),left=p.limb(-1),right=p.limb(1);
assert.equal(left.leg,-right.leg);assert.equal(left.arm,-left.leg);
assert.ok(left.stepY>=0&&right.stepY>0);
assert.equal(pose(3,1,true,0).wave,0);
assert.equal(Math.abs(pose(3,0,false,0).limb(1).armZ),0);
assert.equal(pose(3,0,false,0).bob,.04);
assert.ok(html.includes('p.y+pose.bob+ly')&&html.includes('base=p.y+pose.bob'));
assert.ok(html.includes('vE=max(aE,0.0)')&&html.includes('if(aE<-.5)')&&html.includes('gl.uniform1f(loc.windTime,state.t)'));
console.log('Shared armor gait and explicitly tagged foliage wind binding verified');

const ws=html.indexOf('function addRiverSurface('),we=html.indexOf('addRiverSurface(world,',ws);
assert.ok(ws>=0&&we>ws,'actual river surface must exist');
const river=new Function(html.slice(ws,we)+';return addRiverSurface;')();
const riverMesh=new Mesh();river(riverMesh,0,-48,160,27);
assert.equal(riverMesh.v.length,360);
for(let i=0;i<riverMesh.v.length;i+=10){
 assert.equal(riverMesh.v[i+9],-2,'water material tag');
 assert.ok(riverMesh.v[i+1]<=-.109&&riverMesh.v[i+1]>=-.25,'water stays below bridge deck');
}
assert.ok(html.includes('vWater=step(aE,-1.5)')&&html.includes('if(aE> -1.5)'));
assert.ok(html.includes('lit=mix(lit,riverColor,waterMask);')&&html.includes('uTime*1.35'));
console.log('River surface elevation and animated material binding verified');

const rainStart=html.indexOf('function addSteelRain('),rainEnd=html.indexOf('const steelRainMotion=',rainStart);
assert.ok(rainStart>=0&&rainEnd>rainStart,'rain mesh function exists');
const addRain=new Function(html.slice(rainStart,rainEnd)+';return addSteelRain;')();
const wetFrame=new Mesh(),laterFrame=new Mesh(),quietFrame=new Mesh(),coveredFrame=new Mesh();
const rainPlayer={x:0,y:0,z:0};
const rainCount=addRain(wetFrame,rainPlayer,1,true,()=>false);
assert.ok(rainCount>20&&rainCount<=49,'bounded rain particles');
assert.equal(addRain(quietFrame,rainPlayer,1,false,()=>false),0);
assert.equal(quietFrame.v.length,0);
assert.equal(addRain(coveredFrame,rainPlayer,1,true,()=>true),0);
assert.equal(coveredFrame.v.length,0);
addRain(laterFrame,rainPlayer,1.1,true,()=>false);
assert.ok(wetFrame.v.length>0&&wetFrame.v.length<=49*240);
assert.ok(wetFrame.v.some((v,i)=>i%10===1&&Math.abs(v-laterFrame.v[i])>.01),'rain falls over time');
for(let i=0;i<wetFrame.v.length;i+=10){
 assert.ok(wetFrame.v.slice(i,i+10).every(Number.isFinite));
 assert.ok(wetFrame.v[i+1]>.5&&wetFrame.v[i+1]<9.3);
}
assert.ok(html.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
assert.ok(html.includes('addSteelRain(dynamic,state.pos,state.t,'));
console.log('Deterministic world-space rain, occlusion, and motion opt-out verified');

const roomStart=html.indexOf('function addWindowDetail('),roomEnd=html.indexOf('function tower(',roomStart);
assert.ok(roomStart>=0&&roomEnd>roomStart,'window detail geometry exists');
const windows=new Function(html.slice(roomStart,roomEnd)+';return addWindowDetail;')();
const litWindow=new Mesh(),darkWindow=new Mesh();
assert.equal(windows(litWindow,0,3,5,1,.65),3);
assert.equal(windows(darkWindow,0,3,5,-1,.15),2);
assert.equal(litWindow.v.length,1080);
assert.equal(darkWindow.v.length,720);
for(let i=0;i<litWindow.v.length;i+=10){
 assert.ok(litWindow.v.slice(i,i+10).every(Number.isFinite));
 assert.ok(Math.abs(litWindow.v[i])<=.34&&litWindow.v[i+1]>=2.75&&litWindow.v[i+1]<=3.25&&litWindow.v[i+2]>5&&litWindow.v[i+2]<5.12);
}
assert.ok(html.includes('addWindowDetail(world,x+xx,yy,z+d/2,1,emission)'));
console.log('Lit window framing and interior silhouette mesh bounds verified');

const pedStart=html.indexOf('function addSteelPedestrians('),pedEnd=html.indexOf('function addSteelRain(',pedStart);
assert.ok(pedStart>=0&&pedEnd>pedStart,'pedestrian geometry exists');
const addPeople=new Function(html.slice(pedStart,pedEnd)+';return addSteelPedestrians;')();
const people=new Mesh(),peopleLater=new Mesh(),peopleOff=new Mesh(),peopleBlocked=new Mesh();
const count=addPeople(people,{x:0,y:0,z:0},0,true,()=>false);
assert.ok(count>0&&count<=12,'bounded local crowd');
assert.equal(addPeople(peopleOff,{x:0,y:0,z:0},0,false,()=>false),0);
assert.equal(addPeople(peopleBlocked,{x:0,y:0,z:0},0,true,()=>true),0);
assert.equal(peopleOff.v.length,0);assert.equal(peopleBlocked.v.length,0);
addPeople(peopleLater,{x:0,y:0,z:0},.1,true,()=>false);
assert.ok(people.v.some((v,i)=>i%10===2&&Math.abs(v-peopleLater.v[i])>.01),'moving crowd geometry');
assert.ok(people.v.length<=12*5000);
for(let i=0;i<people.v.length;i+=10){
 assert.ok(people.v.slice(i,i+10).every(Number.isFinite));
 assert.ok(Math.abs(people.v[i])>=7.2&&Math.abs(people.v[i])<=8.8,'pedestrians remain on sidewalks');
}
assert.ok(html.includes('addSteelPedestrians(dynamic,state.pos,steelRainMotion.matches?0:state.t,'));
assert.ok(html.includes('lit*=1.0+sidewalkMask*nearDetail*'));
console.log('Local sidewalk crowd, deterministic motion and sidewalk material binding verified');

const castMaraAnchors=[...html.matchAll(/\{name:'Mara',x:([\d.-]+),z:([\d.-]+),color:/g)].map(m=>[Number(m[1]),Number(m[2])]);
assert.equal(castMaraAnchors.length,2,'both renderer cast anchors');
assert.equal(castMaraAnchors[0].join(','),castMaraAnchors[1].join(','),'WebGL and fallback agree');
for(const [x,z] of castMaraAnchors){
 assert.ok(Math.hypot(x,z-27)>=3,'starting cast meshes must have space between them');
 assert.ok(Math.hypot(x,z-27)<8,'Mara remains within starting interaction range');
 assert.ok(Math.hypot(x-4.6,z-24.4)>1.5,'Mara stays clear of Market Square clock');
}
assert.equal(html.split('near(0,27)').length-1,2,'preserve existing first-act interaction');
console.log('Opening cast separation and mission reach verified');

const lightStart=html.indexOf('function towerWindowEmission('),lightEnd=html.indexOf('function tower(',lightStart);
assert.ok(lightStart>=0&&lightEnd>lightStart,'bounded tower window lighting must exist');
const emission=new Function(html.slice(lightStart,lightEnd)+';return towerWindowEmission;')();
assert.equal(emission(0),.075);
assert.equal(emission(.23),.075);
assert.equal(emission(.5),.24);
assert.equal(emission(.77),.24);
assert.equal(emission(1),.38);
for(let i=0;i<=100;i++){assert.ok(emission(i/100)>=.075&&emission(i/100)<=.38);}
const towerStart=html.indexOf('function tower('),towerEnd=html.indexOf('function ',towerStart+15);
assert.ok(towerStart>=0&&towerEnd>towerStart);
assert.ok(html.includes('const emission=towerWindowEmission(rand())'),'preserve one seeded brightness draw');
assert.ok(html.includes('towerWindowEmission(((xx*17+yy*13)%23+23)%23/23)'),'back windows use deterministic variation');
assert.ok(html.includes('if(emission>=.30)'),'bright windows retain interior silhouettes');
console.log('Bounded varied window emission and deterministic seed usage verified');

const plateStart=html.indexOf('function addBeveledArmorPlate('),plateEnd=html.indexOf('function renderArmorFinish(',plateStart);
assert.ok(plateStart>=0&&plateEnd>plateStart,'actual bevel plate builder must exist');
const plate=new Function(html.slice(plateStart,plateEnd)+';return addBeveledArmorPlate;')();
const armorPlate=new Mesh();plate(armorPlate,1,2,3,.35,.27,.2,'#33507a',.1);
assert.equal(armorPlate.v.length,1920,'bounded closed plate geometry');
let planar=0,angled=0;
for(let i=0;i<armorPlate.v.length;i+=10){
 const [x,y,z,nx,ny,nz]=armorPlate.v.slice(i,i+6);
 assert.ok(armorPlate.v.slice(i,i+10).every(Number.isFinite));
 assert.ok(Math.abs(x-1)<=.350001&&Math.abs(y-2)<=.270001&&Math.abs(z-3)<=.200001);
 assert.ok((x-1)*nx+(y-2)*ny+(z-3)*nz>0,'outward plate winding');
 assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<1e-6,'unit plate normal');
 if([nx,ny,nz].filter(v=>Math.abs(v)>.01).length===1)planar++;else angled++;
}
assert.ok(planar>40&&angled>40,'flat panels and chamfered edges');
assert.ok(html.includes('plate(side*.59,1.99,.01,')&&html.includes('plate(0,1.68,-.271,'));
assert.ok(html.includes('plate(side*.23,.33+limb.stepY,-.12+limb.stepZ,'));
console.log('Faceted armor panels, normal winding, and gait binding verified');

const shaderStart=html.indexOf('const F=`'),shaderEnd=html.indexOf('`;',shaderStart);
assert.ok(shaderStart>=0&&shaderEnd>shaderStart);
const fragment=html.slice(shaderStart,shaderEnd);
for(const [guard,first,last] of [
 ['if(facade>0.0){','vec2 wallUv=','lit=mix(lit,lit*(.90+.11*patina-.20*clamp(grout,0.0,1.0)),facade*.75);'],
 ['if(windowGlass>0.0){','float glassFresnel=','lit+=windowGlass*'],
 ['if(ground>0.0){','float pooling=','lit=mix(lit,wetSurface,ground*.91);'],
 ['if(sidewalkMask>0.0){','float slab=','lit*=1.0+sidewalkMask*nearDetail*'],
 ['if(waterMask>0.0){','float waveA=','lit=mix(lit,riverColor,waterMask);']
]){
 const g=fragment.indexOf(guard),a=fragment.indexOf(first),z=fragment.indexOf(last);
 assert.ok(g>=0&&a>g&&z>a&&fragment.indexOf('}',z)>z,'expensive material work must be gated: '+guard);
}
assert.ok(fragment.includes('float fog=smoothstep(49.0,151.0,distance(vPos,uCam))'),'fog preserved');
console.log('Zero-contribution material branches gated without removing effects');

const perfStart=html.indexOf('// BEGIN steel render optimization helpers'),perfEnd=html.indexOf('// END steel render optimization helpers',perfStart);
assert.ok(perfStart>=0&&perfEnd>perfStart,'static culling helpers required');
const perfSource=html.slice(perfStart,perfEnd);
const {buildStaticBatches,steelFrustumPlanes,steelBatchVisible,steelVisibleRanges}=new Function(perfSource+';return {buildStaticBatches,steelFrustumPlanes,steelBatchVisible,steelVisibleRanges};')();
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],planes=steelFrustumPlanes(identity,identity);
const tri=(x,y,z)=>[x,y,z,0,1,0,1,1,1,0,x+.1,y,z,0,1,0,1,1,1,0,x,y+.1,z,0,1,0,1,1,1,0];
const batches=buildStaticBatches([...tri(0,0,0),...tri(4,0,0),...tri(.1,0,0),...tri(0,.1,0)],3);
assert.equal(batches.length,4);
assert.equal(batches.reduce((n,b)=>n+b.count,0),12);
assert.ok(steelBatchVisible(batches[0],planes));assert.ok(!steelBatchVisible(batches[1],planes));
assert.equal(JSON.stringify(steelVisibleRanges(batches,planes)),JSON.stringify([{first:0,count:3},{first:6,count:6}]));
assert.ok(steelBatchVisible(buildStaticBatches(tri(1.05,0,0),3)[0],planes),'wind padding avoids edge pop');
const shifted=identity.slice();shifted[12]=-4;
assert.ok(steelBatchVisible(batches[1],steelFrustumPlanes(identity,shifted)));
assert.ok(!steelBatchVisible(batches[0],steelFrustumPlanes(identity,shifted)));
assert.ok(html.includes('drawBuffer(sbuf,worldBuf.length/10,ranges)'));
console.log('Conservative static visibility and draw ordering verified');

assert.ok(perfSource.includes('function steelPrimitiveCache('),'primitive cache required');
const makeCache=new Function(perfSource+';return steelPrimitiveCache;')();
const cache=makeCache(2);let builds=0;
const a0=cache.get('one',()=>({n:++builds})),a1=cache.get('one',()=>({n:++builds}));
assert.equal(a0.hit,false);assert.equal(a1.hit,true);assert.equal(a0.mesh,a1.mesh);assert.equal(builds,1);
cache.get('two',()=>({n:++builds}));cache.get('three',()=>({n:++builds}));assert.equal(cache.size(),2);
assert.equal(cache.get('one',()=>({n:++builds}),false).hit,false);
const direct=new Mesh(),origin=new Mesh();
direct.ellipsoid(1,2,3,.27,.31,.28,'#5a3826',0,12,6);origin.ellipsoid(0,0,0,.27,.31,.28,'#5a3826',0,12,6);
assert.equal(direct.v.length,origin.v.length);
for(let i=0;i<direct.v.length;i++)assert.ok(Math.abs(direct.v[i]-(origin.v[i]+(i%10===0?1:i%10===1?2:i%10===2?3:0)))<1e-9,'cached primitive translation preserves vertices/normals');
assert.ok(html.includes('append(item.mesh,x,y,z)'));
console.log('Bounded armor primitive reuse and geometry equivalence verified');

assert.ok(perfSource.includes('function steelDynamicStaging('),'dynamic staging required');
const staging=new Function(perfSource+';return steelDynamicStaging;')()();
const first=staging.write([1,2,3]),second=staging.write([4,5]);
assert.equal(first.grew,true);assert.equal(second.grew,false);assert.equal(first.data.buffer,second.data.buffer);
assert.equal(second.data.length,2);assert.equal(second.data[1],5);assert.equal(second.capacity,1024);
const grown=staging.write(Array(1025).fill(7));assert.equal(grown.grew,true);assert.equal(grown.capacity,2048);assert.equal(grown.data.length,1025);
assert.equal(staging.write([]).data.length,0);
assert.ok(html.includes('gl.bufferSubData(gl.ARRAY_BUFFER,0,stage.data)'));
console.log('Dynamic buffer capacity reuse and exact upload range verified');

assert.ok(perfSource.includes('function steelAdaptiveResolution('),'adaptive resolution controller required');
const adaptiveFactory=new Function(perfSource+';return steelAdaptiveResolution;')();
const adaptive=adaptiveFactory(true),fixed=adaptiveFactory(false);
let stamp=0;
for(let i=0;i<120;i++){stamp+=100;adaptive.observe(stamp,true);fixed.observe(stamp,true);}
assert.ok(adaptive.scale()<1&&adaptive.scale()>=.65);
assert.equal(fixed.scale(),1);
for(let i=0;i<200;i++){stamp+=100;adaptive.observe(stamp,true);}
assert.equal(adaptive.scale(),.65);
const floor=adaptive.scale();adaptive.observe(stamp+100000,false);stamp+=100000;
assert.equal(adaptive.observe(stamp,true),floor,'hidden/pause must not cause quality drop');
for(let i=0;i<2500;i++){stamp+=16;adaptive.observe(stamp,true);}
assert.equal(adaptive.scale(),1,'sustained recovery restores full resolution');
assert.ok(html.includes('steelAdaptive.observe(ts,state.started&&!state.paused&&!document.hidden)'));
assert.ok(html.includes("get('resolution')==='adaptive'"));
console.log('Opt-in adaptive resolution bounds, hysteresis, and pause recovery verified');
