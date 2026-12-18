/**
 * ENQUESTA "UN TREN PER A TOTHOM" – Repte 16 RENFE (24h d'Innovació 2026)
 *
 * Com fer-lo servir:
 * 1. Ves a https://script.google.com > Nou projecte.
 * 2. Esborra el codi que hi ha i enganxa tot aquest fitxer. Desa.
 * 3. Selecciona la funció crearEnquesta i prem "Executa". Accepta els permisos.
 * 4. Al registre d'execució (Ctrl+Enter) veuràs els enllaços del formulari i del full.
 * 5. Quan tinguis respostes, executa analitzarRespostes: crea la pestanya "Anàlisi".
 */

// ---------- CONFIGURACIÓ ----------

const TITOL = 'Un tren per a tothom: com vius el teu viatge a Rodalies?';

const PREGUNTA_GRAELLA = 'Amb quina freqüència et passa això quan viatges a Rodalies?';

// Categories de problemes (files de la graella). Sense comes!
const CATEGORIES = [
  'Pujar o baixar del tren (esglaó o espai entre tren i andana)',
  'Ascensors o escales mecàniques de l\'estació que no funcionen',
  'Trobar l\'andana o la sortida correcta dins l\'estació',
  'Trobar seient o un espai on anar còmode',
  'Espai per a cadira de rodes / cotxet / maletes / bicicleta',
  'Les pantalles del tren no funcionen o no s\'entenen',
  'No sento o no entenc els avisos per megafonia',
  'No sé on soc ni quan he de baixar',
  'Hi ha una incidència i no m\'expliquen què fer',
  'He de demanar ajuda a algú per fer una cosa bàsica',
  'Soroll / aglomeració / estrès dins el tren',
  'No em sento segur/a dins el tren o a l\'estació'
];

const FREQUENCIES = ['Mai', 'A vegades', 'Sovint', 'Sempre', 'No m\'afecta'];
const PUNTS = { 'Mai': 0, 'A vegades': 1, 'Sovint': 2, 'Sempre': 3 };

// Perfils (resposta múltiple). Sense comes!
const PERFILS = [
  'Tinc mobilitat reduïda',
  'Faig servir cadira de rodes',
  'Tinc discapacitat visual',
  'Tinc discapacitat auditiva',
  'Tinc discapacitat intel·lectual o cognitiva',
  'Soc una persona neurodivergent (TEA / TDAH...)',
  'Tinc més de 65 anys',
  'Viatjo amb infants o cotxet',
  'Viatjo sovint amb maleta o bicicleta',
  'No conec bé la xarxa (turista o nouvingut/da)',
  'Cap d\'aquestes'
];

const PREGUNTA_PERFIL = 'Alguna d\'aquestes situacions et descriu? (pots marcar-ne més d\'una)';

// ---------- CREAR EL FORMULARI ----------

function crearEnquesta() {
  const form = FormApp.create(TITOL);
  form.setDescription(
    'Som un equip d\'estudiants de l\'Institut Tecnològic de Barcelona participant a les 24h d\'Innovació ' +
    'amb un repte de Renfe: dissenyar un tren pensat per a tothom.\n\n' +
    'Volem conèixer els problemes reals que tens quan viatges a Rodalies. Són uns 3 minuts. ' +
    'L\'enquesta és anònima i les respostes només es faran servir per a aquest projecte educatiu.'
  );
  form.setCollectEmail(false);
  form.setProgressBar(true);
  form.setConfirmationMessage('Moltes gràcies! La teva experiència ens ajuda a dissenyar un tren millor.');

  // Consentiment
  form.addMultipleChoiceItem()
    .setTitle('Accepto que les meves respostes anònimes s\'utilitzin per a aquest projecte educatiu')
    .setChoiceValues(['Sí, accepto'])
    .setRequired(true);

  // --- Secció 1: perfil ---
  form.addPageBreakItem().setTitle('Sobre tu i els teus viatges');

  form.addMultipleChoiceItem()
    .setTitle('Amb quina freqüència agafes Rodalies?')
    .setChoiceValues(['Cada dia o gairebé', '1-3 cops per setmana', 'Algunes vegades al mes', 'Gairebé mai'])
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('Quines línies fas servir més?')
    .setChoiceValues(['R1', 'R2 / R2 Nord / R2 Sud', 'R3', 'R4', 'R7', 'R8', 'R11', 'R13', 'R14', 'R15', 'R16', 'RG1', 'No ho sé'])
    .showOtherOption(true);

  form.addMultipleChoiceItem()
    .setTitle('Edat')
    .setChoiceValues(['Menys de 18', '18-29', '30-44', '45-64', '65-79', '80 o més'])
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle(PREGUNTA_PERFIL)
    .setChoiceValues(PERFILS)
    .setRequired(true);

  // --- Secció 2: problemes per categoria ---
  form.addPageBreakItem()
    .setTitle('Els problemes del viatge')
    .setHelpText('Pensa en els teus viatges dels últims mesos.');

  form.addGridItem()
    .setTitle(PREGUNTA_GRAELLA)
    .setRows(CATEGORIES)
    .setColumns(FREQUENCIES)
    .setRequired(true);

  form.addMultipleChoiceItem()
    .setTitle('En quin moment del viatge tens més dificultats?')
    .setChoiceValues([
      'Entrar a l\'estació i arribar a l\'andana',
      'Esperar a l\'andana',
      'Pujar al tren',
      'Durant el trajecte',
      'Baixar del tren',
      'Sortir de l\'estació o fer transbordament',
      'Quan hi ha una incidència o retard'
    ])
    .showOtherOption(true);

  // --- Secció 3: la història real ---
  form.addPageBreakItem().setTitle('La teva experiència');

  form.addParagraphTextItem()
    .setTitle('Explica\'ns una situació concreta que t\'hagi passat a Rodalies i que no hauria d\'haver passat')
    .setHelpText('Què va passar, on i com et vas sentir. Com més concret, millor.');

  form.addMultipleChoiceItem()
    .setTitle('Alguna vegada has hagut de demanar ajuda o permís per fer una cosa bàsica al tren (pujar, baixar, trobar lloc, saber on ets)?')
    .setChoiceValues(['Sí, sovint', 'Sí, alguna vegada', 'No, mai']);

  form.addParagraphTextItem()
    .setTitle('Si poguessis canviar UNA sola cosa del tren o de l\'estació, quina seria?');

  form.addScaleItem()
    .setTitle('En general, quina autonomia sents quan viatges a Rodalies?')
    .setBounds(1, 5)
    .setLabels('Depenc dels altres', 'Totalment autònom/a');

  // --- Secció 4: contacte opcional per a la fase de test ---
  form.addPageBreakItem().setTitle('Opcional');
  form.addTextItem()
    .setTitle('Vols provar la nostra solució demà? Deixa\'ns un correu (opcional)')
    .setHelpText('Només el farem servir per contactar-te durant les 24h d\'Innovació i l\'esborrarem després.');

  // Full de respostes
  const ss = SpreadsheetApp.create('Respostes – ' + TITOL);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  PropertiesService.getScriptProperties().setProperty('SS_ID', ss.getId());

  Logger.log('Formulari (per compartir): ' + form.getPublishedUrl());
  Logger.log('Formulari (per editar):    ' + form.getEditUrl());
  Logger.log('Full de respostes:         ' + ss.getUrl());
}

