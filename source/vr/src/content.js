// Continguts en català. Coordenades en el sistema de Blender (x llargada, y amplada, z alçada).
// La conversió a Three.js es fa a main.js: (x, y, z)_Blender -> (x, z, -y)_Three.

export const POIS = [
  { id: 'inici', name: "Inici · Andana", pos: [-2.3, -5.6], look: [-0.7, -1.6, 1.3] },
  { id: 'psd', name: "Portes de protecció de l'andana", pos: [2.6, -4.3], look: [-0.7, -2.0, 1.4] },
  { id: 'acces', name: 'Accés autònom (porta 2)', pos: [-0.7, -3.4], look: [-0.7, 0.0, 1.0] },
  { id: 'passadis', name: 'Passadís del cotxe', pos: [-9.1, -0.1], look: [4.0, 0.0, 1.3] },
  { id: 'pantalles', name: 'Pantalles informatives', pos: [-3.0, -0.6], look: [-0.7, 0.4, 2.1] },
  { id: 'abatibles', name: 'Seients abatibles', pos: [-1.6, 0.35], look: [-4.2, -1.3, 0.6] },
  { id: 'consignes', name: 'Taquilles intel·ligents', pos: [-8.2, 0.35], look: [-8.6, -1.4, 1.0] },
  { id: 'accessible', name: 'Espai per a cadira de rodes', pos: [5.9, -0.1], look: [9.3, 1.0, 0.8] },
  { id: 'lavabo', name: 'Lavabo accessible', pos: [5.6, -0.4], look: [6.6, -1.0, 1.1] },
  { id: 'andana', name: "Tornar a l'andana", pos: [3.6, -6.6], look: [-0.7, -1.8, 1.3] },
];

export const INFO_POINTS = [
  {
    id: 'acces', pos: [0.35, -2.75, 1.75],
    title: 'Accés autònom al tren',
    body: [
      "Quan el tren s'atura, una plataforma extensible cobreix l'espai entre l'andana i el cotxe, i les portes del tren s'obren alineades amb les de l'andana.",
      "Una persona amb cadira de rodes, cotxet o maleta pot pujar sola, sense rampa manual ni haver d'avisar amb antelació.",
      "El marc LED indica l'estat de la porta: verd, disponible; vermell, es tanca. Apropa't a la porta 2 per veure-ho.",
    ],
  },
  {
    id: 'psd', pos: [3.6, -2.55, 1.75],
    title: "Portes de protecció de l'andana",
    body: [
      "Barreres de vidre de seguretat d'alçada completa que només s'obren quan el tren és a l'estació. Eviten caigudes a la via i ajuden a prevenir suïcidis.",
      "Tenen franges gràfiques per fer visible el vidre, LED d'estat i pantalles amb l'ocupació de la zona del tren que hi ha al darrere.",
      "És un sistema que ja funciona en molts metros. La nostra proposta és integrar-lo a l'ecosistema accessible de Rodalies; no és una instal·lació homologada.",
    ],
  },
  {
    id: 'pmr', pos: [8.4, 0.2, 1.75],
    title: 'Espai per a persones amb mobilitat reduïda',
    body: [
      "Espai reservat per a cadira de rodes amb respatller encoixinat, barres a l'alçada adequada i seients preferents de color diferenciat.",
      "Està just al costat de la porta d'accés autònom i del lavabo accessible, perquè el recorregut sigui el més curt possible.",
      "El panell d'assistència té intercomunicador, polsadors grans i braille. Prova'l: fes clic al botó vermell.",
    ],
  },
  {
    id: 'info', pos: [-1.6, -0.45, 1.85],
    title: 'Informació accessible',
    body: [
      "La mateixa informació arriba per diversos canals: pantalles panoràmiques sobre cada porta, pantalla doble penjada, pantalles tàctils i avisos sonors.",
      "Textos grans i d'alt contrast, pictogrames, braille i interpretació en llengua de signes. Ningú no ha de dependre d'un sol sentit.",
      "Toca una pantalla tàctil al costat de les portes per veure'n un exemple.",
    ],
  },
  {
    id: 'ocupacio', pos: [1.9, -3.1, 2.2],
    title: "Sistema intel·ligent d'ocupació anònima",
    body: [
      "Sensors que només compten places lliures, sense identificar ningú, mostren a l'andana i a bord quina zona del tren té lloc: seients, espai flexible o espai accessible.",
      "Així cada persona es col·loca davant la porta adequada abans que arribi el tren i l'embarcament és més ràpid.",
      "Prem el botó «Ocupació» per veure les zones pintades a terra. Dades simulades.",
    ],
  },
  {
    id: 'abatibles', pos: [-3.4, -0.75, 1.45],
    title: 'Seients abatibles',
    body: [
      "Seients plegables a la paret: alliberen espai per a cotxets, bicicletes o equipatge i es despleguen quan hi ha més gent que vol seure.",
      "Els seients reversibles de l'altre costat poden canviar de sentit, com es veu en alguns trens de rodalia del món.",
      "Fes clic sobre un seient abatible per plegar-lo o desplegar-lo, o sobre un respatller per girar-lo.",
    ],
  },
  {
    id: 'consignes', pos: [-7.4, -0.45, 1.6],
    title: 'Taquilles intel·ligents',
    body: [
      "Consignes a bord per deixar maletes i bosses voluminoses durant el trajecte, sense ocupar el passadís ni les zones de pas.",
      "S'obren amb targeta o mòbil i un LED indica si estan lliures (verd) o ocupades (vermell).",
      "Fes clic sobre una porta per veure'n l'estat (simulació).",
    ],
  },
  {
    id: 'lavabo', pos: [6.1, -0.55, 1.95],
    title: 'Lavabo accessible',
    body: [
      "Lavabo amb porta corredissa automàtica, espai de gir per a cadira de rodes, barres abatibles, canviador, mirall inclinat i cordó d'emergència.",
      "A l'exterior, polsador d'obertura, senyal en pictograma i braille.",
      "Fes clic sobre la porta blava per obrir-la.",
    ],
  },
];

