#!/usr/bin/env python3
"""Actualiza datos.json. Uso (desde la raiz del repositorio):
  python3 calculo/actualizar.py [--csv fichero] [--resultado NYG@DET=20-24 ...] [--prob CIN=99.5,PIT=81 ]
                                [--marca DET=Y ...] [--eliminado GB ...] [--sims 60000]
- Descarga los resultados de nflverse. --resultado anade un marcador (visitante@local=puntos) que aun no este alli.
- jornadaActual es la ultima jornada COMPLETA. La web abre sola la siguiente y la muestra como provisional.
- Con la siguiente jornada a medias, porcentajes, influencia, marcas y eliminados se guardan con el numero de esa jornada.
- --prob: % de play offs publicados por NFL.com (jornada en juego, o la ultima completa). Sin --prob, y si no los hay ya, usa la simulacion ("estimacion").
- --horario WC:KC@BUF=2027-01-16T16:30 pone o corrige la fecha de un partido de play offs (hora del Este de EE. UU.) si nflverse no la trae.
- --marca X/Y/Z y --eliminado se aplican a esa misma jornada.
Imprime un resumen y si ha habido cambios."""
import argparse,csv,io,json,subprocess,datetime,zoneinfo,pathlib,urllib.request,sys
R=pathlib.Path(__file__).resolve().parent.parent;C=R/'calculo'
a=argparse.ArgumentParser();a.add_argument('--csv');a.add_argument('--resultado',action='append',default=[]);a.add_argument('--prob');a.add_argument('--marca',action='append',default=[]);a.add_argument('--eliminado',action='append',default=[]);a.add_argument('--horario',action='append',default=[]);a.add_argument('--sims',type=int,default=60000);a=a.parse_args()
antes=(R/'datos.json').read_text();D=json.loads(antes)
txt=open(a.csv).read() if a.csv else urllib.request.urlopen('https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv',timeout=60).read().decode()
eq=lambda t:{'LA':'LAR'}.get(t,t);num=lambda x:int(float(x)) if x not in('','NA') else None
filas=[g for g in csv.DictReader(io.StringIO(txt)) if g['season']=='2026']
extra={}
for r in a.resultado:
    g,m=r.split('=');v,l=g.split('@');x,y=m.split('-');extra[(eq(v),eq(l))]=(int(x),int(y))
sp=json.loads((C/'sp.json').read_text());reg=[];po=[];ag=[];usados=set()
T=json.loads((C/'t.json').read_text())
prev={(p[0],p[3],p[5]):p for p in D['partidos']}
for g in filas:
    v,l,w=eq(g['away_team']),eq(g['home_team']),int(g['week']);x,y=num(g['away_score']),num(g['home_score'])
    if g['game_type']=='REG':
        if x is None and (v,l) in extra: x,y=extra[(v,l)];usados.add((v,l))
        q=prev.get((w,v,l))
        if x is None and q and q[4] is not None: x,y=q[4],q[6]   # nunca se borra un resultado
        reg.append([w,g['gameday'],g['gametime'],v,x,l,y])
        if g['spread_line'] not in('','NA'): sp[f'{w}_{v}_{l}']=float(g['spread_line'])
    else:
        f={'CON':'CONF'}.get(g['game_type'],g['game_type'])
        if x is None and (v,l) in extra: x,y=extra[(v,l)];usados.add((v,l))
        if x is not None: po.append([f,v,x,l,y])
        if v in T and l in T: ag.append([f,v,l,g['gameday'],g['gametime'] if g['gametime'] not in('','NA','TBD') else ''])
for (v,l),(x,y) in extra.items():
    if (v,l) not in usados and not any(p[3]==v and p[5]==l for p in reg) : sys.exit(f'Partido no encontrado: {v}@{l}')
# agenda de play offs: lo ultimo de nflverse, conservando lo que ya hubiera y lo puesto a mano
clave=lambda g:(g[0],*sorted(g[1:3]));A={clave(g):g for g in D.get('agenda',[])}
for g in ag:
    if g[4] or clave(g) not in A: A[clave(g)]=g
for h in a.horario:
    c,m=h.split('=');f,g=c.split(':');v,l=map(eq,g.split('@'));d,t=m.split('T');assert f in('WC','DIV','CONF','SB') and v in T and l in T,h
    A[clave([f,v,l])]=[f,v,l,d,t]
