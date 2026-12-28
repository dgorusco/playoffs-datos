import csv,json
A={'LA':'LAR','JAX':'JAX'}
o=[]
for g in csv.DictReader(open('games.csv')):
  if g['season']=='2026' and g['game_type']=='REG':
    s=lambda x:int(x) if x not in('','NA') else None
    o.append([int(g['week']),g['gameday'],g['gametime'],A.get(g['away_team'],g['away_team']),s(g['away_score']),A.get(g['home_team'],g['home_team']),s(g['home_score'])])
json.dump(o,open('games.json','w'))
T={'AFC':{'East':'BUF MIA NE NYJ','North':'BAL CIN CLE PIT','South':'HOU IND JAX TEN','West':'DEN KC LV LAC'},'NFC':{'East':'DAL NYG PHI WAS','North':'CHI DET GB MIN','South':'ATL CAR NO TB','West':'ARI LAR SF SEA'}}
json.dump({t:{'conf':c,'div':d} for c in T for d in T[c] for t in T[c][d].split()},open('t.json','w'))
