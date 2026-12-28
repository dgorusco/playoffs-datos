/* ===== MOTOR: clasificación y desempates oficiales de la NFL ===== */
function crearMotor(EQUIPOS, PARTIDOS){
  const T = Object.keys(EQUIPOS);
  const conf = t => EQUIPOS[t].conf, div = t => EQUIPOS[t].conf+EQUIPOS[t].div;
  const EPS = 1e-9;
  function calcular(jornada){
    const G = {}; T.forEach(t => G[t]=[]);
    PARTIDOS.forEach(([w,,,v,pv,l,pl]) => {
      if (w>jornada || pv==null || pl==null) return;
      G[v].push({r:l,f:pv,c:pl,w}); G[l].push({r:v,f:pl,c:pv,w});
    });
    const rec = gs => gs.reduce((a,g)=>{a[g.f>g.c?0:g.f<g.c?1:2]++;return a},[0,0,0]);
    const pct = r => {const n=r[0]+r[1]+r[2]; return n?(r[0]+r[2]/2)/n:0};
    const neto = gs => gs.reduce((s,g)=>s+g.f-g.c,0);
    const R={}; T.forEach(t=>R[t]=rec(G[t]));
    const P=t=>pct(R[t]);
    const suma=a=>a.reduce((x,r)=>[x[0]+r[0],x[1]+r[1],x[2]+r[2]],[0,0,0]);
    const sov=t=>pct(suma(G[t].filter(g=>g.f>g.c).map(g=>R[g.r])));
    const sos=t=>pct(suma(G[t].map(g=>R[g.r])));
    const pf=t=>G[t].reduce((s,g)=>s+g.f,0), pc=t=>G[t].reduce((s,g)=>s+g.c,0);
    const puesto=(t,L)=>1+L.filter(o=>pf(o)>pf(t)).length + 1+L.filter(o=>pc(o)<pc(t)).length;
    const deConf=t=>T.filter(o=>conf(o)===conf(t));
    const comunes=ts=>{let s=null;ts.forEach(t=>{const o=new Set(G[t].map(g=>g.r));s=s?new Set([...s].filter(x=>o.has(x))):o});return s};
    const contra=(t,s)=>G[t].filter(g=>s.has(g.r));

    const h2hDiv=ts=>{const s=new Set(ts);const v=ts.map(t=>contra(t,s));return v.some(x=>!x.length)?null:v.map(x=>pct(rec(x)))};
    const h2hWC=ts=>{
      if(ts.length===2) return h2hDiv(ts);
      const v=ts.map(t=>{const o=ts.filter(x=>x!==t).map(x=>rec(G[t].filter(g=>g.r===x)));
        if(o.some(r=>r[0]+r[1]+r[2]===0)) return 0;
        if(o.every(r=>r[0]>0&&!r[1]&&!r[2])) return 1;
        if(o.every(r=>r[1]>0&&!r[0]&&!r[2])) return -1; return 0});
      return v.some(x=>x)?v:null};
    const com=min=>ts=>{const s=comunes(ts);const v=ts.map(t=>contra(t,s));return v.some(x=>x.length<min)?null:v.map(x=>pct(rec(x)))};
    const comNeto=ts=>{const s=comunes(ts);return ts.map(t=>neto(contra(t,s)))};
    const cada=f=>ts=>ts.map(f);
    const pConf=t=>pct(rec(G[t].filter(g=>conf(g.r)===conf(t))));
    const pDiv=t=>pct(rec(G[t].filter(g=>div(g.r)===div(t))));
    const D=[['enfrentamiento directo',h2hDiv],['balance en la división',cada(pDiv)],['rivales comunes',com(1)],['balance en la conferencia',cada(pConf)],
      ['fuerza de las victorias',cada(sov)],['fuerza del calendario',cada(sos)],['puntos a favor y en contra (conferencia)',cada(t=>-puesto(t,deConf(t)))],
      ['puntos a favor y en contra (liga)',cada(t=>-puesto(t,T))],['diferencia de puntos con rivales comunes',comNeto],['diferencia de puntos',cada(t=>neto(G[t]))]];
    const W=[['enfrentamiento directo',h2hWC],['balance en la conferencia',cada(pConf)],['rivales comunes',com(4)],['fuerza de las victorias',cada(sov)],
      ['fuerza del calendario',cada(sos)],['puntos a favor y en contra (conferencia)',cada(t=>-puesto(t,deConf(t)))],['puntos a favor y en contra (liga)',cada(t=>-puesto(t,T))],
      ['diferencia de puntos en la conferencia',cada(t=>neto(G[t].filter(g=>conf(g.r)===conf(t))))],['diferencia de puntos',cada(t=>neto(G[t]))]];
    // Devuelve el mejor de un grupo empatado; si cae alguno, se vuelve a empezar desde el primer criterio
    function mejor(ts,reglas){
      let vivos=ts.slice(),por=null;
      reinicio: while(vivos.length>1){
        for(const [n,f] of reglas){
          const v=f(vivos); if(!v) continue;
          const m=Math.max(...v), q=vivos.filter((_,i)=>v[i]>m-EPS);
          if(q.length<vivos.length){vivos=q;por=n;continue reinicio}
        }
        vivos=[vivos.sort()[0]];por='sorteo';
      }
      return [vivos[0],por];
    }
    const ordDiv={};
    [...new Set(T.map(div))].forEach(d=>{
      let q=T.filter(t=>div(t)===d),o=[];
      while(q.length){const m=Math.max(...q.map(P));const[b]=mejor(q.filter(t=>P(t)>m-EPS),D);o.push(b);q=q.filter(t=>t!==b)}
      ordDiv[d]=o;
    });
    const razon={};
    function ordenar(lista){ // solo compite el mejor de cada división en cada paso
      let q=lista.slice(),o=[];
      while(q.length){
        const m=Math.max(...q.map(P)), e=q.filter(t=>P(t)>m-EPS);
        const cab=[...new Set(e.map(div))].map(d=>ordDiv[d].find(t=>e.includes(t)));
        const[b,por]=mejor(cab,W);
        if(por){razon[b]={por,sobre:cab.filter(t=>t!==b)}}
        o.push(b);q=q.filter(t=>t!==b);
      }
      return o;
    }
    const res={};
    ['AFC','NFC'].forEach(c=>{
      const L=Object.keys(ordDiv).filter(d=>d.startsWith(c)).map(d=>ordDiv[d][0]);
      res[c]=[...ordenar(L),...ordenar(T.filter(t=>conf(t)===c&&!L.includes(t)))];
    });
    return {orden:res,balance:R,razon,divisiones:ordDiv};
  }
  return {calcular};
}
