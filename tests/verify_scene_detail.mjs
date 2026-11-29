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
