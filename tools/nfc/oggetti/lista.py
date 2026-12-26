N='PEDALE MONETA DISCO RUOTA COPERTONE SALVAGENTE SFERA SASSO PESCE BERRETTO CAMPANA SQUADRA CARTA ROTOLO PACCO RUGBY BAO RAVIOLO TALEGGIO ANATRA GONNA BORSETTA STINCO CHIODO BALLA CATENA MATTARELLO CUBI GOCCIA PEPITA COTONE FUSO SPUNTONE PANCIOCO CAMEMBERT'.split()
t=6.28318
# nome: (modello, variante, asse, zoom, giro totale, fotogrammi)
L={'pedale0':('PEDALE',0,3,1.3,t,12),'pedale1':('PEDALE',1,3,1.3,t,12),'pedale2':('PEDALE',2,3,1.3,t,12),'oro':('MONETA',0,0,1.12,t/2,8),'argento':('MONETA',1,0,1.12,t/2,8),'disco':('DISCO',0,3,1.15,t/2,8),
'ruota':('RUOTA',0,1,1.12,t/8,4),'copertone':('COPERTONE',0,1,1.12,t/5,5),'salvagente':('SALVAGENTE',0,1,1.12,t/4,5),'sfera':('SFERA',0,2,1.05,0,1),'sasso':('SASSO',0,0,1.25,t,8),'pesce':('PESCE',0,2,1.28,0,6),
'berretto':('BERRETTO',0,0,1.3,t,8),'campana':('CAMPANA',0,2,1.3,0,1),'squadra':('SQUADRA',0,0,1.2,t,8),'squadra2':('SQUADRA',1,0,1.2,t,8),'coppe':('CARTA',0,0,1.15,t,8),'asso':('CARTA',1,0,1.15,t,8),'fattura':('CARTA',2,0,1.15,t,8),
'rotolo':('ROTOLO',0,0,1.25,t/2,6),'pacco':('PACCO',0,0,1.32,t/4,6),'rugby':('RUGBY',0,3,1.15,t,8),'bao':('BAO',0,2,1.1,0,1),'raviolo':('RAVIOLO',0,2,1.12,0,1),'taleggio':('TALEGGIO',0,2,1.2,0,6),'anatra':('ANATRA',0,2,1.3,0,1),
'gonna':('GONNA',0,1,1.3,t,8),'borsetta':('BORSETTA',0,2,1.15,0,1),'stinco':('STINCO',0,0,1.25,t,8),'chiodo':('CHIODO',0,3,1.2,t,8),'balla':('BALLA',0,0,1.25,t,8),'catena':('CATENA',0,2,1.2,0,1),'catena2':('CATENA',1,2,1.2,0,1),
'mattarello':('MATTARELLO',0,2,1.3,0,1),'cubi':('CUBI',0,0,1.3,t,8),'grappa':('GOCCIA',0,2,1.3,0,6),'vino':('GOCCIA',1,2,1.3,0,6),'polenta':('GOCCIA',2,2,1.3,0,6),'rosa':('GOCCIA',3,2,1.3,0,6),'acqua':('GOCCIA',4,2,1.3,0,6),'spuntone':('SPUNTONE',0,2,1.2,0,1),'fuso':('FUSO',0,2,1.3,0,8),'monete':('PEPITA',0,0,1.25,t/2,8),'pancioco':('PANCIOCO',0,0,1.28,t,8),'camembert':('CAMEMBERT',0,2,1.2,0,6)}
def tex(m): return ['256','384']+[f'/tmp/ogg/{x}.rgb' for x in (('ped0','ped1','ped2','dorso') if m=='PEDALE' else ('coppe','asso','fattura','dorso'))] if m in('PEDALE','CARTA') else []
def cmd(n,f,px,out): m,k,a,z,g,nf=L[n]; return ['/tmp/ogg/r',str(N.index(m)),str(k),str(f),str(nf),str(a),str(px),str(z),out,str(g)]+tex(m)
