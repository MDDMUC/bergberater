/* Parking / start GPS for Dolomites routes. No e-bike scoring.
   Lifts replace the Tölz forest-road story. Verify tolls and last rides. */
(function () {
  const hubs = {
    cinque: {
      parking: { name: "Bai de Dones / Cinque Torri chairlift", lat: 46.5006, lng: 12.0495 },
      start: { name: "Cinque Torri towers / Rifugio Scoiattoli", lat: 46.5097, lng: 12.0517 },
      ebike: {
        kind: "bahn",
        walk: "0:10–0:20 from Scoiattoli",
        ride: "—",
        saveMin: 0,
        depot: "Valley station Bai de Dones",
        en: "The chairlift does the height. When the hut road is open you can drive to Rifugio Cinque Torri. E-bike does not beat the lift.",
        de: "Der Sessellift macht die Höhe. Wenn die Hüttenstraße offen ist, Auto zur Cinque-Torri-Hütte. E-Bike schlägt die Bahn nicht."
      }
    },
    falzarego: {
      parking: { name: "Passo Falzarego / Bar Strobel", lat: 46.5189, lng: 12.0086 },
      start: { name: "Falzarego towers / Piccolo Lagazuoi", lat: 46.524, lng: 12.012 },
      ebike: {
        kind: "skip",
        walk: "0:25–0:40",
        ride: "road only",
        saveMin: 5,
        depot: "Pass parking",
        en: "Pass parking. Short walk. Leave bikes on the car.",
        de: "Pass-Parkplatz. Kurzer Fußweg. Räder am Auto lassen."
      }
    },
    valparola: {
      parking: { name: "Forte Tre Sassi / Passo Valparola", lat: 46.5195, lng: 11.986 },
      start: { name: "Monte Castello / Sass di Stria base", lat: 46.522, lng: 11.99 },
      ebike: {
        kind: "skip",
        walk: "0:25–0:45",
        ride: "—",
        saveMin: 0,
        depot: "Pass",
        en: "Pass to the wall on foot.",
        de: "Vom Pass zu Fuß an die Wand."
      }
    },
    sella: {
      parking: { name: "Passo Sella", lat: 46.5089, lng: 11.7578 },
      start: { name: "Sella towers / Piz Ciavazes", lat: 46.5085, lng: 11.767 },
      ebike: {
        kind: "skip",
        walk: "0:10–0:20",
        ride: "—",
        saveMin: 0,
        depot: "Passo Sella",
        en: "The pass is the approach. Walk.",
        de: "Der Pass ist der Zustieg. Laufen."
      }
    },
    vallon: {
      parking: { name: "Corvara Boè Bahn / Campolongo", lat: 46.5505, lng: 11.874 },
      start: { name: "Franz-Kostner-Hütte / Vallon", lat: 46.511, lng: 11.836 },
      ebike: {
        kind: "bahn",
        walk: "0:05–0:15 from the hut",
        ride: "—",
        saveMin: 0,
        depot: "Corvara valley station",
        en: "Boè Bahn to the Kostner hut. That is the time saver, not an e-bike on the scree.",
        de: "Boè-Bahn zur Kostner-Hütte. Das spart die Zeit, nicht das E-Bike im Geröll."
      }
    },
    lastoni: {
      parking: { name: "SP638 Passo Giau hairpins", lat: 46.482, lng: 12.054 },
      start: { name: "Lastoni di Formin west / Marcella", lat: 46.492, lng: 12.045 },
      ebike: {
        kind: "none",
        walk: "0:50–1:15",
        ride: "road only",
        saveMin: 5,
        depot: "Road hairpin",
        en: "Steep scree and trails. E-bike stays at the hairpin.",
        de: "Steiles Geröll. E-Bike an der Kehre lassen."
      }
    },
    misurina: {
      parking: { name: "Misurina chairlift Col de Varda", lat: 46.578, lng: 12.253 },
      start: { name: "Pilastro di Misurina", lat: 46.586, lng: 12.254 },
      ebike: {
        kind: "bahn",
        walk: "0:45 from Col de Varda",
        ride: "—",
        saveMin: 0,
        depot: "Lago di Misurina",
        en: "Chair to Col de Varda, then walk. Do not skip the hut approach time.",
        de: "Sessellift Col de Varda, dann zu Fuß."
      }
    },
    rienza: {
      parking: { name: "Höhlensteintal / Landro", lat: 46.638, lng: 12.231 },
      start: { name: "Rienzwand", lat: 46.628, lng: 12.284 },
      ebike: {
        kind: "forest",
        walk: "1:30",
        ride: "valley track only",
        saveMin: 15,
        depot: "Before the steep wall path",
        en: "Valley track is rideable a way. The wall path is not.",
        de: "Talweg teilweise fahrbar. Der Wandsteig nicht."
      }
    },
    vael: {
      parking: { name: "Paolina chair / Karerpass", lat: 46.408, lng: 11.591 },
      start: { name: "Rotwandhütte / Roda di Vael", lat: 46.415, lng: 11.63 },
      ebike: {
        kind: "bahn",
        walk: "0:15 from Paolina",
        ride: "—",
        saveMin: 0,
        depot: "Valley station",
        en: "Chairlift to the hut walls.",
        de: "Sessellift zu den Hüttenwänden."
      }
    },
    lienz: {
      parking: { name: "Laserz / Karlsbader Hütte approach", lat: 46.77, lng: 12.76 },
      start: { name: "Laserzwand north", lat: 46.775, lng: 12.785 },
      ebike: {
        kind: "hut",
        walk: "1:00+",
        ride: "valley / hut road where legal",
        saveMin: 20,
        depot: "Near Karlsbader Hütte",
        en: "Osttirol hut approach. Bike only where the road allows.",
        de: "Osttiroler Hüttenzustieg. Radl nur wo die Straße es erlaubt."
      }
    },
    brenta: {
      parking: { name: "Vallesinella / Madonna di Campiglio", lat: 46.198, lng: 10.826 },
      start: { name: "Rifugio Brentei", lat: 46.185, lng: 10.877 },
      ebike: {
        kind: "none",
        walk: "2:00 class to Brentei unless you slept there",
        ride: "banned / footpath",
        saveMin: 0,
        depot: "Valley",
        en: "Sleep at Brentei. The walk from Vallesinella is the day.",
        de: "In der Brentei schlafen. Der Zustieg aus der Vallesinella ist der Tag."
      }
    },
    croz: {
      parking: { name: "Val Brenta / Molveno side", lat: 46.142, lng: 10.968 },
      start: { name: "Croz dell’Altissimo", lat: 46.17, lng: 10.95 },
      ebike: {
        kind: "none",
        walk: "0:40+",
        ride: "—",
        saveMin: 0,
        depot: "Valley",
        en: "Foot approach to the Croz.",
        de: "Fußweg zum Croz."
      }
    },
    fedaia: {
      parking: { name: "Passo Fedaia", lat: 46.457, lng: 11.863 },
      start: { name: "Tognazza / Fedaia crags", lat: 46.457, lng: 11.863 },
      ebike: {
        kind: "skip",
        walk: "0:05–0:15",
        ride: "—",
        saveMin: 0,
        depot: "Pass",
        en: "Pass parking. Short.",
        de: "Pass-Parkplatz. Kurz."
      }
    },
    auronzo: {
      parking: { name: "Rifugio Auronzo toll road", lat: 46.612, lng: 12.293 },
      start: { name: "Tre Cime / Große Zinne south", lat: 46.618, lng: 12.166 },
      ebike: {
        kind: "skip",
        walk: "0:20–0:40",
        ride: "—",
        saveMin: 0,
        depot: "Hut",
        en: "Pay the toll, walk. Bikes do not help the scree.",
        de: "Maut zahlen, laufen."
      }
    },
    gardena: {
      parking: { name: "VF Tridentina parking below Passo Gardena", lat: 46.549, lng: 11.809 },
      start: { name: "Torre Brunico / Mur Pisciadù", lat: 46.55, lng: 11.81 },
      ebike: {
        kind: "skip",
        walk: "0:15–0:25",
        ride: "—",
        saveMin: 0,
        depot: "Hairpin parking",
        en: "Park at the ferrata lot, walk to the north walls.",
        de: "Am Klettersteig-Parkplatz, zu Fuß zu den Nordwänden."
      }
    },
    geisler: {
      parking: { name: "St. Magdalena / Villnöss", lat: 46.64, lng: 11.72 },
      start: { name: "Geisleralm / Adolf-Munkel-Weg", lat: 46.61, lng: 11.77 },
      ebike: {
        kind: "forest",
        walk: "1:00+",
        ride: "valley roads where legal",
        saveMin: 20,
        depot: "Near Geisleralm",
        en: "Forest/hut roads help. Last bit on foot.",
        de: "Forst-/Hüttenwege helfen. Letztes Stück zu Fuß."
      }
    },
    seiser: {
      parking: { name: "Seis / Kompatsch lifts", lat: 46.542, lng: 11.566 },
      start: { name: "Schlern foothill walls", lat: 46.512, lng: 11.575 },
      ebike: {
        kind: "bahn",
        walk: "0:20–0:40",
        ride: "—",
        saveMin: 0,
        depot: "Valley",
        en: "Alm lifts do the height.",
        de: "Alm-Bahnen machen die Höhe."
      }
    },
    cortinaN: {
      parking: { name: "Cortina north / Fiames", lat: 46.56, lng: 12.13 },
      start: { name: "Pomagagnon / Fiames", lat: 46.555, lng: 12.135 },
      ebike: {
        kind: "skip",
        walk: "0:30–0:40",
        ride: "town roads",
        saveMin: 5,
        depot: "Valley",
        en: "Town to the skyline on foot.",
        de: "Vom Tal zur Skyline zu Fuß."
      }
    },
    fanes: {
      parking: { name: "Capanna Alpina / Cortina Fanes trail", lat: 46.548, lng: 11.874 },
      start: { name: "Col Bechei / Fanes walls", lat: 46.58, lng: 12.054 },
      ebike: {
        kind: "forest",
        walk: "1:30+",
        ride: "forest road toward Fanes",
        saveMin: 40,
        depot: "Before the last footpath",
        en: "E-bike on the Fanes forest road is the only thing that makes Col Bechei a sane day.",
        de: "E-Bike auf der Fanes-Forststraße macht Col Bechei zum machbaren Tag."
      }
    },
    santacroce: {
      parking: { name: "La Crusc 1 / Santa Croce chairlift (Badia)", lat: 46.6089, lng: 11.8962 },
      start: { name: "Santuario Santa Croce / Sass dla Crusc west base", lat: 46.6143, lng: 11.9383 },
      ebike: {
        kind: "bahn",
        walk: "0:45–1:00 from sanctuary to wall",
        ride: "—",
        saveMin: 0,
        depot: "La Crusc valley station / Badia",
        en: "Chair to Santa Croce sanctuary, then trail / scree to the west wall. Confirm lift hours.",
        de: "Sesselbahn zum Heiligkreuz-Heiligtum, dann Weg / Geröll zur Westwand. Bahnzeiten prüfen."
      }
    },
    gardeccia: {
      parking: { name: "Gardeccia / Vajolet (Rosengarten)", lat: 46.447, lng: 11.632 },
      start: { name: "Scalette path 583 / Rosengarten towers", lat: 46.455, lng: 11.64 },
      ebike: {
        kind: "skip",
        walk: "0:20–0:40",
        ride: "road only",
        saveMin: 5,
        depot: "Gardeccia",
        en: "Park at Gardeccia. Walk the Scalette. Leave bikes at the lot.",
        de: "Parken in Gardeccia. Scalette zu Fuß. Räder am Parkplatz."
      }
    },
    dibona: {
      parking: { name: "Rifugio Dibona parking", lat: 46.5355, lng: 12.0685 },
      start: { name: "Tofana di Rozes · Primo Pilastro", lat: 46.54, lng: 12.075 },
      ebike: {
        kind: "skip",
        walk: "0:30–0:45",
        ride: "toll / hut road",
        saveMin: 0,
        depot: "Dibona lot",
        en: "Drive the Dibona hut road when open. Short walk to the first pillar.",
        de: "Dibona-Hüttenstraße wenn offen. Kurzer Fußweg zum ersten Pfeiler."
      }
    }
  };

  const map = {
    "dolo-orizzonti": "falzarego",
    "dolo-bella-monella": "falzarego",
    "dolo-the-wall": "falzarego",
    "dolo-grande-guerra": "falzarego",
    "dolo-pacchia": "falzarego",
    "dolo-aspettando": "falzarego",
    "dolo-quel-calcare": "falzarego",
    "dolo-col-bos-tex": "falzarego",
    "dolo-francesca": "falzarego",
    "dolo-gusela-facile": "falzarego",
    "dolo-sole-metallo": "valparola",
    "dolo-ultima-thule": "valparola",
    "dolo-gino-bellumat": "vallon",
    "dolo-mani-guida": "vallon",
    "dolo-eva-dorme": "vallon",
    "dolo-murfreid": "vallon",
    "dolo-luna-piena": "vallon",
    "dolo-sasso-nove": "vallon",
    "dolo-guide-cinque": "cinque",
    "dolo-barancio-nw": "cinque",
    "dolo-olga": "cinque",
    "dolo-ignazio-dibona": "cinque",
    "dolo-lusy-nord": "cinque",
    "dolo-miriam": "cinque",
    "dolo-inglese": "cinque",
    "dolo-quarta-normale": "cinque",
    "dolo-dimai": "cinque",
    "dolo-finlandia": "cinque",
    "dolo-franceschi": "cinque",
    "dolo-barancio-nord": "cinque",
    "dolo-quarta-bassa": "cinque",
    "dolo-cinque-nw-sport": "cinque",
    "dolo-dibona-nasce": "cinque",
    "dolo-raponzole": "cinque",
    "dolo-averau-normale": "cinque",
    "dolo-steger": "sella",
    "dolo-kaminfuehre": "sella",
    "dolo-delenda": "sella",
    "dolo-kasnapoff": "sella",
    "dolo-freccia-bis": "sella",
    "dolo-maria-kante": "sella",
    "dolo-giovanni-paolo": "sella",
    "dolo-down-motorbikes": "sella",
    "dolo-ottovolante": "gardena",
    "dolo-oro-carbone": "gardena",
    "dolo-bolognesi": "lastoni",
    "dolo-rampa-formin": "lastoni",
    "dolo-paolo-amedeo": "lastoni",
    "dolo-nikibi": "lastoni",
    "dolo-re-artu": "lastoni",
    "dolo-super-tegolina": "lastoni",
    "dolo-love-my-dogs": "lastoni",
    "dolo-cecilia": "lastoni",
    "dolo-dallago": "lastoni",
    "dolo-menardi-alvera": "lastoni",
    "dolo-wolkenreise": "misurina",
    "dolo-aramsamsanna": "misurina",
    "dolo-hat-spass": "rienza",
    "dolo-tre-cime-normale": "auronzo",
    "dolo-roda-vael": "vael",
    "dolo-latemar-msl": "vael",
    "dolo-geisler-msl": "geisler",
    "dolo-schlern-msl": "seiser",
    "dolo-laserz-nord": "lienz",
    "dolo-laserz-sockel": "lienz",
    "dolo-brenta-brentei": "brenta",
    "dolo-croz-altissimo": "croz",
    "dolo-fedaia-tognazza": "fedaia",
    "dolo-pomagagnon": "cortinaN",
    "dolo-fiames": "cortinaN",
    "dolo-los-angeles": "fanes",
    "dolo-superponzio": "fanes",
    "dolo-thriller-bechei": "fanes",
    "dolo-heiligkreuz": "fanes",
    "dolo-cunturines": "fanes",
    "dolo-cerullova": "cinque",
    "dolo-dimai-nord": "cinque",
    "dolo-ercole": "vallon",
    "dolo-palestra-lago": "vallon",
    "dolo-ludomania": "vallon",
    "dolo-claudia": "lastoni",
    "dolo-cengia-martini": "falzarego",
    "dolo-laserzgeischt": "lienz",
    "dolo-alvera-averau": "cinque",
    "dolo-vipera": "cinque",
    "dolo-ghedina-luisa": "lastoni",
    "dolo-sport-cinque": "cinque",
    "dolo-sport-averau": "cinque",
    "dolo-sport-sassi": "sella",
    "dolo-sport-frea": "gardena",
    "dolo-sport-schiavaneis": "sella",
    "dolo-sport-stria": "valparola",
    "dolo-sport-lagazuoi": "falzarego",
    "dolo-sport-oucera": "lastoni",
    "dolo-sport-landro": "rienza",
    "dolo-sport-campo": "cortinaN",
    "dolo-sport-son-pouses": "cortinaN",
    "dolo-sport-crepo-longo": "cortinaN",
    "dolo-sport-rio-gere": "cortinaN",
    "dolo-sport-bec-roces": "vallon",
    "dolo-sport-lago-federa": "lastoni",
    "dolo-sport-tognazza": "fedaia",
    "dolo-sport-laste": "fedaia",
    "dolo-sport-laghetti": "fedaia",
    "dolo-sport-andraz": "falzarego",
    "dolo-sport-rodella": "sella",
    "dolo-sport-hauenstein": "seiser",
    "dolo-sport-carezza": "vael",
    "dolo-sport-sass-dlacia": "vallon",

    // Conz New Age — only hubs we can stand behind. Unmapped Conz cards hide nav.
    "conz-un-altro-giro-di-giostra": "brenta",
    "conz-quinto-e-lina": "brenta",
    "conz-zordano": "brenta",
    "conz-via-dell-arma": "brenta",
    "conz-pisolo": "brenta",
    "conz-gongolo": "brenta",
    "conz-architetto-10": "brenta",
    "conz-via-stefano-vidi": "brenta",
    "conz-un-indovino-mi-disse": "brenta",
    "conz-soloist": "brenta",
    "conz-aurora": "brenta",
    "conz-ciliegia": "brenta",
    "conz-via-dell-ingegnere": "brenta",
    "conz-kirkaemasun": "brenta",
    "conz-raponzolo": "brenta",
    "conz-primi-passi-da-primo": "brenta",
    "conz-un-sorriso-per-tutti": "brenta",
    "conz-in-safta-ft-ci": "brenta",
    "conz-le-soleil-te-regarde": "brenta",
    "conz-hakuna-matata": "brenta",
    "conz-trilly-black-white": "croz",
    "conz-lady-castelli": "croz",
    "conz-i-violinisti": "croz",
    "conz-la-gioventu-dei-vecchi-eroi": "croz",
    "conz-la-ruga-della-madonnina": "croz",
    "conz-in-rispetto-del-passato": "croz",
    "conz-via-degli-amici-massodi": "croz",
    "conz-riccardo": "croz",
    "conz-occhio-becco": "gardeccia",
    "conz-il-fuoco-fra-le-nuvole": "gardeccia",
    "conz-della-fonte-della-giovinezza": "gardeccia",
    "conz-via-delle-guide-averau": "cinque",
    "conz-via-del-caminetto": "sella",
    "conz-via-tridentina-sella": "sella",
    "conz-finche-ce-vita": "fanes",
    "conz-via-degli-amici": "fanes",
    "conz-via-della-luna": "fanes",
    "conz-via-del-drago": "fanes",
    "conz-via-dei-camosci": "fanes",
    "conz-via-del-camino-fanis": "fanes",
    "conz-via-delle-guide-torre-lago": "fanes",
    "conz-second-life": "valparola",
    "conz-berge-in-flamme": "falzarego",
    "conz-sturmtruppen": "falzarego",
    "conz-ultimatule": "falzarego",
    "conz-ruben-gonzales": "falzarego",
    "conz-compay-segundo": "falzarego",
    "conz-corto-maltese": "falzarego",
    "conz-fante-di-cuori": "falzarego",
    "conz-odio-la-guerra": "falzarego",
    "conz-gaudeamus": "falzarego",
    "conz-brigida": "falzarego",
    "conz-pachia": "falzarego",
    "conz-la-grande-guerra": "falzarego",
    "conz-gugu": "falzarego",
    "conz-spigolo-zero": "dibona",
    "conz-finlandia": "cinque",
    "conz-dibona-nasce": "cinque",
    "conz-el-mezdi": "santacroce",
    "conz-la-crusc": "santacroce",
    "conz-tridentina-crusc": "santacroce",
    "conz-via-della-madonna": "santacroce",
    "conz-ieri-oggi-domani": "santacroce",
    "conz-lueckenbuesser": "santacroce",
    "conz-banane": "santacroce"
  };

  window.APPROACH_HUBS = Object.assign(window.APPROACH_HUBS || {}, hubs);
  window.ROUTE_HUB = Object.assign(window.ROUTE_HUB || {}, map);
})();