// ---------- ANALITZAR LES RESPOSTES ----------

function analitzarRespostes() {
  const ssId = PropertiesService.getScriptProperties().getProperty('SS_ID');
  if (!ssId) throw new Error('Primer executa crearEnquesta.');
  const ss = SpreadsheetApp.openById(ssId);
  const fullResp = ss.getSheets().find(s => s.getFormUrl());
  const dades = fullResp.getDataRange().getValues();
  const cap = dades[0];
  const files = dades.slice(1).filter(f => f.some(v => v !== ''));
  if (files.length === 0) throw new Error('Encara no hi ha respostes.');

  const colCat = CATEGORIES.map(c => cap.indexOf(PREGUNTA_GRAELLA + ' [' + c + ']'));
  const colPerfil = cap.indexOf(PREGUNTA_PERFIL);

  // 1) Rànquing de problemes
  const ranquing = CATEGORIES.map((cat, i) => {
    const vals = files.map(f => f[colCat[i]]).filter(v => v in PUNTS);
    const n = vals.length;
    const mitjana = n ? vals.reduce((a, v) => a + PUNTS[v], 0) / n : 0;
    const freq = n ? vals.filter(v => PUNTS[v] >= 2).length / n : 0;
    return [cat, n, Math.round(mitjana * 100) / 100, freq];
  }).sort((a, b) => b[2] - a[2]);

  // 2) Matriu perfil × problema (% "Sovint" + "Sempre")
  const matriu = PERFILS.map(p => {
    const subgrup = files.filter(f => String(f[colPerfil]).split(', ').includes(p));
    const fila = [p, subgrup.length];
    CATEGORIES.forEach((c, i) => {
      const vals = subgrup.map(f => f[colCat[i]]).filter(v => v in PUNTS);
      fila.push(vals.length ? vals.filter(v => PUNTS[v] >= 2).length / vals.length : '');
    });
    return fila;
  });

  let full = ss.getSheetByName('Anàlisi');
  if (full) full.clear(); else full = ss.insertSheet('Anàlisi');

  full.getRange(1, 1).setValue('Respostes analitzades: ' + files.length).setFontWeight('bold');

  full.getRange(3, 1, 1, 4).setValues([['Problema', 'Respostes', 'Intensitat mitjana (0-3)', '% Sovint + Sempre']])
    .setFontWeight('bold').setBackground('#8a1538').setFontColor('white');
  full.getRange(4, 1, ranquing.length, 4).setValues(ranquing);
  full.getRange(4, 4, ranquing.length, 1).setNumberFormat('0%');

  const iniciM = 6 + ranquing.length;
  full.getRange(iniciM - 1, 1).setValue('% que ho pateix Sovint o Sempre, per perfil').setFontWeight('bold');
  full.getRange(iniciM, 1, 1, CATEGORIES.length + 2).setValues([['Perfil', 'N'].concat(CATEGORIES)])
    .setFontWeight('bold').setWrap(true).setBackground('#8a1538').setFontColor('white');
  full.getRange(iniciM + 1, 1, matriu.length, CATEGORIES.length + 2).setValues(matriu);
  const zonaCalor = full.getRange(iniciM + 1, 3, matriu.length, CATEGORIES.length);
  zonaCalor.setNumberFormat('0%');
  full.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().setRanges([zonaCalor])
      .setGradientMinpoint('#ffffff').setGradientMaxpoint('#e06666').build()
  ]);

  // Gràfic del rànquing
  full.getCharts().forEach(g => full.removeChart(g));
  full.insertChart(full.newChart().setChartType(Charts.ChartType.BAR)
    .addRange(full.getRange(3, 1, ranquing.length + 1, 1))
    .addRange(full.getRange(3, 4, ranquing.length + 1, 1))
    .setPosition(1, 7, 0, 0)
    .setOption('title', 'Problemes més freqüents (% Sovint + Sempre)')
    .setOption('legend', { position: 'none' })
    .setOption('width', 700).setOption('height', 420)
    .build());

  full.setColumnWidth(1, 380);
  Logger.log('Anàlisi feta: ' + ss.getUrl());
}
