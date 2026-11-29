import fs from 'node:fs';
const source=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
function extract(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<i)throw Error("Missing source anchor "+a);return s.slice(i,j);}
function probe(code){return new Function(`const boxes=[],rods=[],buildings=[];let calls=0;const rand=()=>{calls++;return .5};const world={box:(...p)=>boxes.push(p),rod:(...p)=>rods.push(p)};`+code+`tower(0,0,8,9,14,'#334455','#e0b86d');return {boxes,buildings,calls,rods};`)();}
function check(v){const small=v.boxes.filter(p=>p[3]<1&&p[4]<1&&p[5]<1&&p[6]==='#697a87').length;const courses=v.boxes.filter(p=>p[4]===.09).length;if(small<100||courses<8||v.boxes.length>1100||v.buildings.length!==1||JSON.stringify(v.buildings[0])!==JSON.stringify({x:0,z:0,w:8,d:9,h:14})||!v.boxes.every(p=>p.slice(0,6).every(Number.isFinite)&&p[3]>0&&p[4]>0&&p[5]>0))throw Error(JSON.stringify({small,courses,boxes:v.boxes.length}));return {frames:small,courses,boxes:v.boxes.length,collisionVolumes:v.buildings.length,randomCalls:v.calls};}
const result=check(probe(extract(source,'// BEGIN playable architecture v1','const towers=')));
if(result.randomCalls!==150)throw Error('Random stream changed');
console.log(JSON.stringify(result));
