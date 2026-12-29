const fs=require('fs');eval(fs.readFileSync('engine.js','utf8')+';globalThis.crearMotor=crearMotor');
const EQ=JSON.parse(fs.readFileSync('t.json')),G=JSON.parse(fs.readFileSync('games.json')),SP=JSON.parse(fs.readFileSync('sp.json'));
const T=Object.keys(EQ),N=+process.argv[2]||20000,[W0,W1]=(process.argv[3]||'1-16').split('-').map(Number);
let s=12345;const U=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const Z=()=>Math.sqrt(-2*Math.log(1-U()))*Math.cos(6.283185307*U());
const HF=1.7,SD=13;
const jug=p=>p[4]!=null&&p[6]!=null;const out={};
for(let w=W0;w<=W1;w++){
  const base=G.filter(p=>p[0]<=w&&jug(p)),R={};T.forEach(t=>R[t]=0);
  for(let k=0;k<60;k++){const a={},n={};T.forEach(t=>{a[t]=0;n[t]=5});   // regularizado a la media
    base.forEach(p=>{const m=Math.max(-24,Math.min(24,p[6]-p[4]))-HF;a[p[5]]+=m+R[p[3]];n[p[5]]++;a[p[3]]+=-m+R[p[5]];n[p[3]]++});T.forEach(t=>R[t]=a[t]/n[t])}
  const rest=G.filter(p=>!(p[0]<=w&&jug(p))),fijos=G.filter(p=>p[0]<=w&&jug(p));
  const sim=rest.map(p=>p.slice()),M=crearMotor(EQ,[...fijos,...sim]);
  const ver=rest.map((p,i)=>p[0]<=w+1?i:-1).filter(i=>i>=0);
  const c={},cnt=ver.map(()=>[0,0]),cg=ver.map(()=>[{},{}]);const cero=()=>[0,0,0];T.forEach(t=>{c[t]=cero();cg.forEach(x=>{x[0][t]=cero();x[1][t]=cero()})});
  const sdR=1.5+4/Math.sqrt(w);
  for(let k=0;k<N;k++){
    const e={};T.forEach(t=>e[t]=R[t]+Z()*sdR);
    sim.forEach((p,i)=>{const q=rest[i],l=q[0]<=w+1?SP[q[0]+'_'+q[3]+'_'+q[5]]:null;let m=Math.round((l!=null?l:e[p[5]]-e[p[3]]+HF)+Z()*SD);if(!m)m=U()<.5?1:-1;const tot=44+Math.round(Z()*9);p[6]=Math.max(0,Math.round((tot+m)/2));p[4]=p[6]-m;if(p[4]<0){p[6]-=p[4];p[4]=0}});
    const r=M.calcular(18).orden;const inn=[];['AFC','NFC'].forEach(x=>r[x].slice(0,7).forEach((t,i)=>inn.push([t,i])));
    inn.forEach(([t,i])=>{c[t][0]++;if(i<4)c[t][1]++;if(!i)c[t][2]++});
    ver.forEach((gi,j)=>{const h=sim[gi][6]>sim[gi][4]?0:1;cnt[j][h]++;inn.forEach(([t,i])=>{const v=cg[j][h][t];v[0]++;if(i<4)v[1]++;if(!i)v[2]++})});
  }
  const P={};T.forEach(t=>P[t]=c[t].map(x=>x/N));
  const peso=[1,.6,.8];
  const imp=ver.map((gi,j)=>{const p=rest[gi],L=[];T.forEach(t=>[0,1,2].forEach(k=>{const a=cg[j][0][t][k]/cnt[j][0],b=cg[j][1][t][k]/cnt[j][1];L.push([Math.abs(a-b)*peso[k],k,t,a,b])}));L.sort((x,y)=>y[0]-x[0]);
    return {w:p[0],v:p[3],l:p[5],pl:cnt[j][0]/N,top:L.slice(0,4),eq:[p[3],p[5]].map(t=>{const x=L.find(y=>y[2]===t),l=t===p[5];return [t,x[1],l?x[3]:x[4],l?x[4]:x[3],P[t][x[1]],x[0]]})}}).sort((a,b)=>b.top[0][0]-a.top[0][0]);
  out[w]={P,imp};
}
fs.writeFileSync('sim'+W0+'.json',JSON.stringify(out));
if(W1===16){const {P,imp}=out[16];console.log(T.filter(t=>P[t][0]>0).map(t=>t+' '+P[t].map(x=>(x*100).toFixed(1)).join('/')).join('\n'));
imp.forEach(g=>console.log(g.w,g.v,'@',g.l,'local',(g.pl*100).toFixed(0),g.top.map(x=>`${x[2]} ${['PO','DIV','N1'][x[1]]} ${(x[3]*100).toFixed(0)}/${(x[4]*100).toFixed(0)}`).join(' | ')))}