D['agenda']=sorted(A.values(),key=lambda g:(g[3],g[4]))
assert len(reg)==272,f'{len(reg)} partidos de temporada regular'
viejos=[p for p in D['playoffs'] if not any(p[0]==q[0] and p[1]==q[1] and p[3]==q[3] for q in po)]
comp=lambda w:all(p[4] is not None for p in reg if p[0]==w)
j=D['jornadaActual']
while j<18 and comp(j) and comp(j+1): j+=1
cambia_reg=reg!=D['partidos'];D['partidos']=reg;D['playoffs']=viejos+po;D['jornadaActual']=j
viva=j+1 if j<18 and comp(j) and any(p[4] is not None for p in reg if p[0]==j+1) else j   # jornada en juego
J=str(viva)
def val(t):
    t=eq(t)
    if t not in T: sys.exit('Equipo desconocido: '+t)
    return t
for m in a.marca:
    t,x=m.split('=');assert x in 'XYZ';D['marcas'].setdefault(J,{})[val(t)]=x
for t in a.eliminado:
    if not any(val(t) in L for L in D['eliminados'].values()): D['eliminados'].setdefault(J,[]).append(val(t))
(C/'sp.json').write_text(json.dumps(sp));(C/'games.json').write_text(json.dumps(reg))
falta_inf=not comp(18) and (J not in D['influencia'] or J not in D.get('juego',{}) or cambia_reg and any(prev[(p[0],p[3],p[5])][4]!=p[4] for p in reg if p[0]<=viva))
if falta_inf:
    subprocess.run(['node','sim.js',str(a.sims),f'{viva}-{viva}'],cwd=C,check=True,stdout=subprocess.DEVNULL)
    S=json.loads((C/f'sim{viva}.json').read_text())[J];(C/f'sim{viva}.json').unlink();f=lambda x:round(x*100,1);L=[]
    for g in S['imp']:
        t=g['top'];q=next((x for x in t if x[2] in(g['v'],g['l']) and x[0]>=.6*t[0][0]),t[0]);L.append([g['v'],g['l'],round(t[0][0]*100),['PO','DIV','N1'][q[1]],q[2],f(q[3]),f(q[4])])
    D['influencia'][J]=L
    # Que se juega cada equipo: [visitante, local, peso, [[equipo, objetivo, % si gana, % si pierde, % antes], ...]]
    D.setdefault('juego',{})[J]=[[g['v'],g['l'],round(max(x[5] for x in g['eq'])*100,1),[[x[0],['PO','DIV','N1'][x[1]],f(x[2]),f(x[3]),f(x[4])] for x in sorted(g['eq'],key=lambda x:-x[5]) if x[5]>=.04]] for g in S['imp']]
    if not a.prob and (cambia_reg or J not in D['probabilidad']): D['probabilidad'][J]={'fuente':'estimación',**{t:round(v[0]*100,1) if v[0]<.02 or v[0]>.98 else round(v[0]*100) for t,v in S['P'].items() if v[0]>0}}
# Que puede decidirse en la jornada abierta (a partir de la 14; antes no hay casi nada que decidir)
abierta=next((w for w in range(1,19) if not comp(w)),None)
if abierta and abierta>=14:
    if str(abierta) not in D.get('decide',{}) or cambia_reg:
        (C/'tmp.json').write_text(json.dumps({'partidos':reg}))
        D['decide']={str(abierta):json.loads(subprocess.run(['node','decide.js','tmp.json'],cwd=C,check=True,capture_output=True,text=True).stdout)};(C/'tmp.json').unlink()
else: D.pop('decide',None)
if a.prob:
    D['probabilidad'][J]={'fuente':'NFL.com',**{val(p.split('=')[0]):float(p.split('=')[1]) for p in a.prob.split(',')}}
def fmt(d):
    o=[];s1=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
    for k,v in d.items():
        s='[\n'+',\n'.join('  '+s1(x) for x in v)+'\n ]' if isinstance(v,list) and v else '{\n'+',\n'.join('  '+json.dumps(q)+': '+s1(x) for q,x in v.items())+'\n }' if isinstance(v,dict) else s1(v)
        o.append(f' "{k}": {s}')
    return '{\n'+',\n'.join(o)+'\n}\n'
nuevo={k:v for k,v in D.items() if k!='actualizado'};viejo={k:v for k,v in json.loads(antes).items() if k!='actualizado'}
if json.loads(json.dumps(nuevo))==viejo: print('SIN CAMBIOS')
else:
    D['actualizado']=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Madrid')).isoformat(timespec='seconds');(R/'datos.json').write_text(fmt(D));print('ACTUALIZADO')
pend=[f'{p[3]}@{p[5]}' for p in reg if p[0]<=min(j+1,18) and p[4] is None]
print('jornadaActual',j,'completa' if comp(j) else 'provisional','| en juego:',viva if viva>j else '-','| pendientes hasta la siguiente:',len(pend),pend[:16]);print('fuente %:',D['probabilidad'].get(J,{}).get('fuente','-'),'| play offs:',len(D['playoffs']),'| horarios:',len(D['agenda']))
