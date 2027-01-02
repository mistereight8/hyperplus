/* Il cronista. Commenta l'incontro in trevigiano, a scritte: una frase ogni tanto, solo quando succede qualcosa che la merita.
   {A} = chi ha fatto la mossa, {B} = chi la subisce. Legge lo stato e non lo cambia mai.
   Le frasi si scelgono con un sorteggio che dipende dall'incontro: i due Mac vedono le stesse. */
(function (N) {
  "use strict";
  var F = {
    inizio: "Bona sera a tuti da bordo arena!|Ghe semo, tegneve e braghe!|{A} contro {B}: xe sera de bote!|Arbitro no ghe n'è, regoe gnanca!|Senti che aria: spussa de barufa!|Se i xe vardai mae, scominsiemo ben!|Un gelato in man e i oci qua!|Chi ga scomesso su {B} staga calmo!|{A} pena magnà: ocio ai schissoti!|Silensio in sala, desso parla e man!|I ga dito che i xe amissi. I ga dito.|Xe tuto pronto, manca soeo l'ambulansa!|{B} ga un ocio che no me piase!|Metive sentai, che dura poco!|Se vince, se perde, dopo gelato par tuti!|Stasera se fa sul serio, o quasi!|{A} se scalda. {B} xe za coto!|Do nutrie, na arena, gnanca un seroto!|Vardè che grinta! O xe fame?|Prima fila tuta ocupada dai parenti!|Se parte! Mama, spegni el brodo!|{A} saluda a zia. Sbajà: no xe a zia!|El publico xe caldo, a gasosa no!|Co sti do no se sa mai. Mai!|Pronti? Lori sì, mi no!|Ga sonà e campane: o xe el gong?|{B} ga dormìo mal, se vede!|Tuti i posti ocupai, anca queo del gato!|Chi che perde lava i piati!|Qua se scrive a storia, a matita!",
    primo: "Taca a musica! Prima bota!|{A} taca suito, sensa gnanca saeudar!|E uno! El conto xe verto!|{B} ga pena capìo che xe scominsià!|Bongiorno {B}, sveja!|{A} ga tajà el nastro!|Prima s-ciafa dea serata, bea neta!|Xe partìo el tassametro!|{B} dixe: speta, no iero pronto!|Eco el benvegnù de {A}!|Rota a giassa. E anca qualcossa altro!|{A} no ga spetà l'antipasto!|A prima no se scorda mai!|{B} ringrassia par el pensiero!|Vantajo {A}, e semo ai saeudi!|Qua no se ciacoea, se mena!",
    pugno: "Che papina de {A}!|Drita sul muso, sensa scontrin!|{B} ga sentìo e campane de San Nicoeò!|Un pugno cussì no se compra al marcà!|{A} ga e man che spussa de vitoria!|S-ciao dente!|Questa ghe resta fin Pasqua!|{B} vede e stee, e xe ancora ciaro!|Toc toc! Chi xe? Un pugno!|{A} ghe ga stirà e pieghe!|Che bota, tremava i goti al bar!|{B} ga cambià profio!|Man pesante, cuor contento!|{A} ga firmà: racomandata co ricevuta!|Ghe ga sistemà el riporto!|Pugno a chiometro zero!|{B} pensava ae vacanse, eco cossa sucede!|Do dei soi, sensa giassa!|{A} ghe ga dà a sveja!|El naso de {B} ga dito basta!|Roba da farse vardar dal dotor!|Un carton de quei boni!|{B} desso conosse {A} ancora mejo!|Se sentìo fin Ponte de Piave!|Ghe ga lucidà i denti!|{A} mena come in cantier!|Vardè el muso de {B}: na pitura!|Presente! E {A} ghe ga dà el regaeo!|Che sventoea, se ga girà anca el publico!|{B} se ricorda desso che gaveva un impegno!|Un pugno al volo, sensa busta!|{A} no ga dito gnente, ma se ga capìo!|{B} conta i denti: i xe ancora tuti? Quasi!|Botega verta, {A} consegna a casa!|Quea fa mae anca a mi!|Xe rivà el postin!|A man de {A} xe un feromodo, quando che el riva in orario!|Sul grugno! Sul grugno!|{B} ga oci storti, ma ghe dona!|Ciapa e porta a casa!|Neta come na cana de fosseto!|{A} fa i conti col muso de {B}!|Qua ghe voe un biso de bisteca sora!|Pugno co l'obligo de ricevuta!|Che man! E dixe che fa lavoro de uficio!|Desso el capeo de {B} ghe va streto!|{B} ga ciapà un sgorlon!|Come verzar na nosa, ma pì divertente!|Ghe ga cavà el sono de dosso!|Un bel cartelin rosso, ma sensa arbitro!|{A} o saeuda co cinque dei seradi!",
    calcio: "Che peada!|{A} ghe ga stampà a siaea!|Nùmaro quarantatrè, stampà sua pansa!|{B} ga el segno dea scarpa!|Calcio de rigore, e xe gol!|{A} mete el pie, {B} mete el resto!|Peada nel sentà, clasica!|I schinchi de {B} fa causa!|Ghe ga spolverà el vestito!|Che gamba! Pare na gru!|{B} ga ciapà el tram. Quel grosso!|Stivaeada de prima cualità!|Peada cussì, gnanca el musso!|{A} ga tirà fora a gamba bona!|{B} voeva partir, desso ga a spinta!|Un calcio al passà e uno a {B}!|Punta e taco, come i balarini!|{B} se ga piegà come na carega da spiagia!|Ghe ga verto a porta coi pie!|Scarpe nove, le provava!|{A} camina sora i probeemi. E sora {B}!|Se sente ancora l'eco!|Calcio in pansa: adio cicheti!|{B} ga fato el giro e xe tornà!|A gamba xe longa, a passiensa curta!|Che anca! E a so età!|{A} ghe ga mostrà a porta!|Roba da campo de rugby!|Peada spedìa, consegna imediata!|{B} desso ga do ombeighi!|Sora i zenoci no vae! Ah, no ghe xe regoe!|Un tango, ma tuto {A}!|Ghe ga dà el via coi pie!|Se {B} iera un baeon, iera in Piave!|Che sgambada, da festa dea sagra!|{B} desso siga in falseto!|Peada co a rincorsa, vae dopio!|Che bona gamba, e gnanca in palestra!|{A} ghe ga fato el timbro dea posta!",
    parata: "{B} para! E ringrassia i brassi!|Porta sarada, torna doman!|{B} ga sarà botega!|No se passa, senso unico!|{A} ga sonà, nissun ga verto!|Muro maestro, no se toca!|{B} se ripara come da un temporae!|Ghe ga dito de no!|Difesa in piera d'Istria!|{A} bussa, {B} fa finta de no esserghe!|Tuto sui brassi, doman crema!|{B} ga l'ombrea verta!|Ben parà, vecio mio!|Ostarìa sarada par turno!|{A} contro el muro: tegne el muro!|Serà! Ferie fin al sie!|Xe na sarasinesca!|{B} conosse el mestier!|Gnanca na sgrafa!|Parada e ringrassiamento!|Più duro de un pan vecio!|{A} se fa mal da soeo!|Qua ghe voe el permesso de costruir!|{B} para anca i mussati!|Na cassaforte, sto {B}!|No xe vegnùo gnanca un spìfero!|Cemento armà, e xe pena getà!",
    perfetta: "PARATA PERFETA! Ma chi xe, San Marco?|{B} ga visto el futuro!|Al milimetro! Roba da geometra!|{B} ga fermà el tempo!|{A} xe restà co a man in aria!|Che riflessi! E no ga gnanca fato marenda!|No se move na foja, para tuto!|{B} para e fa anca l'ocioino!|Precision svissera, acento trevisan!|{A} varda a man: funsiona ancora?|Questa va su a teevision!|Parada da quadro in saeoto!|{B} gaveva za leto el gionae de doman!|Ma come ga fato?! Come?!|{A} ghe domanda scusa!|Gnanca el portier dea Nasionae!|Livèa e fio a piombo: perfeta!|El publico xe in pie, i sentai anca!",
    contro: "{A} ghe ga robà el tempo!|{B} partiva, {A} iera za rivà!|Contro! Come a briscoea co l'asso!|{B} ga trovà quel che no sercava!|Sul più beo! Tac!|{B} gaveva na idea. Gaveva!|{A} ga fato prima, come sempre!|Pensa prima, mena dopo! {A} ga fato el contrario!|{B} xe ndà a sbatarghe contro!|Colpo d'incontro: piaser de conosserte!|Ghe ga sarà a boca a metà frase!|{B} ga verto, {A} xe entrà!|Tempismo da pistor!",
    presa: "{A} o ciapa e o buta via!|Voeo sensa bilieto par {B}!|{B} vede l'arena da un altro lato!|Ciapà e spedìo!|{A} ga fato pulisia!|{B} svoea! Atenti ai fii dea luce!|Eco dove xe finìo el tapeo da sbatar!|{A} ga spostà i mobii!|Tera, aria, tera: giro compìo!|{B} ga baeà sensa voér!|Butà fora come a scoassa el marti!|Che svoeo! Gnanca a Canova ghe xe sti decoli!|{A} no ghe piaseva dove che stava {B}!|Ateragio de fortuna!|{B} ga misurà el pavimento co a schena!|Smontà e rimontà, vansa do vide!|{A} o ga tratà come un saco de cemento!|E voea, e voea... xe ndà!|Xe ndà a catar i colombi!|{B} pesa! Ma {A} no se lamenta!|Trasporto ecesionae, scansarse!|Che presa! E dopo che mòea!|{B} ga lassà el stampo par tera!|Sua schena! Doman no se alsa dal leto!|Giro de valser, finàe a sorpresa!|{A} ghe ga cambià indiriso!|Se bala! Par tera, ma se bala!|{B} cerca el soeo. Trovà!|Rovesià come na frità!|Queo iera un trasloco!|{B} ga ciapà el ascensor. Par in xo!|Ciapà par el coeo come un gato!|{A} o ga messo via, come i vestiti de inverno!|Se verze e danse!|Voeo dirèto, sensa bagajo!",
    liberato: "{B} se moea! Scivoeo come un bisato!|Come el saon: ghe xe scapà!|No ghe sta! {B} torna in pie!|{A} strense e no resta gnente!|{B} ga dito: speta un fiatin!|Moeame! E ga moeà!|Più onto de un bisato, no se ciapa!|Contrato rescisso!|{B} se ga ricordà de aver i brassi!|Abrassio rifiutà!|{A} resta co a giaca in man!",
    speciale: "Eco a {M}! Sconder i putei!|{A} tira fora a {M}!|A {M}! Chi ga pagà el bilieto xe contento!|{M}: roba fata in casa!|{A} gaveva a {M} in scarsea!|Atension: {M}!|Dopo a {M} se paga dopio!|A {M}, risseta dea nona!|{B} no gaveva leto e istrussion!|{M}, sensa conservanti!|Questa no iera sul menù!|{A} ga verto el casetin dee robe serie!|{B} dixe che vae gnente. Vae, vae!|Varda che roba! {M}!|Ghe voeva a {M} par sveiarme!|{A} fa vedar cossa che sa far!|Ma dove a tegneva sconta?|{M}! Me ga cascà el goto!|{B} de trasverso, {A} contento!|Produssion locae, garansìa do ani!|El mejo de {A} in tre secondi!|{M}: provar par credar!|Dal vivo xe ancora pezo!|Sta roba dovaria esser vietada!",
    super: "MAMA MIA! {M}!|{M}! Ciamè el sindaco!|Tremava anca el campanie!|{A} ga svodà el magasin!|Spetè che me sugo i oci: {M}!|Questa a conto ai nevodi!|{B} ga visto passar tuta a vita. Do volte!|Ga saltà a luce a mesa Treviso!|{M}! E dopo? Dopo gnente!|Tuta a carica, tuta sul muso!|A fine del mondo xe rivada in anticipo!|{A} no ga tegnùo gnente par doman!|Ciapa! E porta a casa anca el resto!|Questa vae el presso del bilieto!|Ma xe legàe?!|{B} spedìo in Austria sensa passar pal Brenero!|Se {B} se alsa, vado in pelegrinajo!|Gnanca a San Martin tuto sto fogo!|A tera ga dito ahia!|{M}! Mi vado a casa, no posso veder de mejo!|El vissin ga ciamà i carabinieri!|Finio el credito, finìo {B}!|Altro che fogo d'artificio!|Ghe ga dà anca i interessi!|Se sente spussa de brusà: xe {B}!",
    combo: "{A} no se ferma più, xe inrabià!|E uno, e do, e tre: gheto fato el conto?|Pare e rane, una drio l'altra!|{B} ga l'abonamento!|A ripetission, come e tasse!|{A} ga catà el ritmo!|Do par uno, tre par do, oferta!|No ghe dà gnanca el tempo de lamentarse!|{B} xe un tamburo!|Come el lunedì: no finisse mai!|Pica pica pica! Fermèo!|{A} sona, {B} fa a batarìa!|Tuta a coession conpleta!|Uno tira l'altro, come e siarese!|Na fiaba! E semo al finàe!|{B} ga perso el conto, mi anca!|Moea el bocia! No el moea!|Na grandinada, e no gavemo coverto a machina!|{A} fa i straordinari!|No xe na combo, xe na catastrofe!|Un minuto de silensio par {B}!|Man de oro, colpi de piombo!|Ghe ne xe ancora? Ghe ne xe ancora!|Scontrin longo cussì!|{A} ga ciapà a rincorsa e no trova el freno!|Pare tempesta sui copi!|{B} ga domandà el bis? Eco el bis!|Na man lava l'altra, tute do lava {B}!",
    bassa: "{B} xe al lumissin!|{B} tegne duro co i denti. Quei che resta!|Un sofio e casca!|{B} ga el serbatoio in riserva!|Ghe resta na scoresa de vita!|{B} pensa ae vacanse!|Mancarà poco, scaldè a machina!|{B} fa finta de gnente. No ghe riesse!|Semo al dessert!|{B} sta in pie par abitudine!|Ghe xe odor de fin!|{B} ga visto a nona co a man alsada!|Se pol cascar, ma co stie!|Un altro e se va a casa!|{B} xe pì in leto che in pie!|A candea trema!|El dotor xe za in scarpe!|{B} respira co e recie!|Tegni bota, {B}! Dai che xe quasi sera!|{A} sente el profumo del bacalà dea vitoria!|{B} speta un miracoeo, che ancuò xe sarà!|Se {B} stranua casca!|{B} ga za messo el pijama!|Un fià de aria e xe finìa!|{B} ga e gambe de poenta tenara!",
    rimonta: "{A} iera cotto! E invesse!|Atension, {A} torna!|Ga cambià el vento!|{B} festegiava. Mae!|Mai dir gato!|{A} se ga ricordà de aver voja!|Risussità, e no xe gnanca Pasqua!|Desso {B} suda fredo!|Chi gaveva strassà el bilieto ghe core drio!|Ribaltón! Come al governo!|{A} ga trovà e monede par n'altro giro!|Gnente xe scrito, gnanca co a pena!",
    noia: "Disturbemo?|Se voè ve porto un cafè!|Xe na barufa o na riunion?|I se varda. I se varda ancora.|Fasso ora de farme un panin!|Mi iero vegnùo par e bote!|I sta parlando de afito?|Se move de pì a statua in piassa!|{A} pensa. Fumo dae recie!|Ndemo, che xe tardi!|Chi se move prima paga el gelato!|Gnanca do condomini in assemblea!|Go visto lumeghe pì decise!|Metè na musica romantica!|I speta el permesso del Comune!|Gavè finìo a baterìa?|Un minuto de silensio. Par chi?|El publico dorme, parlemo pian!|Desso i se scambia el nùmaro!|I ga paura de sporcarse!|Tuta sta prudensa! Gnanca in rotonda!|Se continuemo cussì fasso a dichiarassion dei rediti!|Vegnì qua o ve dago mi!|I xe in smart working!|Un cruciverba intanto?|Se no scominsiè ve taco mi!|I ga perso el fogio dee istrussion!|Dighe al paron che i xe in pausa cafè!|Go fato ora a crescar a barba!",
    vuoto: "{A} mena l'aria, che no ga colpa!|{A} ga ciapà na mosca!|Fora! De un chiometro!|{B} iera za ndà al bar!|{A} ghe ga dà al vento!|Mira da catar i oci!|Ga sbaià indiriso!|Par poco! Par un campo de poco!|L'aria ringrassia!|{A} fa ginastica!|Bel movimento, pecà par el resultato!|{B} no ghe iera, passè doman!|Na bota al gnente, el gnente xe in pie!|Altro che mira, ghe voe el GPS!|{A} rinfresca l'ambiente!|Se ghe ciapava, ghe ciapava ben!|Sta qua a segnemo soeo par simpatia!",
    tempo: "Diese secondi! Movive!|El tempo xe finìo, i schei anca!|Ultimi giri de reoio!|Se sera! Ultima ordinassion!|Xe tardi, xe tardi, xe tardi!|Quel che gavè da far, fèo!|El paron sbassa a sarasinesca!|Desso o mai pì! Pitosto desso!|Dai che perdemo l'ultima coriera!|Chi xe davanti staga atento!|Come el venare ae siè: tuti a casa!|Tic tac, tic tac, e no xe el dentista!",
    ko: "{B} XE PAR TERA! E xe comodo!|FINIA! Portè na cuerta!|{B} ga serà i oci e verto a boca!|Bona note {B}, sogni de oro!|Ghe ga stuà a luce!|Tirè zo a clèr!|{B} conta e formighe!|Se dorme mejo che in albergo!|Xe cascà come na pera marsa!|{A} neta e se lava e man!|{B} ga dito basta co tuto el corpo!|Disdir a sena de {B}!|Questa no se conta, se pianze!|Un tonfo che se ga sentìo a Mestre!|Capa e O, come i ovi!|{B} ga tocà el fondo, e xe duro!|A tera xe bassa, ma {B} ghe xe rivà!|Ciamè el feramenta, ghe xe da drisar!|{B} fa el tapeo, e ghe vien ben!|Finìo el fià, finìo el bal!|No ste dir gnente a so mama!|{A} ga spento {B} co a ciave!|Xe ora de portar via i tochi!|Qua finisse a predica!|Adio {B}, scrivene!|Steso come el bucato!|{B} xe in modaità aereo!|Chi casca par ultimo ride!|{A} riceve in ufissio dae nove ae dodese!|Scoea finìa, tuti a casa!|{B} ga scomissià a contar e stee!|Portèghe un cussin!|Riposa ben, fin al prossimo round!|{A} ga sarà a pratica!|Timbrà, protocoeà, archivià!",
    nonna: "A nona! Chi ga verto a porta aea nona?|Fogo amico da bordo campo!|Arbitro! A nona xe in campo!|A nona no se tien pì!|Ocio che a nona mena sul serio!|A nona ga parlà. Tuti muti!|Intervento dea famegia!|Se ghe move a nona, xe grave!|Co a nona se alsa, se scampa!|Mejo do carabinieri che na nona!",
    sfonda: "{A} ga butà zo el muro! Chi paga?|{B} ga cambià Comune!|Verto el passagio, sensa permesso!|{B} xe passà par el muro! Ghe iera a porta!|Trasloco imediato, spese a carico de {B}!|Abuso edilissio! Ciamè el geometra!|E desso se mena anca de là!|{B} voeva cambiar aria: servìo!|Demolission gratis, dita {A}!|Se slarga el ring! De bruto!",
    perfetto: "PERFETO! Gnanca spetenà!|{A} no ga suà gnanca na giossa!|{B} iera qua? No me ne so incorto!|Vinti a zero! E xe un sport!|{A} pol tornar in uficio, el camisoto xe neto!|Gnanca na sgrafa! {B}, tuto ben a casa?|Na lession, co compiti par casa!|{B} ga pagà par vardar!|Pì che un incontro, na dimostrassion!|{A} ga fato tuto, anca par {B}!",
    pari: "Pari! E desso chi paga?|Uguai! Come do fete de saeado!|Se va aeo sparegio, tegnì i posti!|Nissun vince, gelato par tuti!|Pari e pata! Se ricomincia, animo!|Gnanca a San Sebastian tuta sta suspense!|Bisogna misurarli col metro!|Desso chi sbaja paga a sena!",
    commento: "Che serata, siori!|Me nona menava pì forte, ma sti qua se impegna!|Qualcun spegna a poenta!|Go a voxe che va via!|Ma i xe assicurai?|Vardè che bel fondae, e lori se mena!|El publico domanda: xe legàe?|Se ciama sport. Me par.|{A} ga imparà vardando i gaeti!|{B} ga magnà poco, se vede!|Un saeudo ai amissi del bar!|Chi ga perso un dente passa in cassa!|Se fusse na partìa de briscoea i gavaria za ribaltà a toea!|Pensar che domatina i ga da lavorar!|No fè cussì a casa! In uficio sì!|Se i se voe ben, no se vede!|{A} ga el fogo, {B} ga el fastidio!|Vien da domandarse el parché. Dopo passa.|Magno un gelato e torno!|Vojo na carega come {B}: che incassa ben!|Par mi i se conosse da putei!|Do cussì no i se trova gnanca al museo!|Tuta salute!|Stasera nissun va a dormir!|Me sbaio o {B} xe pì basso de prima?|Se i fusse sordi se sentiria lo stesso!|Semo tuti amissi. Dopo.|Bisognaria far pagar el bilieto!|Se vede che {A} xe de bona fameja. Mena anca so pare!|Che cuor! Che gambe! Che fadiga!|Mi gavaria za ciamà un taxi!|Chi xe che ga lassà verto el frigo? Che aria!|El publico se ga alsà. No, va in bagno.|Bea serata, pecà par {B}!|Ste atenti ae sinte e ae scarpe!|Do pugni, na merenda, do pugni: xe a dieta giusta!|El dise che xe un zogo. Dighelo a {B}!|{A} ga l'argento vivo! {B} el piombo!|Un aplauso al custode che dopo neta!|Se conossemo tuti, xe queo el beo!"
  };
  var K = {}, tot = 0;
  Object.keys(F).forEach(function (k) { K[k] = F[k].split("|"); tot += K[k].length; });
  // quanto conta un fatto: chi vale di piu' interrompe chi sta parlando
  var PESO = { commento: 0, vuoto: 1, noia: 1, parata: 1, calcio: 2, pugno: 2, inizio: 3, combo: 3, primo: 4, liberato: 4, contro: 4, bassa: 4, speciale: 5, presa: 5, rimonta: 5, tempo: 5, perfetta: 6, "super": 7, nonna: 8, pari: 8, sfonda: 9, ko: 9, perfetto: 9 };
  var OGNI = { commento: 0.5, vuoto: 0.25, parata: 0.22, calcio: 0.3, pugno: 0.26, combo: 0.8, contro: 0.7 };   // quante volte, quando capita
  var spento = false, C = null;
  function caso(n) { var x = Math.sin(n * 78.233 + 12.9898) * 43758.5453; return x - Math.floor(x); }
  function nuovo(s) {
    return { p: s.partita, tick: s.tick - 1, fase: "", usate: {}, voce: null, muti: 0, colpi: 0, ultimo: s.tick, vite: s.giocatori.map(function (g) { return g.vita; }), prima: null, basso: [0, 0], scarto: 0, n: 0, rounds: s.round.length, lancio: -1 };
  }
  function nome(s, i) {
    var t = N.dati[s.giocatori[i].id].nome, p = t.split(" ");
    if (N.dati[s.giocatori[i].id].dio) return t;                  // mai "Dio" da solo: col resto della frase verrebbe fuori una bestemmia
    // di solito basta il nome di battesimo; gli articoli e i titoli restano attaccati
    if (/^(El|La|Il|Lo|I|Don|DJ|Nonna|Mamma|Babbo|Gran)$/i.test(p[0]) && p[1]) return p[0] + " " + p[1] + (/^(Gran)$/i.test(p[1]) && p[2] ? " " + p[2] : "");
    return p[0];
  }
  function di(s, tipo, a) {
    var o = C.voce, peso = PESO[tipo], r = caso(s.partita % 9973 + s.tick * 1.37 + tipo.length);
    if (OGNI[tipo] !== undefined && r > OGNI[tipo]) return;
    if (o && s.tick - o.t < o.d && peso <= o.peso) return;
    if (peso < 4 && s.tick < C.muti) return;
    var l = K[tipo], u = C.usate[tipo] = C.usate[tipo] || [], k = Math.floor(caso(s.partita % 7919 + s.tick * 0.77 + C.n * 13) * l.length);
    if (u.length >= l.length) u.length = 0;
    while (u.indexOf(k) >= 0) k = (k + 1) % l.length;
    u.push(k); C.n++;
    var g = s.giocatori[a], m = g.azione >= 2 ? N.dati[g.id].mosse[g.azione].nome : "", t = l[k];
    if (/\{M\}/.test(t) && !m) t = "{A} fa e robe serie!";
    t = t.replace(/\{A\}/g, nome(s, a)).replace(/\{B\}/g, nome(s, 1 - a)).replace(/\{M\}/g, m);
    C.voce = { t: s.tick, d: Math.max(120, Math.min(210, 62 + t.length * 2.7)), testo: t, peso: peso };
    C.muti = s.tick + C.voce.d + 100 + Math.floor(150 * r);
  }
  function guarda(s) {
    if (!C || C.p !== s.partita || s.tick < C.tick || s.tick - C.tick > 200) C = nuovo(s);
    if (s.tick === C.tick) return;
    C.tick = s.tick;
    var g = s.giocatori, i, persa = [C.vite[0] - g[0].vita, C.vite[1] - g[1].vita], fase = C.fase, preso = C.lancio;
    C.fase = s.fase;
    C.vite = [g[0].vita, g[1].vita];
    C.lancio = s.lancio ? s.lancio.i : -1;                // il danno della presa arriva quando la presa e' gia' finita: serve sapere chi teneva
    if (s.fase !== fase && s.fase === "round") { C.basso = [0, 0]; C.prima = null; C.scarto = 0; }
    if (s.fase === "lotta" && fase === "round" && !s.round.length) di(s, "inizio", s.partita % 2);
    if (s.sfonda && !C.volo) di(s, "sfonda", 1 - s.sfonda.i);
    C.volo = !!s.sfonda;
    if (s.nonna && !C.nonna) di(s, "nonna", 0);
    C.nonna = !!s.nonna;
    if (s.fase === "lotta" && !s.sfonda) {
      for (i = 0; i < 2; i++) {
        var a = 1 - i, att = g[a];
        if (persa[i] > 0) {
          C.ultimo = s.tick;
          if (!C.prima && !s.round.length) { C.prima = 1; di(s, "primo", a); }
          else if (preso === a && !s.lancio) di(s, "presa", a);
          else if (att.azione === 4) di(s, "super", a);
          else if (att.azione >= 2) di(s, "speciale", a);
          else if (att.combo >= 4) di(s, "combo", a);
          else if (persa[i] > 0 && att.azione >= 0) di(s, att.azione ? "calcio" : "pugno", a);
          if (g[i].vita > 0 && g[i].vita < 190 && !C.basso[i]) { C.basso[i] = 1; di(s, "bassa", a); }
          var d = g[a].vita - g[i].vita;
          if (C.scarto && Math.sign(d) === -Math.sign(C.scarto) * 1 && a === (C.scarto > 0 ? 1 : 0) && d > 40) { C.scarto = 0; di(s, "rimonta", a); }
          if (Math.abs(g[0].vita - g[1].vita) > 380) C.scarto = g[0].vita - g[1].vita;
        }
      }
      if (preso >= 0 && !s.lancio && !persa[1 - preso]) di(s, "liberato", preso);
      s.effetti.forEach(function (e) {
        if (e.eta !== 0 && e.eta !== 1) return;
        var chi = Math.abs(e.x - g[0].x) < Math.abs(e.x - g[1].x) ? 0 : 1;
        if (e.tipo === "perfetta") di(s, "perfetta", 1 - chi);
        else if (e.tipo === "contro") di(s, "contro", 1 - chi);
        else if (e.tipo === "blocco") { C.ultimo = s.tick; di(s, "parata", 1 - chi); }
      });
      for (i = 0; i < 2; i++) if (g[i].azione >= 0 && g[i].azione < 2 && !g[i].preso && g[i].t === 20 && g[i].finestra < 0) di(s, "vuoto", i);
      if (s.modo !== "allenamento" && s.tempo === 600) di(s, "tempo", 0);
      if (s.tick - C.ultimo > 400) { C.ultimo = s.tick - 60; di(s, "noia", s.tick % 2); }
      else if (s.tick % 420 === 0) di(s, "commento", s.tick % 840 ? 0 : 1);
    }
    if (s.round.length > C.rounds) {
      C.rounds = s.round.length;
      var r = s.round[C.rounds - 1], v = r.vincitore - 1;
      if (v < 0) di(s, "pari", 0);
      else if (r.vite[v] === 1000 && r.ko) di(s, "perfetto", v);
      else if (r.ko) di(s, "ko", v);
    }
  }
  function disegna(c, s, tocco) {
    guarda(s);
    var o = C.voce, e = o ? s.tick - o.t : -1;
    if (spento || !o || e < 0 || e > o.d || s.fase === "fine" || s.fase === "round" || s.fase === "chiudi") return;
    var en = Math.min(1, e / 9), es = Math.max(0, (e - o.d + 9) / 9), k = 1 - Math.pow(1 - en, 3);
    c.save();
    c.globalAlpha = Math.min(1, en * 2) * (1 - es);
    c.font = "italic 900 36px " + (N.CARATTERE || "Arial");
    var w = Math.min(1000, c.measureText(o.testo).width), W = w + 150, x = (tocco ? 880 : 960) - W / 2, y = 868 + 40 * (1 - k);
    c.fillStyle = "rgba(10,7,22,.86)";
    c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + W, y); c.lineTo(x + W - 16, y + 60); c.lineTo(x, y + 60); c.fill();
    c.fillStyle = "#ff4a2e";
    c.beginPath(); c.moveTo(x + 16, y); c.lineTo(x + 92, y); c.lineTo(x + 76, y + 60); c.lineTo(x, y + 60); c.fill();
    // microfono
    c.save(); c.translate(x + 46, y + 30); c.rotate(-0.5 + 0.08 * Math.sin(e * 0.5) * (e < o.d * 0.7 ? 1 : 0));
    c.fillStyle = "#fff"; c.beginPath(); c.arc(0, -11, 10, 0, 7); c.fill(); c.fillRect(-4, -3, 8, 24);
    c.strokeStyle = "#ff4a2e"; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, -11); c.lineTo(9, -11); c.moveTo(0, -20); c.lineTo(0, -2); c.stroke(); c.restore();
    c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#fff8e6";
    // le parole escono una dietro l'altra, come se le dicesse
    var n = Math.min(o.testo.length, Math.ceil(e * 1.5)); if (n < o.testo.length) { var sp = o.testo.indexOf(" ", n); n = sp < 0 ? o.testo.length : sp; }
    c.fillText(o.testo.slice(0, n), x + 112, y + 32, 1000);
    c.restore();
  }
  N.cronista = { disegna: disegna, voce: function () { return C && !spento ? C.voce : null; }, muto: function (b) { if (b !== undefined) spento = !!b; return spento; }, frasi: K, totale: tot };
})(window.NFC);
