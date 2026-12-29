// Que puede decidirse en la jornada abierta: combinaciones de 1 a 3 resultados que aseguran o descartan algo.
// Se comprueban contra miles de finales de temporada con los desempates de la NFL. Los empates no se listan.
const fs=require('fs'),D=__dirname+'/';eval(fs.readFileSync(D+'engine.js','utf8')+';globalThis.crearMotor=crearMotor');
const EQ=JSON.parse(fs.readFileSync(D+'t.json')),G=JSON.parse(fs.readFileSync(process.argv[2])).partidos,N=+process.argv[3]||160000;
let s=20261229;const U=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const jug=p=>p[4]!=null&&p[6]!=null,fix=G.filter(jug),rest=G.filter(p=>!jug(p)),w=Math.min(...rest.map(p=>p[0]));
const act=rest.map((p,i)=>p[0]===w?i:-1).filter(i=>i>=0),sim=rest.map(p=>p.slice()),M=crearMotor(EQ,[...fix,...sim]),T=Object.keys(EQ);
const bits=new Uint32Array(N),v={};T.forEach(t=>v[t]=[new Uint8Array(N),new Uint8Array(N),new Uint8Array(N)]);
for(let k=0;k<N;k++){let b=0;
  sim.forEach(p=>{const m=(1+Math.floor(U()*24))*(U()<.5?1:-1),x=10+Math.floor(U()*25);p[4]=x+(m<0?-m:0);p[6]=x+(m>0?m:0)});
  act.forEach((g,j)=>{if(sim[g][6]>sim[g][4])b|=1<<j});bits[k]=b>>>0;
  const o=M.calcular(18).orden;['AFC','NFC'].forEach(c=>o[c].slice(0,7).forEach((t,i)=>{v[t][0][k]=1;if(i<4)v[t][1][k]=1;if(!i)v[t][2][k]=1}))}
const L=[];act.forEach((g,j)=>{L.push([rest[g][3],j,0],[rest[g][5],j,1])});
const combos=[];for(let a=0;a<L.length;a++){combos.push([a]);for(let b=a+1;b<L.length;b++){if(L[a][1]===L[b][1])continue;combos.push([a,b]);for(let c=b+1;c<L.length;c++)if(L[c][1]!==L[a][1]&&L[c][1]!==L[b][1])combos.push([a,b,c])}}
combos.sort((a,b)=>a.length-b.length);
const mv=combos.map(c=>{let m=0,x=0;c.forEach(i=>{m|=1<<L[i][1];if(L[i][2])x|=1<<L[i][1]});return [m>>>0,x>>>0]});
const out=[];
T.forEach(t=>[[0,1,'PO'],[0,0,'FUERA'],[1,1,'DIV'],[2,1,'N1']].forEach(([k,val,n])=>{
  const bad=new Set();let si=0;for(let i=0;i<N;i++)if(v[t][k][i]!==val)bad.add(bits[i]);else si++;
  if(!bad.size||!si)return;                       // ya resuelto, o imposible
  const B=[...bad],E=[];
  combos.forEach((c,q)=>{if(E.some(e=>e.every(i=>c.includes(i))))return;const[m,x]=mv[q];for(const b of B)if(((b&m)>>>0)===x)return;E.push(c)});
  if(E.length)out.push([t,n,E.slice(0,6).map(e=>e.map(i=>L[i][0]))])}));
console.log(JSON.stringify(out));
