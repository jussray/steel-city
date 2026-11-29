// Run: node tests/verify_playable_vehicle.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function extract(src,start,end){const a=src.indexOf(start),b=src.indexOf(end,a+start.length);if(a<0||b<a)throw Error("Source anchor missing: "+start);return src.slice(a,b);}
function check(data){if(!Array.isArray(data)||data.length%30)throw Error("Invalid triangle buffer");let sloped=0,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],colors=new Set(),glow=0;for(let i=0;i<data.length;i+=10){const v=data.slice(i,i+10);if(v.some(n=>!Number.isFinite(n)))throw Error("Nonfinite geometry");for(let a=0;a<3;a++){min[a]=Math.min(min[a],v[a]);max[a]=Math.max(max[a],v[a]);}const normal=v.slice(3,6);if(Math.abs(Math.hypot(...normal)-1)>.00001)throw Error("Degenerate triangle normal");if(normal.filter(n=>Math.abs(n)>.08).length>=2)sloped++;colors.add(v.slice(6,9).join(","));if(v[9]>.5)glow++;}if(sloped<100||colors.size<6||glow<12||max[1]<1.3||min[1]<-.001||data.length/10>2500)throw Error("Insufficient realistic geometry: "+JSON.stringify({sloped,colors:colors.size,glow,min,max,vertices:data.length/10}));return {vertices:data.length/10,sloped,colors:colors.size,glow,bounds:[min,max]};}
const prefix=extract(source,"const c=(h)","const STEEL_HILL=");
const helper=extract(source,'// BEGIN playable street vehicle v1','// END playable street vehicle v1');
const wrapper=extract(source,'function vehicle(x,z,color)','\nfor(const v of');
const result=check(new Function(prefix+'\n'+helper+'\n'+wrapper+'\n'+"const world=new Mesh(); vehicle(0,0,'#536477'); return world.v;")());
console.log(JSON.stringify(result));
