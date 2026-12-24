// Copia locale dei JSON per file:// senza richieste asincrone.
window.NFC = window.NFC || {};
window.NFC.dati = {
  "01-nane": {
    id: "01-nane",
    nome: "Nane del Sile",
    sottotitolo: "il pescatore",
    segreto: false,
    colori: ["#ffc332", "#10243c", "#696839"],
    stile: "medio",
    mosse: [
      {
        nome: "Pugno di prua",
        tipo: "pugno",
        parte: "08-pugno-vicino",
        descrizione: "Lascia il remo con la mano vicina. Scatta con un diretto corto e torna in presa.",
        extra: ""
      },
      {
        nome: "Calcio di sponda",
        tipo: "calcio",
        parte: "15-piede-vicino",
        descrizione:
          "Trasferisce il peso sullo stivale lontano. Distende la gamba vicina verso il fianco e rientra in appoggio.",
        extra: ""
      },
      {
        nome: "Lancio della rete",
        tipo: "proiettile",
        parte: "09-mano-aperta-vicina",
        descrizione:
          "Apre la mano e scaglia la rete. Le maglie bloccano il rivale mentre Nane riprende il remo.",
        extra: "extra/rete-aperta.png"
      },
      {
        nome: "Remata a mulinello",
        tipo: "speciale",
        parte: "18-oggetto",
        descrizione:
          "Porta il remo indietro e lo gira due volte. Richiama la pala e si rimette in guardia.",
        extra: ""
      },
      {
        nome: "Piena del Sile",
        tipo: "super",
        parte: "18-oggetto",
        descrizione:
          "Solleva il remo e lo cala di colpo. Una grande onda percorre lo schermo mentre Nane si raddrizza.",
        extra: "extra/onda.png"
      }
    ],
    frasi: ["Te sì cascà in rete!", "El Sile no perdona."],
    articolazioni: {
      "01-testa-riposo": {
        attacco: [163, 348],
        punta: [335, 225]
      },
      "02-testa-urlo": {
        attacco: [163, 350],
        punta: [330, 225]
      },
      "03-busto": {
        collo: [362, 155],
        spalla_vicina: [194, 210],
        spalla_lontana: [526, 210],
        anca_vicina: [243, 578],
        anca_lontana: [464, 578],
        coda: [109, 558]
      },
      "04-braccio-vicino": {
        attacco: [141, 74],
        punta: [97, 287]
      },
      "05-braccio-lontano": {
        attacco: [134, 74],
        punta: [98, 278]
      },
      "06-avambraccio-vicino": {
        attacco: [77, 64],
        punta: [126, 259]
      },
      "07-avambraccio-lontano": {
        attacco: [78, 66],
        punta: [128, 255]
      },
      "08-pugno-vicino": {
        attacco: [42, 71],
        punta: [135, 80]
      },
      "09-mano-aperta-vicina": {
        attacco: [46, 116],
        punta: [232, 95]
      },
      "10-pugno-lontano": {
        attacco: [41, 122],
        punta: [102, 64]
      },
      "18-oggetto": {
        attacco: [235, 77],
        punta: [1195, 77]
      },
      "11-coscia-vicina": {
        attacco: [132, 70],
        punta: [161, 304]
      },
      "12-coscia-lontana": {
        attacco: [132, 72],
        punta: [168, 300]
      },
      "13-gamba-vicina": {
        attacco: [93, 42],
        punta: [75, 250]
      },
      "14-gamba-lontana": {
        attacco: [86, 42],
        punta: [76, 250]
      },
      "15-piede-vicino": {
        attacco: [76, 51],
        punta: [239, 130]
      },
      "16-piede-lontano": {
        attacco: [71, 53],
        punta: [242, 127]
      },
      "17a-coda-base": {
        attacco: [19, 66],
        punta: [195, 52]
      },
      "17b-coda-centro": {
        attacco: [18, 50],
        punta: [181, 36]
      },
      "17c-coda-punta": {
        attacco: [16, 34],
        punta: [182, 6]
      }
    }
  },
  "02-bepi": {
    id: "02-bepi",
    nome: "Bepi Ruspa",
    sottotitolo: "il capocantiere",
    segreto: false,
    colori: ["#ff622a", "#ffbd27", "#383740"],
    stile: "lento",
    mosse: [
      {
        nome: "Dritto da cantiere",
        tipo: "pugno",
        parte: "08-pugno-vicino",
        descrizione:
          "Raccoglie il pugno vicino e ruota la spalla. Spinge il guanto in avanti e lo ripiega sulla presa.",
        extra: ""
      },
      {
        nome: "Scarpone ferrato",
        tipo: "calcio",
        parte: "15-piede-vicino",
        descrizione:
          "Carica il ginocchio e apre il bacino. Spinge la punta rinforzata davanti a sé e ripianta il piede.",
        extra: ""
      },
      {
        nome: "Martello pneumatico",
        tipo: "speciale",
        parte: "18-oggetto",
        descrizione:
          "Punta lo scalpello in avanti e dà tre colpi ravvicinati. Il motore rincula prima del ritorno in guardia.",
        extra: "extra/detriti.png"
      },
      {
        nome: "Carica della ruspa",
        tipo: "speciale",
        parte: "04-braccio-vicino",
        descrizione:
          "Abbassa le spalle raccogliendo il busto. Scatta in avanti a spalla bassa e frena sui talloni.",
        extra: ""
      },
      {
        nome: "Getto di calcestruzzo",
        tipo: "super",
        parte: "18-oggetto",
        descrizione:
          "Punta il martello e si pianta sul terreno. Proietta una colata di calcestruzzo e assorbe il rinculo.",
        extra: "extra/calcestruzzo.png"
      }
    ],
    frasi: ["Cantiere chiuso!", "Chi ga portà el cemento?"],
    articolazioni: {
      "01-testa-riposo": {
        attacco: [213, 349],
        punta: [337, 251]
      },
      "02-testa-urlo": {
        attacco: [213, 355],
        punta: [337, 251]
      },
      "03-busto": {
        collo: [379, 105],
        spalla_vicina: [105, 154],
        spalla_lontana: [571, 159],
        anca_vicina: [211, 516],
        anca_lontana: [454, 516],
        coda: [65, 490]
      },
      "04-braccio-vicino": {
        attacco: [137, 82],
        punta: [117, 292]
      },
      "05-braccio-lontano": {
        attacco: [132, 84],
        punta: [108, 284]
      },
      "06-avambraccio-vicino": {
        attacco: [84, 72],
        punta: [151, 257]
      },
      "07-avambraccio-lontano": {
        attacco: [84, 68],
        punta: [155, 251]
      },
      "08-pugno-vicino": {
        attacco: [50, 80],
        punta: [132, 86]
      },
      "09-mano-aperta-vicina": {
        attacco: [43, 122],
        punta: [230, 101]
      },
      "10-pugno-lontano": {
        attacco: [48, 125],
        punta: [110, 66]
      },
      "18-oggetto": {
        attacco: [54, 208],
        punta: [894, 209]
      },
      "11-coscia-vicina": {
        attacco: [132, 70],
        punta: [161, 304]
      },
      "12-coscia-lontana": {
        attacco: [132, 72],
        punta: [168, 300]
      },
      "13-gamba-vicina": {
        attacco: [93, 42],
        punta: [75, 250]
      },
      "14-gamba-lontana": {
        attacco: [86, 42],
        punta: [76, 250]
      },
      "15-piede-vicino": {
        attacco: [76, 51],
        punta: [239, 130]
      },
      "16-piede-lontano": {
        attacco: [71, 53],
        punta: [242, 127]
      },
      "17a-coda-base": {
        attacco: [19, 66],
        punta: [195, 52]
      },
      "17b-coda-centro": {
        attacco: [18, 50],
        punta: [181, 36]
      },
      "17c-coda-punta": {
        attacco: [16, 34],
        punta: [182, 6]
      }
    }
  }
};
