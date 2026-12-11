import json
H=18
class Lv:
    def __init__(s,W): s.W=W; s.g=[[' ']*W for _ in range(H)]
    def ground(s,a,b,top=16,c='#'):
        for x in range(a,b):
            for y in range(top,H): s.g[y][x]=c
    def wall(s,a,b,top,bottom=15,c='#'):
        for x in range(a,b):
            for y in range(top,bottom+1): s.g[y][x]=c
    def beam(s,a,b,y):
        for x in range(a,b): s.g[y][x]='='
    def put(s,x,y,c):
        assert s.g[y][x]==' ', (x,y,s.g[y][x],c); s.g[y][x]=c
    def stamps(s,pts):
        for x,y in pts: s.put(x,y,'o')
    def rows(s):
        r=[''.join(x) for x in s.g]; assert all(len(z)==s.W for z in r); return r

# ---------- Livello 1 (dal bosco al permesso di costruire) ----------
l1=[eval(r) for r in open('level1_base.txt').read().split(",\n")]
l1=[r.replace('S','O') for r in l1]          # il tombino speciale ora è nel livello "As built"
l1=[list(r) for r in l1]
assert l1[16][94]=='O'; l1[16][94]='#'; l1[16][90]='O'
assert l1[15][118]=='^' and l1[15][119]=='^'; l1[15][118]=l1[15][119]=' '; l1[15][113]=l1[15][114]='^'   # chiodi staccati dallo scavo   # tombino spostato: c'è spazio per atterrare dopo il blocco
l1=[''.join(r) for r in l1]

# ---------- Livello 2: strutture ----------
L=Lv(190)
for a,b in [(0,15),(18,36),(42,61),(64,81),(89,111),(114,131),(137,190)]: L.ground(a,b)
L.put(2,15,'P')
L.beam(20,25,12); L.beam(24,29,9); L.beam(28,33,6)
L.stamps([(6,15),(9,15),(21,11),(22,11),(25,8),(26,8),(29,5),(30,5),(31,5)])
L.put(32,5,'w')
L.put(38,13,'M')                                  # pallet appeso alla gru sopra il vuoto 36-41
L.beam(43,47,13); L.put(45,12,'C')
L.put(52,15,'b')                                  # betoniera
L.stamps([(44,12),(56,15),(58,15)])
L.put(48,15,'x')
L.wall(66,68,12); L.wall(74,76,13)
L.stamps([(66,11),(67,11),(74,12),(75,12),(70,15)])
L.put(71,15,'x'); L.put(78,15,'x')
L.put(84,13,'M')                                  # pallet della gru sopra il vuoto 81-88
L.stamps([(84,10),(85,10)])
L.beam(92,98,11); L.beam(98,104,8); L.beam(104,109,11)
for x in (95,96,97,98,99): L.put(x,15,'^')
L.put(94,10,'w'); L.put(106,10,'w')
L.stamps([(93,10),(100,7),(101,7),(102,7),(107,10)])
L.put(91,15,'x'); L.put(108,15,'x')
L.g[16][120]='O'
L.put(124,15,'b')
L.stamps([(116,15),(118,15),(128,15)])
L.put(133,13,'M')
L.stamps([(134,10)])
L.put(140,15,'C'); L.stamps([(143,15),(146,15)])
L.put(147,15,'w')
L.beam(158,164,11); L.beam(172,178,11)
L.stamps([(160,10),(174,10)])
L.put(170,15,'B'); L.put(186,15,'F')
l2=L.rows()

# ---------- Livello 3: finiture ----------
L=Lv(190)
for a,b in [(0,47),(50,77),(83,112),(115,190)]: L.ground(a,b)
L.put(2,15,'P')
for x in range(21,24): L.put(x,15,'~')            # cavi scoperti (a intermittenza)
L.stamps([(8,15),(12,15),(16,15)])
L.put(31,15,'E')                                   # ascensore da cantiere
L.wall(34,36,9)
L.stamps([(34,8),(35,8),(40,15),(43,15)])
L.put(39,15,'x')
L.put(55,15,'p')
for x in (60,61,62): L.put(x,15,'~')
L.beam(63,68,12); L.put(65,11,'C')
L.stamps([(64,11),(66,11),(67,11),(72,15)])
L.put(70,15,'p')
L.put(78,13,'M')
L.stamps([(80,10)])
L.put(92,15,'E')
L.wall(95,97,7)
L.stamps([(95,6),(96,6),(100,15),(102,15)])
L.put(101,15,'x')
for x in (104,105,106): L.put(x,15,'~')
L.beam(108,111,12); L.stamps([(109,11)])
L.put(118,15,'p'); L.beam(122,128,11); L.put(126,10,'w')
L.stamps([(123,10),(124,10),(130,15),(134,15)])
for x in (136,137): L.put(x,15,'~')
L.put(140,15,'C')
L.put(144,15,'x')
L.beam(158,164,11); L.beam(172,178,11)
L.stamps([(160,10),(175,10)])
L.put(170,15,'B'); L.put(186,15,'F')
l3=L.rows()

# ---------- As built: l'archivio ----------
L=Lv(130)
for a,b in [(0,130)]: L.ground(a,b)
L.put(2,15,'P')
for y,(a,b) in [(13,(8,14)),(10,(12,18)),(7,(16,22)),(13,(24,30)),(10,(28,34)),(13,(38,44)),(10,(42,48)),(7,(46,52)),(13,(70,76)),(10,(74,80)),(7,(78,84)),(13,(92,98)),(10,(96,102)),(13,(106,112))]:
    L.beam(a,b,y)
L.stamps([(10,12),(14,9),(18,6),(19,6),(26,12),(30,9),(40,12),(44,9),(48,6),(49,6),(72,12),(76,9),(80,6),(81,6),(94,12),(98,9),(108,12)])
for x in (22,36,58,88,100,116): L.put(x,15,'x')
L.wall(56,57,12); L.wall(66,67,12)                 # nicchia nascosta tra due scaffali
L.g[16][61]='S'                                    # tombino speciale: impianto fognario
L.put(60,15,'C')
L.put(124,15,'F')
la=L.rows()

# ---------- Impianto fognario ----------
L=Lv(130)
for a,b in [(0,12),(16,30),(34,50),(54,70),(74,92),(96,112),(116,130)]: L.ground(a,b)
for a,b in [(12,16),(30,34),(50,54),(70,74),(92,96),(112,116)]:
    for x in range(a,b):
        for y in (16,17): L.g[y][x]='W'            # liquame
L.put(2,15,'P')
L.beam(12,16,12); L.beam(30,34,11); L.beam(50,54,12); L.beam(70,74,10); L.beam(92,96,12); L.beam(112,116,11)
L.beam(38,44,9); L.beam(80,86,9)
L.stamps([(13,11),(14,11),(31,10),(32,10),(40,8),(41,8),(51,11),(52,11),(71,9),(72,9),(82,8),(83,8),(93,11),(113,10),(114,10)])
for x in (20,26,40,60,66,80,86,100,106,120): L.put(x,15,'k')
L.put(64,15,'C')
L.put(124,15,'F')
lf=L.rows()

out={'l1':l1,'l2':l2,'l3':l3,'archivio':la,'fogna':lf}
json.dump(out,open('levels.json','w'))
for k,v in out.items(): print(k,len(v),len(v[0]))