export const MESSAGES = {
  touch: {
    kicker: 'Pantalla tàctil · simulació',
    title: 'Hola! Què necessites?',
    body: [
      'Propera parada: <b>Barcelona Sants</b> · Sortida pel costat de l\'andana.',
      'Ocupació d\'aquest cotxe: <b style="color:#3ad07a">baixa</b>. Espai accessible lliure.',
      'Opcions: llegir en veu alta · text gran · llengua de signes · canviar idioma (CA, ES, EN, FR).',
      'Botó <b>Demanar assistència</b>: avisa el personal sense haver de fer la reserva amb antelació.',
    ],
  },
  assist: {
    kicker: 'Assistència · simulació',
    title: 'Sol·licitud enviada',
    body: [
      "El personal de Rodalies ha rebut l'avís i et respondrà per l'intèrfon d'aquest panell.",
      'Ubicació enviada: cotxe 3, espai accessible. Temps estimat de resposta: menys d\'1 minut.',
      'Simulació del prototip: no s\'envia cap avís real.',
    ],
  },
  assistPlatform: {
    kicker: 'Assistència a l\'andana · simulació',
    title: 'Ajuda en camí',
    body: [
      "S'ha avisat el personal de l'estació. També pots fer-ho des de dins del tren.",
      'Simulació del prototip: no s\'envia cap avís real.',
    ],
  },
  locker: (n, free) => ({
    kicker: 'Taquilla intel·ligent · simulació',
    title: `Taquilla ${n}: ${free ? 'lliure' : 'ocupada'}`,
    body: free
      ? ['Apropa la targeta T-mobilitat o el mòbil al lector per reservar-la i obrir-la.', 'Es desbloqueja automàticament quan arribes a la teva parada.']
      : ['Aquesta taquilla és ocupada. Les taquilles amb llum verda són lliures.'],
  }),
};
