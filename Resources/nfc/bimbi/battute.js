/* Nutria Fight Club - battute prima del round, in dialetto di Treviso (file di Hyper+, non del gioco).
 *   NFC.battute.per(id1, id2, seme) -> [{ chi, testo }, { chi, testo }]   sfida e risposta, sempre uguali con lo stesso seme
 *   NFC.battute.pubblico(evento, seme) -> grido breve ("colpo", "super", "ko", "parata", "noia", "inizio")
 *   NFC.battute.disegna(ctx, voci, t, NFC.battute.posizioni(stato))        ctx in 1920x1080, t in passi, durata .durata
 * {o|a}: finale maschile o femminile di chi ascolta. "*" davanti: si dice solo a un maschio.
 * Dei colleghi non si suppone niente: a loro toccano solo le frasi che vanno bene per tutti.
 */
(function (N) {
  "use strict";
  var DONNE = { nfc19: 1, nfc20: 1, nfc21: 1, nfc22: 1, nfc23: 1, nfc24: 1, nfc28: 1 };
  var SFIDE = {
    "01-nane": ["Aqua turbia, vadagno de pescaori!", "Te ga magnà pesse bauco!", "Go ciapà pesse più grosso de ti!", "Desso te buto in Sil!", "Chi dorme no ciapa pesse!", "L'aqua xe bassa e ti te va soto!"],
    "02-bepi": ["Varda che fasso na cassea de ossi!", "Testa da batipai!", "Desso te spiano come na strada!", "Go scavà busi più furbi de ti!", "Porta el casco, che desso piove!", "Qua ghe voe a ruspa!"],
    nfc3: ["Te ga na testa da conso!", "Te si macà in testa!", "Sta piassa xe mia da na vita!", "Te cambio via mi!", "Vien qua che te peteno!", "Dove credito de ndar?"],
    nfc4: ["Omo vivo pagarà, omo morto ga pagà!", "I schei no ga gambe, ma i core!", "Te costa caro sto giro!", "Pagar e morir, ghe xe sempre tempo!", "No te vae na palanca!", "Desso te presento el conto!"],
    nfc5: ["A lingua no ga osso, ma a rompe i ossi!", "*Te si un can da pajaro!", "Go do man che no a finisse più!", "Co mi se scherza na volta soea!", "Te strenzo come na vida!", "Chi no ga testa ga gambe: scampa!"],
    nfc6: ["Tasi, che me gira a testa anca mi!", "In geateria no vago, ma co ghe so ghe stago!", "Bevo na gasosa e te sistemo!", "Te vedo in do: ciapo queo in meso!", "Co na gasosa in corpo no go paura!", "Pien de boeisine e de corajo!"],
    nfc7: ["Varda che verzo a cassea dee s-ciafe!", "Te ciapi un pugnasso sui denti!", "A barufa xe el me mestier!", "Ancuò no go gnancora menà nissun!", "Te conto i denti a uno a uno!", "Parlar poco e menar tanto!"],
    nfc8: ["Te do un peadon che te cresi de diese schei!", "Core come un fuin, che xe mejo!", "Te pianto come un ciodo!", "So seco, ma pico!", "Magro come un ciodo, duro come un ciodo!", "Te buso el baeon!"],
    nfc9: ["Amarena tegnua al fresco fa cantar anca in tedesco!", "Quando xe finìa l'amarena, va ben anca l'aqua!", "Te schisso come n'amarena!", "Ti te si aseo, mi so sciropo bon!", "Chi magna ben, dorme ben: desso dormi!", "Te meto in botilia!"],
    nfc10: ["Ogni giorno nasse un cuco, beato chi se o cuca!", "Te poi pianzar anca in greco!", "Desso te vedi, desso no te vedi!", "Te ga za perso, e no te o sa!", "Varda sta man, che st'altra riva!", "So drio de ti e no te me vedi!"],
    nfc11: ["Te verzo come na canocia!", "Te gai batezà co l'aqua dei folpi?", "Te spussi de freschin!", "Te neto come na sepa!", "Pesse grosso magna pesse picoeo!", "Te ga i oci da pesse lesso!"],
    nfc12: ["A fame xe el mejo aperitivo che ghe sia!", "Te mastego!", "Te si l'antipasto!", "Go fame, e ti te si qua!", "Pansa piena no pensa a quea voda!", "Me sento sora e tuto finisse!"],
    nfc13: ["Te ga na man de carte da pianzar!", "Te poi pianzar anca in greco!", "Go l'asso, e ti gnente!", "Carta canta e vilan dorme!", "Chi no risega no rosega!", "Go za visto e to carte!"],
    nfc14: ["Muso da caendario scaduo!", "Te si fora s-ciapo!", "Tilt! Te si fora zogo!", "Te fasso rimbalsar par tuti i cantoni!", "Meti dentro na moneda e prega!", "Te mando in buca!"],
    nfc15: ["Quando el gran se incurva, el contadin se indrissa!", "Te ga da magnarghene de poenta!", "Te semeno e no te nassi più!", "Go cai più duri dea to testa!", "Chi semena vento cata su tempesta!", "Te ingrumo co a forca!"],
    nfc16: ["Mi a to età desfavo na montagna!", "Desso te deventi tera da bocai!", "Te meto soto do metri!", "Go verto strade, te verzo anca ti!", "Piera su piera, te fasso su un muro!", "Co a paea so un artista!"],
    nfc17: ["Go pelà l'oco sensa farlo pianzar!", "Te go in còtega!", "Te speto da stamatina in meso ae cane!", "Go za tolto a mira!", "Mai dir gato se no te o ga in saco!", "No sta mover e piume!"],
    nfc18: ["Testa bassa e para vanti!", "Ghe n'è pì dì che uganeghe!", "Qua comando mi!", "Chi paga comanda, e mi pago!", "Desso te licensio!", "El paron no se discute!"],
    nfc19: ["Te do na smemena che el muro te ne dà n'altra!", "Te do na s-ciafa che te giri in torno!", "Go e man che me pissiga!", "Na carega, un goto e te sistemo!", "Te peteno co e onge!", "Vien qua che te giusto a facia!"],
    nfc20: ["Varda che te cambio i conotati!", "Bruti in fasse, bei in strasse!", "Te fasso a piega!", "Te ga i cavei che siga aiuto!", "Do colpi de forbese e via!", "Desso te sugo mi!"],
    nfc21: ["No sta corer, che te vien fame!", "Lavate e rece, che te finissi dal dotor!", "Gatu magnà? Parché desso te serve forsa!", "Go tirà su oto fioi, no go paura de ti!", "Metite a majeta, che desso te sui!", "Na volta se portava rispeto!"],
    nfc22: ["Co capita un bon bocon, bauco chi no ghe ne profita!", "Co se xe in baeo, bisogna baear!", "Desso se baea come che digo mi!", "Un passo avanti e uno sui to pie!", "Te fasso girar come na trotoa!", "A musica a meto mi!"],
    nfc23: ["Te mando in leto coi calcagni par da drio!", "Cossa vuto, a luna a fete?", "Te missio come a poenta!", "Te giro sul tajer!", "Poenta e tocio: manca solo che ti!", "Te serve do ore de fogo basso!"],
    nfc24: ["I schei fa baear i sorzi!", "Te resti in braghe de tea!", "No me sporco e man par cussì poco!", "Ti gnaca col bilieto te entravi!", "A classe no xe aqua!", "Inchinate, che te vien comodo!"],
    nfc25: ["Te speto fora!", "Te giro el capeo e te o meto in scarsea!", "Alsa el voeume, che no te sento pianzar!", "Te sento za vibrar!", "Gasa a tavoeta e te passo sora!", "Desso te sente i bassi nea pansa!"],
    nfc26: ["Chi va de note ga dee bote!", "Te fasso baear sensa musica!", "Te mando fora tempo!", "Do giri de disco e te si par tera!", "Sta note no se dorme!", "Te grato come un disco vecio!"],
    nfc27: ["Movite, che el sol magna e ore!", "*Bocia, zaino in spaea e caminar!", "Te staco in saita e te speto in bar!", "Go e gambe che va da soe!", "Te si za a bici a man!", "Pedaea, che desso te ciapo!"],
    nfc28: ["Te si fora squara!", "Te ga sbaià tuto nea vita!", "Te tiro na riga sora!", "Te cavo i spigoi!", "Misura do volte, mena na volta!", "Te ga el muso fora scaea!"],
    nfc29: ["Va in leto, che xe tardi!", "Va farte un giro!", "Domanda scusa fin che te si in tempo!", "Na predica e do s-ciafe!", "Chi no scolta, desso scolta!", "Scherza coi fanti e assa star i santi!"],
    nfc30: ["Chi laora poco strussia tanto, chi laora tanto ga fame!", "I curiosi se paga al sabo!", "Paga e tasi!", "Te fasso el presso da amigo: dopio!", "Sensa schei no se canta messa!", "El conto xe za scrito!"],
    nfc31: ["Te ga ciapà un sacheto ne l'elica!", "Te fasso in quatro, scaea uno a uno!", "Erore: te si ti!", "Carta finia, pasiensa anca!", "Te stampo in A zero!", "Desso te descolorisso!"],
    nfc32: ["Va nuar co a toea!", "A nasser sfortunai, piove in testa anca soto l'onbrea!", "Te buto dove che no se toca!", "Sa nuar? Mejo de no!", "Desso te bevi!", "Fora de l'aqua, che fis-cio!"],
    nfc33: ["Perdar xe l'ultima capea che se fa!", "Desso te vien i sgrisoi!", "No te me vedi e te ciapo listesso!", "Desso te vien fredo!", "Te vegno a catar de note!", "Dove che passo mi, vien caìgo!"],
    nfc34: ["Te si fortunà come un can in autostrada!", "Gnaca el can no mena a coa de bando!", "Par ti carbon, e anca bagnà!", "Go un paco: xe un pugno!", "Quest'ano te ga fato el cativo!", "Desso te meto el fioco!"],
    nfc35: ["Desso te va co e gambe par aria!", "Te resti in braghe de tea!", "Vien piova e te porta via!", "El Sil no torna indrio, e gnanca i to denti!", "So più vecio dei ponti!", "L'aqua cheta rompe i ponti!"],
    nfc36: ["Go do bone massee!", "*Te si nato sol bombaso!", "Te sofego co e ciacoe!", "Go na scorta anca de s-ciafe!", "Te rosego come na nosea!", "So de Santa Cristina, no digo altro!"],
    nfc37: ["Desso te indrizo i ossi!", "Moighea, che go da laorar!", "Te ga e fondasion de poenta!", "Te tiro zo co a massa!", "Sto muro sta su, ti no!", "Atu capìo o te fasso el disegno?"],
    nfc38: ["Moighea de scassarme el mouse!", "Ma te ga e scarpie nel serveo?", "Te chiudo sensa salvar!", "Te scancèo dal disegno!", "Te si in bassa risolussion!", "Go za butà via file mejo de ti!"],
    nfc39: ["Te si restà come capeo falà!", "Varda che no te vedo gnaca!", "Desso te vedo, desso no!", "Un tiro e te sparissi!", "Te ga e idee un fià nebiose!", "Ndemo fora a parlarghene!"],
    nfc40: ["Desso te pianto come un picheto!", "Te si drit{o|a} come el ganso del becher!", "Te bato el punto e no te movi più!", "Go tolto e misure: te ghe sta!", "Te si fora quota!", "Desso te meto in boea!"],
    nfc41: ["Te ga un grado più de l'aqua!", "Te si moj{o|a} come un arnato!", "Te me strachi soeo a vardarte!", "Ciapa fià, che te servirà!", "Mi scaldo, ti te brusi!", "Te core drio anca a me ombra!"],
    nfc42: ["Va via, che go pena netà par tera!", "Te ga scoverto l'aqua calda!", "Te servo un tè e do s-ciafe!", "Prima se neta, dopo se mena!", "Te fasso filar drito!", "Tuto al so posto: ti par tera!"],
    nfc43: ["Strasse, ossi, fero vecio da vendar!", "Te tajo al vivo!", "Te stampo e te pìego in quatro!", "Mi fasso rumor anca co taso!", "Te verzo co a tajerina!", "Sta copia xe vegnua mal!"],
    nfc44: ["Desso taca a giostra!", "Te ligo come un saeado!", "Sto spetacoeo xe mio!", "Paga el bilieto e tasi!", "Te fasso el bis sensa che te o domandi!", "Desso also el sipario!"],
    nfc45: ["Te schisso in meta co tuta a baea!", "Testa bassa e para vanti!", "Passa a baea o te passo sora!", "Tera in boca par tuti!", "In mischia te sparissi!", "Fin al fis-cio xe tuto bon!"],
    nfc46: ["Te si restà come capeo falà!", "Sbassa a cresta, che mi also el voeume!", "Te acordo a s-ciafe!", "Sta sonada no te a desmentighi!", "Ghe go dito al vissin de scusarme!", "Na schitarada e te si fora!"],
    nfc47: ["E scuseme se xe poco!", "Sera a porta, che vien corente!", "Mi parlo tre lengue e meno in tute!", "Pian pianeo te cusino!", "A pasiensa xe finia!", "Te meto a bagnomaria!"],
    nfc48: ["Te grato come un pecorin!", "Te si ont{o bisonto|a bisonta}!", "Te meto soto sal!", "Te lasso stagionar par tera!", "Spusso mi o spussi ti?", "Te fondo come na feta sora a poenta!"],
    nfc49: ["Vuto un pan a chocolate? Co dopia ciocoeata!", "Mon Dieu, che spussa... xe el me formajo!", "Te dago na baguette sua crapa!", "Oh là là, varda che muso!", "Mi so pan duro, ti te si moeca!", "In Francia e in Veneto, te e ciapi listesso!"],
    nfc50: ["Cavate e scarpe, che go pena lavà!", "Desso te passo el mocio in facia!", "Ocio, che te sbrissi!", "Go netà de pezo!", "Na passada e te sparissi!", "Qua xe tuto sporco, scominsio da ti!"],
    nfc51: ["Varda el fringueo!", "Te misuro mi, uno a un!", "To nona te varda, e mi anca!", "Te si do miimetri storto!", "Desso te indrisso!", "Fa in pressa, che scominsio!"],
    nfc52: ["Toc toc! Ghe xe calcun là dentro?", "Batto più forte dei tasti!", "Porta el casco, che desso picchio!", "Te sfondo come na tastiera!", "Mi co scominsio no me fermo più!", "Ga da essar pronto par geri!"],
    nfc53: ["Vuto un dolseto? Ciapa!", "El Piano no te prevede!", "Te cambio destinasion d'uso!", "So dolse, ma fasso cariar i denti!", "Ti te si zona a riscio!", "Serve na variante: ti par tera!"],
    nfc54: ["Vuto un canoeo? Ciapa!", "Bacio e mani... e papina!", "Te tajo a fete come un saeame!", "Mi so de Sicilia, ma e mane xe venete!", "Dolse el canoeo, dura a man!", "Desso te ligo co el spago!"],
    nfc55: ["Te fasso na spremuda!", "Aspro mi? Speta e vedarè!", "Sintura nera, limon zalo!", "Na sercioeada e te dormi!", "Te struco come un limon!", "Inchino, e po te stendo!"],
    nfc56: ["Bubù!", "Pappa! No? Alora bote!", "Nanna? Ti, desso!", "Uèèèèè!", "Mio prosiuto! Mio!", "Gnam gnam... ti!"],
    nfc57: ["Tiro mi! E xe gol!", "Te fasso el tunel!", "Ciapa sta bomba soto l'incrose!", "Mama, varda che lo stendo!", "Fulmine e via!", "Dies a zero par mi!"],
    nfc58: ["Un tochetin de pasticio? Ciapa tuta a tecia!", "Go fato el ragù: magna!", "El posto dei fonghi no te o digo gnanca par schei!", "No se fa! No, no e no!", "Go trovà un porcin... ah no, te si ti!", "Metite a maja, che desso ciapi fredo!"],
    nfc59: ["Speta che me sistemo i ociài... ecoeà!", "In levare, no in batare!", "Senti che twang!", "Peà sì, ma co a chitara!", "Te si fora tempo!", "Uno, do, tre... botte!"],
    nfc60: ["Babbamia, che facia!", "Senti che basso, trema anca el Sil!", "Salta, salta... che po te speto soto!", "Quatro corde e te si in tera!", "El Mi basso no perdona!", "Rido mi, pianxi ti!"],
    nfc61: ["Te sono come na pentoea!", "Uno, do, tre, quatro... sonàe!", "Vien qua che te bato el tempo su a crapa!", "Covercio in testa e silensio!", "A pasta xe pronta, e anca ti!", "Go roto diese bachete, manca a to schena!"],
    nfc62: ["Te o ripeto: ahia... ahia... ahia...", "Go na copia mi, ti gnanca l'originae!", "Volume a ondese!", "Sta fermo che ariva l'eco!", "Un muro cussì no o fa gnanca un geometra!", "Te sento lontan... lontan... lontan..."],
    nfc63: ["Do, re, mi... bote!", "Ocio ai tasti, che i morde!", "Go e man svelte, ti a facia lenta!", "Te cavo na otava de denti!", "Tira su a coppoea, che te saeudo!", "Bianchi, neri... e ti in meso!"],
    nfc64: ["Lungo o ristreto? Par ti, distirà!", "Vapor a nove bar: levate!", "Te macino fin fin!", "Sospeso? Sì, par aria!", "Senza sùcaro: ti xe amaro!", "Stanote no te dormi, garantìo!"],
    nfc65: ["Prova, prova... sì, te sento tremar!", "Go e valvole calde e a man pesante!", "Sta sera sòno mi, valtri scoltè!", "Un, do, un do... bota!", "Te cavo el jack e bona note!", "Più volume? Ghe xe solo l'ondese!"],
    nfc67: ["Uno contro uno, chi perde torna casa!", "Tira ti, che mi intanto segno!", "Te passo soto el naso!", "Te ciapi stopa'!", "Tre passi? No, tre ponti!", "Ocio aea bala!"],
    nfc68: ["Ciama l'imperatore... ah no, che so mi!", "Come te go fato, te desfo!", "Te gaeo batezà co l'aqua dei folpi?", "Aqua minerae? Questa xe del Sile, bevi e tasi!", "Mi segno tuto, anca co te ga pestà el deo!", "Inchinate, che te si za a mezo!"],
    nfc69: ["Parché o digo mi, e basta!", "El bauco sa tuto. Mi de più!", "Varda e no tocar, che po' resta e diate!", "Te dò un stramuson che el muro te ne dà n'altro!", "Un miracoeo? Co te sta in pie xe za tanto!", "A tera a xe mia: ti te si in afito!"],
    nfc70: ["Desso tiro fora a savata!", "Va via, prima che te ciapo!", "Mejo che te scampi co tute e gambe che te ga!", "Vara che te riva na man roversa!", "No xe l'apocaisse: me go svejà storto!", "Te si inutie come el paltan!"],
    nfc71: ["Bianco che pì bianco no se poe!", "Te lavo a zento gradi e te sbato sul fio!", "No sta sporcarme, che me rabio!", "Go verto tuta a varechina!", "Te fasso bianco anca ti, ma de paura!", "Vara che te riva na man roversa!"]
  };
  // Gino Rubacuori ci prova prima di menare. SPINTE: solo con le nutrie inventate (i colleghi sono persone vere). Ai piccoli niente corteggiamenti: li invita a ballare.
  var GINO = ["Amore, te ga da far dopo?"],
    SPINTE = ["To pare xelo un ladro? Parché el ga rubà le stele dal cielo par metartele nei oci... e anca do naranse dal frutarolo.", "Ti xe cussì {bon|bona} che te magnaria fora anca el piato.", "A go el motore ingolfà, me dè na spinta?",
      "*Anca ti te vol na rosa col spin?", "*Se te ciapo te sbrego come na carta da caramela."],
    BALLO = ["Vien che te insegno a mazurca!", "Un, do, tre... ocio ai piè!"], PICCOLI = { nfc56: 1, nfc57: 1, nfc67: 1 },
    PICCHE = ["Sì: go da menarte ti!", "Go el gato da petenar!", "Do de picche, e te meno!", "Va' a cambiar dopobarba!", "Torna in Barchetta, va'!", "Ciò, xe la quarta volta che te o dixi!", "Mejo soi che mal compagnai!", "A rosa tientea par to mama!"], OCI = ["Desso te insegno mi a baear!", "Ocio ai to mocassini!"];
  function corteggia(l, id) {
    var n = +id.replace("nfc", "") || 0;
    if (PICCOLI[id]) return BALLO;
    return n >= 36 ? GINO : GINO.concat(GINO, adatte(l, id));
  }
  // botta e risposta: la seconda frase risponde proprio alla prima. Vanno bene per chiunque
  var COPPIE = [
    ["Te vedo palido!", "Xe el riflesso dea to paura!"], ["Gatu fato i conpiti?", "Sì, e i xe tuti sbaljài i tui!"], ["Xe l'ultima volta che te vedo in pie!", "E a prima che te vedo par tera!"],
    ["Tremito?", "No, me scapa da ridar!"], ["Come vuto perdar?", "Come ti: mae!"], ["Mi no go mai perso!", "Gnaca mi no gavevo mai visto un musso svoear!"],
    ["Desso vedemo chi comanda!", "Domandaghe a to mama!"], ["Te fasso un ocio nero!", "Bon, cussì no te vedo!"], ["So qua par vinsar!", "E mi par ndar a sena presto!"],
    ["Conta fin a diese!", "Ti te rivi fin a tre?"], ["Vien vanti, se te ga corajo!", "Vien ti, che mi stago ben qua!"], ["Go paura de farte mal!", "E mi go paura de sbadajar!"],
    ["Prima ti!", "No no, prima l'età!"], ["Te poi ancora scampar!", "E perdarme sto spetacoeo?"], ["Che ora xe?", "Ora che te vai casa!"],
    ["Ti sa chi so mi?", "No, e gnaca me interessa!"], ["Me go aenà tuto l'ano!", "E se vede poco!"], ["Se fasemo mal?", "Ti sì!"],
    ["Femo i bravi?", "Doman. Ancuò se mena!"], ["Te ga ancora tuti i denti?", "Fin desso sì, e voria tegnerli!"], ["Dame a man!", "Sì, in facia!"],
    ["Me nona mena pì forte de ti!", "Ciamea, che ghe parlo!"], ["Go dormìo mal!", "Desso te dormi ben!"], ["A me par fassie!", "Anca ndar in bici, e dopo se casca!"],
    ["Vuto un consejo?", "Tientelo, che te serve!"], ["Stasera se fa festa!", "Aea to saeute, che te servirà!"], ["Vien che te speto!", "Speta co na carega, che ghe voe!"],
    ["Ghe sito o ghe fa?", "Vien vissin, che te o spiego!"], ["No go gnaca scumissià!", "E xe za massa!"], ["Ndemo pian, che go sono!", "Alora te meto in leto mi!"],
    ["Mi no meno mai nissun!", "Se vede, no te si bon!"], ["Te vien da pianzar?", "Da ridar, soeo a vardarte!"], ["Fora i schei!", "Fora i denti!"],
    ["Un round e via!", "Sì, via in ambuansa!"], ["Go assà a poenta sul fogo!", "Bon, che a se brusa!"], ["Te ga capìo co chi te parli?", "Co na boca massa granda!"],
    ["Scumetemo un gelato!", "Do, che ti te paghi!"], ["Se te perdi, paghi el gelato!", "E se vinso, ghe ne magno do!"], ["Tuto qua?", "Speta el dolse!"],
    ["Chi te ga mandà?", "Nissun, gavevo un'ora libera!"], ["Go mal de schena, pian!", "Desso te cambio dolor!"], ["Femo pase?", "Dopo. Prima femo i conti!"],
    ["Vardame ben, che dopo sparisso!", "Magari!"], ["Chi pì ga, pì voe!", "Alora ciapa anca questa!"], ["Can che sbaia no morsega!", "Mi no go gnaca verto boca!"],
    ["El tempo xe schei!", "Alora femo presto!"], ["Ocio che mordo!", "Anca me nona, ma sensa denti!"], ["Te ga e man picoe!", "Ma e riva lontan!"],
    ["Dime e to ultime paroe!", "Paga ti el gelato!"], ["Xe ancuò che te impari!", "E ti xe na vita che no te capissi!"], ["Bate forte, che no sento!", "Desso te sente anca i vissini!"],
    ["Go scoltà el to cuor: el trema!", "Xe el teefono che sona!"], ["Ti te si na nosa vecia!", "E ti te ghe assarà i denti!"], ["Ghe ne go par tuti!", "Taca da ti!"],
    ["Prego, comodate!", "Grassie, par tera te ghe va ti!"], ["Te ga paura?", "Sì, de stufarme!"], ["Mi menavo za in cuna!", "E no te ga più inparà!"],
    ["Desso te fasso veder e stee!", "Bon, che ancuò xe nuvoeo!"], ["Vuto na carega?", "Sì, da tirarte drio!"], ["Go e man che me pissiga!", "Lavatee, ogni tanto!"],
    ["Tuto pronto?", "Da stamatina ae sie!"], ["Go na fame che no te digo!", "Ciapa sto panin de noche!"], ["Te ga na facia straca!", "Xe che te go scoltà!"],
    ["Go a laurea in s-ciafe!", "Se vede: conprada!"], ["No te go mai visto!", "Vardame ben, che dopo no te vedi più!"], ["Desso te conto na storia!", "Basta che a finissa presto!"],
    ["Te ga i zenoci che trema!", "I xe drio baear!"], ["Prima regoea: no se pianze!", "Seconda: no se scampa!"], ["Te si qua par mi?", "No, pal bufè!"],
    ["Te mando in ospedal!", "Saeudame el primario, che el me conosse!"], ["Xe mejo che te te senti!", "Dopo de ti!"], ["Gatu ciamà to mama?", "Sì, a dise de no farte massa mal!"],
    ["Mi vegno da na fameja de barufanti!", "E mi da na fameja che i netava!"], ["Te ga un bel muso!", "E ti un bel corajo!"], ["Go el fogo dentro!", "Bevi, che te passa!"],
    ["Cossa sito bon de far?", "Sta tento e te impari!"], ["Do minuti e te si par tera!", "Go tempo fin a sena!"], ["Te si un osso duro!", "E ti na papa mòea!"],
    ["Ti no te sa co chi te ga da far!", "Co un che parla da diese minuti!"], ["Me despiase par ti!", "Tien via el dispiaser, che te serve dopo!"], ["Vinse el mejo!", "Alora te poi za ndar!"],
    ["Ghe vol fisico!", "E ti te o ga assà casa?"], ["Gnanca me sudo!", "Spussi listesso!"], ["Mi no scherso!", "Pecà, gerimo drio divertirse!"],
    ["Do s-ciafe e casa!", "Tre, e te compagno mi!"], ["Go visto musi pèso!", "Dove, al specio?"], ["Te ga un bon odor!", "Speta de sentir che s-ciafa!"],
    ["Sta bota xe par ti!", "Tientea, che no go posto!"], ["Te ga serà el gas?", "Sì, e desso sero ti!"], ["Femo testa o crose?", "Testa: a toa!"],
    ["Ocio co quea lengua!", "Ocio ti, che te ghe sbrissi sora!"], ["Go un fradeo pì grosso!", "Fa vegner lù, alora!"], ["Te conossevo mejo!", "E mi pèso, e gavevo rason!"],
    ["Xe question de onor!", "Xe question de un gelato!"], ["Te speto da un toco!", "Te podevi ciamar prima!"], ["Vuto che te o spiega?", "No, che femo note!"],
    ["Quanto dura sto baeo?", "Fin che te casca!"], ["Go sognà che vinsevo!", "Sveiate!"], ["E se femo pari?", "Pari? Gnanca par scherso!"],
    ["Varda che go el sangue caldo!", "Mi e man frede: se compensemo!"], ["Ti par mi te si un libro verto!", "Lezi l'ultima pagina, che te perdi!"], ["So el mejo de tuta Treviso!", "A Treviso i ride ancora!"],
    ["Te cavo l'oro dai denti!", "Go soeo piombo!"], ["Questa xe casa mia!", "Alora neta, dopo!"], ["Desso te sbasso a cresta!", "Atento a no pestarte a coa!"],
    ["Go do paete al posto dee man!", "Bone par i mussati!"], ["I me ga dito che te meni!", "E a mi che te ciapi!"], ["Te domando scusa prima!", "Bon, desso posso menar!"],
    ["Te spaco el muso!", "Massa tardi, ghe ga pensà el dentista!"], ["Vien fora se te ga corajo!", "Mi so fora da un toco!"], ["Tuti me conosse!", "Par quel i se ga sentà lontan!"],
    ["Te vedo mal!", "Mete i ociai, alora!"], ["Go fato note!", "E desso te fasso dormir!"], ["Te te ricordi de l'ultima volta?", "Sì, te pianzevi!"],
    ["No xe gnente de personae!", "Pa mi sì!"], ["Te bati fiaca!", "Gero drio scaldarme!"], ["Ghe manca poco che me rabio!", "A mi manca poco che dorma!"],
    ["Go na mossa nova!", "Vecia come el cuco!"], ["Sentà o in pie?", "Destirà, ti!"], ["A la me età se pol anca perdar!", "Alora perdi, che xe ora!"],
    ["Te dago un vantajo!", "Dame do schei, che xe mejo!"], ["Tre round te basta?", "Me vansa!"], ["Mi vado drito al punto!", "E mi drito sui denti!"],
    ["Go tuto el paese drio de mi!", "I xe drio scampar!"], ["Xe drio piovar?", "No, xe i to dolori!"], ["Ti te si soeo paroe!", "E ti gnanca quee!"],
    ["Te o digo par el to ben!", "Tientelo el me ben!"], ["Stasera dormo ben!", "Desso te meto zo mi!"], ["Me racomando, sensa farse mal!", "Sì sì, dopo te o digo!"],
    ["E se te domandasse scusa?", "Massa tardi, go za pagà el posto!"], ["Co mi no se passa!", "Go el teepass!"], ["Qua bisogna ragionar!", "Te pol tacar ti, mi speto!"],
    ["Ghe xe un problema!", "Sì, e el ga a to facia!"], ["Te ga el nome su na lista!", "Quea dea spesa?"], ["Vien pur in do!", "Vegno co a sanca e co a drita!"],
    ["Desso me scaldo!", "Se sente dal odor!"], ["Te servo caldo o fredo?", "Come che te vien, basta che te tasi!"], ["Go messo el vestito bon par ti!", "Pecà, che dopo se sporca!"],
    ["Te tajo fora!", "Da a foto? No me cambia gnente!"], ["Go na pasiensa!", "Tientea streta, che te serve!"], ["Strenxi i denti!", "Fin che ghe i go, i strenxo!"],
    ["Te me ricordi me cugnà!", "Quel che te mena?"], ["Go magnà ajo!", "Se sentiva da casa!"], ["Varda che brassi!", "Do ovi in tecia!"],
    ["Mi te lezo nel pensier!", "Curto, vero?"], ["Te buto zo come un domino!", "Mi so quel che ghe dà el pìe!"], ["Semo ai feri curti!", "I tui xe curti de sicuro!"],
    ["No te tremi?", "Ghe xe a stua impissada!"], ["Chi ga dito che go paura?", "E to braghe!"], ["Sta fermo che te ciapo mejo!", "Sta fermo ti, che ciapo mejo mi!"],
    ["Do paroe e basta!", "Te ghe ne ga za dite massa!"], ["Fasso pian, promesso!", "Promesse da marinaio!"], ["E desso, musica!", "Sì, a ninananna!"],
    ["Te ga n'aria strana!", "Xe l'aria de chi che vinse!"], ["Te ga sbajà persona!", "Go sbajà anca parchegio!"], ["Prima te meno, dopo te conto parché!", "No sta contarme gnente, che xe mejo!"],
    ["Te gavevo dito de no vegner!", "E mi no te go scoltà, come tuti!"], ["Se vedemo in tribunae!", "Portate i denti in un sacheto!"], ["Go inparà da me nono!", "Se vede che el gera straco!"],
    ["Ndemo, che go el sugo sul fogo!", "Alora fasso in do s-ciafe!"], ["Te si drio sudar!", "Xe a condensa, vardandote!"], ["Vuto l'autografo?", "Sì, sul gesso!"],
    ["Mi no mòeo mai!", "Gnanca a boca, se vede!"], ["Te ga caldo?", "Desso te fasso aria co na man!"], ["Te ciamo el taxi?", "Ciama l'ambuansa, che semo in do!"],
    ["Go visto muri pì svelti!", "E mi muri pì furbi!"], ["Scominsia ti!", "No, che dopo te disi che no gera giusto!"], ["E desso chi te salva?", "A campanèa del round!"],
    ["Te ga a pansa che siga!", "Xe ti che te ghe si massa vissin!"], ["Te porto rispeto!", "Tardi, ma va ben!"], ["Go perso a pasiensa!", "Te a cato mi, a s-ciafe!"],
    ["Sito de qua?", "De qua, de là, dove che ghe xe da menar!"], ["Scometemo che te pianzi?", "Scometemo che te paghi?"], ["Par ti xe finìa!", "Ma se no go gnanca scominsià!"]
  ];
  var RISPOSTE = ["Parla co becota e gaine!", "Xe un boto, vado casa!", "Grasso chel dindio!", "No sta scaldarte tanto!", "Te me fa vegner el late ai zenoci!",
    "Va dal dotor!", "Va farte un giro!", "Fate un bronbo!", "Testa da bigoi!", "Te si na lagna!", "Te stagno mi el sangue da naso!",
    "Xe mejo che te scampi co tute e gambe che te ga!", "E ore xe ani par chi speta: movite!", "Te ga finio? Desso parlo mi!", "Tasi, folpo!", "Fa manco ciacoe e vien qua!",
    "Dime calcossa che no so!", "Tira el fià, che te servirà!", "Bea questa, contane n'altra!", "Te parli ancora?", "Te go sentìo: ghe sento ben!", "Sì, sì, ciao!", "Ciacoe, soeo ciacoe!", "Va ben, va ben. Tacemo?", "Te ga studià tuta a note par dir questo?", "Scrivemeo, che dopo o lezo!", "Varda che bruta figura!", "Desso me go stufà!", "Ghe penso mi a sararte a boca!", "Ma vatea catar!", "Anca el gal canta, e dopo el va in tecia!", "Can che sbaia no morsega!", "E mi che so qua a scoltarte!", "Corajo, che dura poco!", "Te si drio parlar co mi?", "Fame vedar, no contarme!", "Ma chi te ga invità?", "Ogni bel baeo stufa!", "Chi tase no fala mai!", "Te ga perso na bona ocasion par tasar!", "Eco, ghe mancava anca questa!", "Dopo te vien a contarmea!", "No me fa né caldo né fredo!", "A ciacoe semo tuti boni!", "Bon, desso però se scominsia!", "Varda che paura che me fa!", "Paroe sante. Desso ciapa!", "Ghe vedaremo aea fin!"];
  var GRIDA = {
    colpo: ["Ciapa!", "Daghe!", "Che bota!", "Daghe de ponta!", "Che s-ciafa!"],
    "super": ["Òstrega!", "Ocio aea vita!", "Scampa, scampa!", "Varda che roba!"],
    ko: ["Xe 'ndà co e gambe par aria!", "Xe ndà a nana!", "Bona note!"],
    parata: ["No passa gnente!", "Gnente da far!", "Serà!"],
    noia: ["Movite!", "E ore xe ani par chi speta!", "Xe un boto, vado casa!", "Ndemo, dai!"],
    inizio: ["Ndemo!", "Daghe!", "Ocio ai corni!", "Desso se baea!"]
  };
  // sorteggio a numeri interi: due Mac con lo stesso seme dicono la stessa cosa
  function caso(testo) {
    var h = 2166136261;
    for (var i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 16777619) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return (h ^ (h >>> 13)) >>> 0;
  }
  function adatte(l, id) {                              // solo le frasi giuste per chi ascolta
    var n = +id.replace("nfc", "") || 0, tutti = n >= 36, donna = DONNE[id];
    return l.filter(function (f) { return !((tutti || donna) && f[0] === "*") && !(tutti && f.indexOf("{") >= 0) && !((tutti || donna) && /folpo/.test(f)); })
      .map(function (f) { return f.replace("*", "").replace(/\{(.*)\|(.*)\}/, donna ? "$2" : "$1"); });
  }
  // Contro il computer si tengono a mente le ultime frasi dette e si evitano; in rete no, perche' i due Mac devono dire le stesse.
  var dette = [];
  try { dette = JSON.parse(localStorage.getItem("nfc-battute") || "[]"); } catch (e) { dette = []; }
  if (!Array.isArray(dette)) dette = [];
  function scegli(l, chiave, ricorda) {
    var n = caso(chiave) % l.length;
    if (ricorda) for (var i = 0; i < l.length; i++) { var f = l[(n + i) % l.length], t = f.join ? f[0] : f; if (dette.indexOf(t) < 0) return f; }
    return l[n];
  }
  function per(id1, id2, seme, ricorda) {
    var k = [id1, id2, seme >>> 0].join(), primo = caso(k + "chi") % 2, a = primo ? id2 : id1, b = primo ? id1 : id2, t, u;
    if ((id1 === "nfc66") !== (id2 === "nfc66")) {        // la prima parola e' sempre di Gino
      primo = id1 === "nfc66" ? 0 : 1; b = primo ? id1 : id2;
      t = scegli(corteggia(SPINTE, b), k + "gino", ricorda); u = scegli(PICCOLI[b] ? OCI : PICCHE, k + "picche", ricorda);
    } else if (caso(k + "coppia") % 4 < 3) { var q = scegli(COPPIE, k + "quale", ricorda); t = q[0]; u = q[1]; }      // tre volte su quattro botta e risposta vera
    else {
      t = scegli(adatte(SFIDE[a] || RISPOSTE, b), k + "sfida", ricorda);
      u = scegli(adatte(RISPOSTE, a).filter(function (f) { return f !== t; }), k + "risposta", ricorda);
    }
    if (ricorda) { dette.push(t, u); dette = dette.slice(-240); try { localStorage.setItem("nfc-battute", JSON.stringify(dette)); } catch (e) { /* solo per questa partita */ } }
    return [{ chi: primo, testo: t }, { chi: 1 - primo, testo: u }];
  }
  function pubblico(evento, seme) { var l = GRIDA[evento] || GRIDA.inizio; return l[caso(evento + (seme >>> 0)) % l.length]; }

  // ------------------------------------------------------------------ fumetti
  // la prima frase da sola due secondi e mezzo, poi la risposta altri tre; il cartello del round arriva a fumetti spariti
  var DURATA = 345, SECONDA = 150, COL = ["#4fe6dc", "#ff7850"], FONT = "italic 900 60px NFC,'Arial Black',Impact,Arial,sans-serif";
  function posizioni(s) {                               // la bocca dei due, in coordinate dello schermo
    var v = N.regia && N.regia.vista ? N.regia.vista() : { z: 1, x: 960, y: 540 };
    return s.giocatori.map(function (g) {
      var h = (N.dati[g.id].h || 100) / 100;
      return { x: 960 + (g.x + g.verso * 112 - v.x) * v.z, y: 540 + (913 - g.y - 388 * h - v.y) * v.z };
    });
  }
  function righe(c, t, max) {                           // a capo in righe pari: mai una parola sola in fondo
    var tutto = c.measureText(t).width, r = [""];
    if (tutto > max) max = Math.min(max, tutto / Math.ceil(tutto / max) * 1.12);
    t.split(" ").forEach(function (p) { var u = r[r.length - 1]; if (u && c.measureText(u + " " + p).width > max) r.push(p); else r[r.length - 1] = u ? u + " " + p : p; });
    return r;
  }
  function disegna(c, voci, t, pos) {
    if (t < 0 || t > DURATA) return;
    var y0 = 210;
    voci.forEach(function (v, i) {
      var lunga = v.testo.length > 70; c.save(); c.font = lunga ? FONT.replace("60px", "50px") : FONT; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
      var r = righe(c, v.testo, lunga ? 760 : 640), w = 72 + Math.max.apply(null, r.map(function (x) { return c.measureText(x).width; })), h = 46 + r.length * 62, y = y0 + h / 2;
      y0 += h + 44;
      var e = t - i * SECONDA, p0 = pos[v.chi], p = { x: p0.x, y: Math.max(p0.y, y - h / 2 - 26) }, lato = v.chi ? 1 : -1, x = Math.max(w / 2 + 30, Math.min(1890 - w / 2, 960 + lato * 50));
      if (e >= 0) {
        var u = Math.min(1, e / 13), k = 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2), via = Math.min(1, Math.max(0, (t - DURATA + 26) / 12));
        c.globalAlpha = Math.min(1, u * 3) * (1 - via);
        c.translate(p.x, p.y); c.scale(k, k); c.translate(-p.x, -p.y);            // il fumetto esce dalla bocca
        c.translate(x, y); c.rotate(lato * -0.018 + Math.sin(t * 0.05 + i) * 0.004); c.translate(-x, -y);
        p.x = v.chi ? Math.max(p.x, x + w / 2 + 34) : Math.min(p.x, x - w / 2 - 34);      // la coda esce sempre dal fumetto, anche da uno largo
        var L = x - w / 2, R = x + w / 2, S = y - h / 2, G = y + h / 2, a = 34, b = v.chi ? R : L, cy = Math.min(G - a - 24, Math.max(S + a + 20, p.y - 40));
        var forma = function (dx, dy) {
          c.beginPath(); c.moveTo(L + a + dx, S + dy);
          c.arcTo(R + dx, S + dy, R + dx, G + dy, a);
          if (v.chi) { c.lineTo(b + dx, cy - 20 + dy); c.quadraticCurveTo(b + 36 + dx, cy - 8 + dy, p.x + dx, p.y + dy); c.quadraticCurveTo(b + 20 + dx, cy + 26 + dy, b + dx, cy + 24 + dy); }
          c.arcTo(R + dx, G + dy, L + dx, G + dy, a); c.arcTo(L + dx, G + dy, L + dx, S + dy, a);
          if (!v.chi) { c.lineTo(b + dx, cy + 24 + dy); c.quadraticCurveTo(b - 20 + dx, cy + 26 + dy, p.x + dx, p.y + dy); c.quadraticCurveTo(b - 36 + dx, cy - 8 + dy, b + dx, cy - 20 + dy); }
          c.arcTo(L + dx, S + dy, R + dx, S + dy, a); c.closePath();
        };
        // il colore di chi parla e' un filo tutto attorno: spostato di lato sembrava un secondo fumetto sotto al primo
        forma(0, 0); c.lineWidth = 27; c.strokeStyle = "#120a18"; c.stroke(); c.lineWidth = 19; c.strokeStyle = COL[v.chi]; c.stroke(); c.lineWidth = 7; c.strokeStyle = "#120a18"; c.stroke();
        c.fillStyle = "#fffaf0"; c.fill();
        c.fillStyle = "#1c1230";
        r.forEach(function (x1, j) { c.fillText(x1, x, y + (j - (r.length - 1) / 2) * 62 + 2, lunga ? 780 : 660); });
      }
      c.restore();
    });
  }
  N.battute = { per: per, pubblico: pubblico, disegna: disegna, posizioni: posizioni, durata: DURATA, seconda: SECONDA, sfide: SFIDE, risposte: RISPOSTE, coppie: COPPIE, grida: GRIDA };
})((window.NFC = window.NFC || {}));
