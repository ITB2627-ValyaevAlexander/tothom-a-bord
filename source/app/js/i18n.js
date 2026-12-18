// Textos de la interfície. Format: clau|català|castellà
// Per afegir un idioma: afegeix una columna i el codi a LANGS.
// Les claus acabades en _fa són la versió de lectura fàcil.
import { EN } from './i18n-en.js';
export const LANGS = ['ca', 'es', 'en'];
export const LANG_NAMES = { ca: 'Català', es: 'Español', en: 'English' };
export const LOCALE = { ca: 'ca-ES', es: 'es-ES', en: 'en-GB' };
const RAW = `
app.name|Tothom a bord|Tothom a bord
app.tag|Acompanyament ferroviari accessible|Acompañamiento ferroviario accesible
foot|Prototip d’estudiants per al Repte 16 de RENFE (24h d’Innovació 2026). Dades simulades: no és un servei oficial.|Prototipo de estudiantes para el Reto 16 de RENFE (24h d’Innovació 2026). Datos simulados: no es un servicio oficial.
back|Enrere|Atrás
choose|Tria una estació|Elige una estación
optional|opcional|opcional
cancel|Cancel·la|Cancelar
close|Tanca|Cerrar
save|Desa|Guardar
saved|Canvis desats|Cambios guardados
remove|Elimina|Eliminar
removed|Eliminat|Eliminado
change|Canvia|Cambiar
retry|Torna-ho a provar|Reintentar
loading|Carregant…|Cargando…
sending|Enviant…|Enviando…
today|Avui|Hoy
tomorrow|Demà|Mañana
min|{m} min|{m} min
sim|Simulat|Simulado
hdr.read|Llegeix la pàgina en veu alta|Leer la página en voz alta
hdr.a11y|Accessibilitat|Accesibilidad
hdr.theme|Canvia entre mode clar i fosc|Cambiar entre modo claro y oscuro
hdr.lang|Idioma|Idioma
hdr.unread|{n} sense llegir|{n} sin leer
nav.home|Inici|Inicio
nav.trips|Viatges|Viajes
nav.assist|Assistència|Asistencia
nav.services|Els meus serveis|Mis servicios
nav.profile|Perfil|Perfil
w.title|El tren s’adapta a tu|El tren se adapta a ti
w.lead|Planifica, rep avisos al teu gust i demana ajuda.|Planifica, recibe avisos a tu manera y pide ayuda.
w.lead_fa|Busca el teu tren. Rep avisos. Demana ajuda fàcilment.|Busca tu tren. Recibe avisos. Pide ayuda fácilmente.
w.start|Comença|Empezar
w.a11yHint|Adapta text, contrast i avisos amb el botó d’accessibilitat.|Adapta texto, contraste y avisos con el botón de accesibilidad.
h.nAlerts|{n} avisos|{n} avisos
acc.all|Accessible|Accesible
acc.check|Revisa l’accessibilitat|Revisa la accesibilidad
sv.next|Propers|Próximos
sv.past|Utilitzats|Utilizados
w.guest|Continua sense registrar-te|Continuar sin registrarte
w.login|Entra|Iniciar sesión
w.register|Crea un compte|Crear una cuenta
w.a11y|Configura l’accessibilitat|Configurar la accesibilidad
w.demo|Escenaris per a la demostració|Escenarios para la demostración
h.hi|Hola, {n}|Hola, {n}
h.hiGuest|Hola|Hola
h.adapted|Experiència adaptada|Experiencia adaptada
h.where|On vols anar?|¿Adónde quieres ir?
h.next|El teu proper viatge|Tu próximo viaje
h.help|Demana assistència|Pide asistencia
h.helpSub|Pujar, baixar, orientar-te|Subir, bajar, orientarte
h.a11y|Accessibilitat|Accesibilidad
h.a11ySub|Text, contrast, avisos i idioma|Texto, contraste, avisos e idioma
h.status|Estat del servei|Estado del servicio
h.works|Obres entre Montcada i Granollers|Obras entre Montcada y Granollers
h.alerts|Avisos a les estacions|Avisos en las estaciones
h.none|Encara no hi ha viatges fets.|Todavía no hay viajes realizados.
al.noLift|cap ascensor en servei|ningún ascensor en servicio
al.someLift|{w} de {t} ascensors en servei|{w} de {t} ascensores en servicio
s.from|Origen|Origen
s.to|Destinació|Destino
s.swap|Intercanvia origen i destinació|Intercambiar origen y destino
s.date|Data|Fecha
s.time|Hora aproximada|Hora aproximada
s.prefs|Preferències d’accessibilitat|Preferencias de accesibilidad
s.go|Cerca trens|Buscar trenes
f.stepfree|Estacions sense graons|Estaciones sin escalones
f.lowfloor|Tren de pis baix|Tren de piso bajo
f.assist|Amb punt d’assistència|Con punto de asistencia
f.direct|Sense transbords|Sin transbordos
fav.title|Trajectes preferits|Trayectos favoritos
fav.added|Afegit als preferits|Añadido a favoritos
fav.removed|Tret dels preferits|Quitado de favoritos
fav.none|Encara no tens preferits|Aún no tienes favoritos
fav.noneSub|Marca un trajecte amb l’estrella per trobar-lo ràpid.|Marca un trayecto con la estrella para encontrarlo rápido.
t.upcoming|Propers viatges|Próximos viajes
t.saved|Viatges desats|Viajes guardados
t.none|No tens cap viatge previst|No tienes ningún viaje previsto
t.noneSub|Cerca un tren i desa’l o compra el bitllet.|Busca un tren y guárdalo o compra el billete.
r.title|Trens disponibles|Trenes disponibles
r.from|a partir de les {h}|a partir de las {h}
r.filters|Filtres|Filtros
r.sort|Ordena per|Ordenar por
r.sortDep|Hora de sortida|Hora de salida
r.sortDur|Durada|Duración
r.count|{n} trens trobats|{n} trenes encontrados
r.legend|Què volen dir les icones?|¿Qué significan los iconos?
r.legendNo|Amb «!»: no disponible, demana assistència|Con «!»: no disponible, pide asistencia
skip|Salta al contingut|Saltar al contenido
r.more|Mostra {n} opcions més|Mostrar {n} opciones más
r.howGo|Com hi vols anar?|¿Cómo quieres ir?
r.allOpts|Totes|Todas
r.nOpts|{n} maneres|{n} maneras
r.b.fast|Arriba abans|Llega antes
r.b.acc|Més accessible|Más accesible
r.leavesIn|Surt d’{s} d’aquí a {m} min|Sale de {s} dentro de {m} min
tr.btn|Segueix el tren|Seguir el tren
tr.title|On és el meu tren?|¿Dónde está mi tren?
tr.none|Tria un trajecte per seguir el tren.|Elige un trayecto para seguir el tren.
tr.sim|Simulació del dia del viatge ({d}). Les dades no són en temps real.|Simulación del día del viaje ({d}). Los datos no son en tiempo real.
tr.towards|Direcció {s}|Dirección {s}
tr.notYet|El tren encara no ha sortit. Surt de {s} a les {h}.|El tren aún no ha salido. Sale de {s} a las {h}.
tr.ended|El tren ha arribat a {s}.|El tren ha llegado a {s}.
tr.at|El tren és a {s}.|El tren está en {s}.
tr.between|El tren va de {a} a {b}.|El tren va de {a} a {b}.
tr.arrivesMine|Arriba a la teva estació ({s}) d’aquí a|Llega a tu estación ({s}) dentro de
tr.arrivesDest|Arribes a {s} d’aquí a|Llegas a {s} dentro de
tr.now|Ara mateix|Ahora mismo
tr.arrived|Has arribat|Has llegado
tr.updated|Actualitzat a les {h}|Actualizado a las {h}
tr.yourStop|La teva estació|Tu estación
tr.waiting|Esperant per sortir|Esperando para salir
tr.atShort|El tren és aquí|El tren está aquí
tr.leftShort|Acaba de sortir d’aquí|Acaba de salir de aquí
tr.plus|Avança 2 min (simulació)|Avanzar 2 min (simulación)
ai.assistNow|Demana ajuda a {s} amb un toc|Pide ayuda en {s} con un toque
ai.found|Aquestes són les opcions per anar a {d}.|Estas son las opciones para ir a {d}.
ai.title|Digues on vols anar|Dime adónde quieres ir
ai.sub|Escriu-ho o digues-ho com ho diries a una persona. Ho preparem tot.|Escríbelo o dilo como se lo dirías a una persona. Lo preparamos todo.
ai.ph|Ex.: Vull anar a Manresa demà al matí, vaig amb cadira de rodes|Ej.: Quiero ir a Manresa mañana por la mañana, voy en silla de ruedas
ai.speak|Parla|Hablar
ai.stop|Atura|Parar
ai.prepare|Prepara el meu viatge|Prepara mi viaje
ai.thinking|Pensant…|Pensando…
ai.err|Explica una mica on vols anar.|Explica un poco adónde quieres ir.
ai.orPick|O tria les estacions|O elige las estaciones
ai.understood|Això és el que he entès|Esto es lo que he entendido
ai.noDest|No he trobat l’estació de destinació. Prova-ho amb el nom de l’estació.|No he encontrado la estación de destino. Prueba con el nombre de la estación.
ai.willAssist|Demanaré assistència a {s} 15 minuts abans|Pediré asistencia en {s} 15 minutos antes
ai.go|Sí, fes-ho|Sí, hazlo
ai.edit|Ho vull canviar|Quiero cambiarlo
ai.byAi|Interpretat amb IA (Claude). Revisa-ho abans de confirmar.|Interpretado con IA (Claude). Revísalo antes de confirmar.
ai.byLocal|Interpretat amb l’assistent bàsic sense connexió.|Interpretado con el asistente básico sin conexión.
ai.autoReq|Assistència demanada automàticament a {s} a les {h}.|Asistencia pedida automáticamente en {s} a las {h}.
ai.autoNote|Creada automàticament per l’assistent.|Creada automáticamente por el asistente.
ai.autoJourney|Assistència preparada a {n} estacions del recorregut.|Asistencia preparada en {n} estaciones del recorrido.
ai.easy|Explica-m’ho fàcil|Explícamelo fácil
a.autoAssist|Assistència automàtica|Asistencia automática
a.autoAssistSub|En començar un viatge, demana ajuda als transbords i a l’arribada.|Al empezar un viaje, pide ayuda en los transbordos y a la llegada.
chat.ai|Assistent amb IA. És una demostració: no és personal real ni pot fer gestions.|Asistente con IA. Es una demostración: no es personal real ni puede hacer gestiones.
p.noData|Sense registre i sense dades personals. Les teves preferències només es guarden en aquest dispositiu.|Sin registro y sin datos personales. Tus preferencias solo se guardan en este dispositivo.
nav.journey|Mode viatge|Modo viaje
h.favs|Els teus trajectes|Tus trayectos
w.tag|Accessible per a tothom|Accesible para todos
h.tileA|Adapta l’app a tu|Adapta la app a ti
h.tileAs|Text, contrast, veu i avisos|Texto, contraste, voz y avisos
h.tileJ|Mode viatge|Modo viaje
h.tileJs|T’acompanyem parada a parada|Te acompañamos parada a parada
d.map|Mapa del trajecte|Mapa del trayecto
map.label|Mapa esquemàtic: de {o} a {d}{v}|Mapa esquemático: de {o} a {d}{v}
map.via|, amb transbord a {s}|, con transbordo en {s}
map.now|Ets a {s}. Destinació: {d}|Estás en {s}. Destino: {d}
as.photoT|Personal a l’estació quan el necessitis|Personal en la estación cuando lo necesites
as.photoS|Per pujar, baixar o orientar-te. Sense trucades.|Para subir, bajar u orientarte. Sin llamadas.
p.credits|Crèdits de les fotografies|Créditos de las fotografías
p.creditsNote|Fotografies de Wikimedia Commons, reduïdes per a la demo.|Fotografías de Wikimedia Commons, reducidas para la demo.
r.direct|Directe|Directo
r.transfers|{n} transbord|{n} transbordo
r.transfers_pl|{n} transbords|{n} transbordos
r.none|Cap tren compleix aquests filtres|Ningún tren cumple estos filtros
r.noneSub|Prova de treure algun filtre o canvia l’hora.|Prueba a quitar algún filtro o cambia la hora.
r.clear|Treu els filtres|Quitar filtros
r.note|Horaris, preus i estat són simulats per a la demostració.|Horarios, precios y estado son simulados para la demostración.
st.ok|Puntual|Puntual
st.delay|Retard de {m} min|Retraso de {m} min
st.cancel|Cancel·lat|Cancelado
acc.stepfree|Accés sense graons|Acceso sin escalones
acc.nostep|Algun graó o ascensor avariat|Algún escalón o ascensor averiado
acc.lowfloor|Tren de pis baix|Tren de piso bajo
acc.step|Tren amb graó|Tren con escalón
acc.assist|Assistència a les estacions|Asistencia en las estaciones
acc.noassist|Sense personal fix en alguna estació|Sin personal fijo en alguna estación
acc.lifts|Ascensors: {w} de {t} en servei|Ascensores: {w} de {t} en servicio
acc.nolift|Sense ascensor|Sin ascensor
acc.point|Punt d’assistència amb personal|Punto de asistencia con personal
acc.nopoint|Sense personal d’assistència fix|Sin personal de asistencia fijo
d.title|Detall del viatge|Detalle del viaje
d.none|No hi ha cap viatge seleccionat|No hay ningún viaje seleccionado
d.priceNote|preu orientatiu|precio orientativo
d.buy|Compra (simulat)|Comprar (simulado)
d.assist|Demana assistència|Pedir asistencia
d.save|Desa|Guardar
d.saved|Viatge desat|Viaje guardado
d.already|Ja el tenies desat|Ya lo tenías guardado
d.fav|Preferit|Favorito
d.unfav|Treu de preferits|Quitar de favoritos
d.issues|A tenir en compte|A tener en cuenta
d.cancelled|Aquest tren està cancel·lat. Tria’n un altre.|Este tren está cancelado. Elige otro.
d.route|Recorregut|Recorrido
d.transfer|Canvia a {l}, andana {p}. Surt a les {h} ({m} min per canviar).|Cambia a {l}, andén {p}. Sale a las {h} ({m} min para cambiar).
d.doors|Portes a la {side}|Puertas a la {side}
d.acc|Accessibilitat de les estacions|Accesibilidad de las estaciones
d.services|Serveis del tren|Servicios del tren
d.orient|Com arribar i orientar-te|Cómo llegar y orientarte
door.r|dreta|derecha
door.l|esquerra|izquierda
sv.wheel|Espai per a cadira de rodes|Espacio para silla de ruedas
sv.pram|Espai per a cotxets i equipatge|Espacio para carritos y equipaje
sv.bike|Espai per a bicicletes|Espacio para bicicletas
sv.screens|Pantalles amb la propera parada|Pantallas con la próxima parada
sv.audio|Avisos per megafonia|Avisos por megafonía
sv.ac|Climatització|Climatización
o.1|Entra a {s} i segueix la línia morada fins a l’andana {p}.|Entra en {s} y sigue la línea morada hasta el andén {p}.
o.2lift|L’ascensor és al costat de les escales principals.|El ascensor está junto a las escaleras principales.
o.2nolift|Aquesta estació té ascensors avariats: demana assistència si la necessites.|Esta estación tiene ascensores averiados: pide asistencia si la necesitas.
o.3|Espera a la marca blava del terra si portes cadira, cotxet o equipatge.|Espera en la marca azul del suelo si llevas silla, carrito o equipaje.
o.4|A {s}, baixa i ves a l’andana {p}. L’app t’avisarà abans.|En {s}, baja y ve al andén {p}. La app te avisará antes.
o.5|A {s}, les portes s’obren a la {side}.|En {s}, las puertas se abren a la {side}.
b.title|Compra del bitllet|Compra del billete
b.needAuth|Per guardar el bitllet al teu compte, entra o crea un compte de prova.|Para guardar el billete en tu cuenta, entra o crea una cuenta de prueba.
b.fare|Tipus de bitllet|Tipo de billete
b.single|Senzill|Sencillo
b.return|Anada i tornada|Ida y vuelta
b.pax|Persones|Personas
b.less|Una persona menys|Una persona menos
b.more|Una persona més|Una persona más
b.sim|Pagament simulat: no es demana ni es guarda cap targeta.|Pago simulado: no se pide ni se guarda ninguna tarjeta.
b.confirm|Confirma la compra · {t}|Confirmar la compra · {t}
b.processing|Processant…|Procesando…
b.done|Bitllet comprat|Billete comprado
b.doneSub|El tens a «Els meus serveis». Ensenya aquest codi al tren.|Lo tienes en «Mis servicios». Enseña este código en el tren.
tk.title|El teu bitllet|Tu billete
tk.code|Codi del bitllet|Código del billete
tk.platform|Andana {p}|Andén {p}
tk.pax|{n} persona/es|{n} persona/s
tk.valid|Vàlid|Válido
tk.used|Utilitzat|Utilizado
tk.bought|Comprat|Comprado
tk.show|Mostra el bitllet|Mostrar billete
tk.detail|Veure el recorregut|Ver el recorrido
tk.sim|Codi simulat per a la demostració.|Código simulado para la demostración.
j.title|Mode viatge|Modo viaje
j.start|Inicia el mode viatge|Iniciar modo viaje
j.try|Prova el mode viatge|Probar el modo viaje
j.resume|Continua el viatge|Continuar el viaje
j.ongoing|Tens un viatge en curs|Tienes un viaje en curso
j.none|No hi ha cap viatge en curs|No hay ningún viaje en curso
j.noneSub|Tria un bitllet o prova un viatge d’exemple.|Elige un billete o prueba un viaje de ejemplo.
j.example|Prova un viatge d’exemple|Probar un viaje de ejemplo
j.now|Ara ets a|Ahora estás en
j.departFrom|Surts de|Sales de
j.arrivedAt|Has arribat a|Has llegado a
j.next|Propera parada|Próxima parada
j.minToDest|min fins a la destinació|min hasta el destino
j.whatNow|Què has de fer|Qué tienes que hacer
j.stay|Queda’t al tren. Falten {n} parades.|Quédate en el tren. Faltan {n} paradas.
j.stay_fa|Queda’t assegut. Encara no baixes.|Quédate sentado. Todavía no bajas.
j.alightNext|Baixes a la propera: {s}. Prepara’t. Portes a la {side}.|Bajas en la próxima: {s}. Prepárate. Puertas a la {side}.
j.alightNext_fa|Prepara’t. Baixes a la propera: {s}.|Prepárate. Bajas en la próxima: {s}.
j.transferNext|A la propera ({s}) has de canviar de tren.|En la próxima ({s}) tienes que cambiar de tren.
j.transferNow|Baixa a {s} i canvia a {l}, andana {p}. Tens {m} min.|Baja en {s} y cambia a {l}, andén {p}. Tienes {m} min.
j.transferNow_fa|Baixa aquí. Ves a l’andana {p}. Agafa el tren {l}.|Baja aquí. Ve al andén {p}. Coge el tren {l}.
j.insArrived|Has arribat. Portes a la {side}. {exit}|Has llegado. Puertas a la {side}. {exit}
j.exitLift|L’ascensor és al final de l’andana.|El ascensor está al final del andén.
j.exitNoLift|Hi ha ascensors avariats: el personal t’espera si has demanat ajuda.|Hay ascensores averiados: el personal te espera si has pedido ayuda.
j.arrived|Has arribat a {s}|Has llegado a {s}
j.at|Ara ets a {s}|Ahora estás en {s}
j.delay|El tren porta {m} min de retard|El tren lleva {m} min de retraso
j.platform|Canvi d’andana a {s}: ara és l’andana {p}|Cambio de andén en {s}: ahora es el andén {p}
j.help|Necessito ajuda ara|Necesito ayuda ahora
j.helpSent|Avís enviat. El personal sap on ets.|Aviso enviado. El personal sabe dónde estás.
j.all|Totes les parades|Todas las paradas
j.youHere|Ets aquí|Estás aquí
sim.title|Simulador de la demostració|Simulador de la demostración
sim.sub|Només per a la demo: fa avançar el tren i genera avisos.|Solo para la demo: hace avanzar el tren y genera avisos.
sim.adv|Avança una estació|Avanzar una estación
sim.delay|Simula un retard|Simular un retraso
sim.plat|Simula canvi d’andana|Simular cambio de andén
sim.end|Acaba el viatge|Terminar el viaje
as.emergency|Això és assistència ordinària. En una emergència truca al 112.|Esto es asistencia ordinaria. En una emergencia llama al 112.
as.new|Demana assistència|Pedir asistencia
as.what|Amb què et podem ajudar?|¿En qué te podemos ayudar?
as.contact|Parla amb nosaltres|Habla con nosotros
as.chat|Xat d’assistència|Chat de asistencia
as.call|Trucada|Llamada
as.mine|Les meves sol·licituds|Mis solicitudes
as.none|No tens sol·licituds|No tienes solicitudes
as.noneSub|Quan demanis ajuda, veuràs aquí com va.|Cuando pidas ayuda, verás aquí cómo va.
rt.board|Pujar o baixar del tren|Subir o bajar del tren
rt.mobility|Assistència de mobilitat|Asistencia de movilidad
rt.orient|Orientació a l’estació|Orientación en la estación
rt.transfer|Ajuda per fer un transbord|Ayuda para hacer un transbordo
rt.info|Informació d’accessibilitat|Información de accesibilidad
rt.onboard|Ajuda durant el viatge|Ayuda durante el viaje
rt.customer|Atenció al client|Atención al cliente
rt.incident|Comunicar una incidència|Comunicar una incidencia
rq.type|Què necessites?|¿Qué necesitas?
rq.station|Estació|Estación
rq.needs|Com et podem ajudar millor|Cómo podemos ayudarte mejor
rq.notes|Comentaris|Comentarios
rq.contact|Com vols que et contactem?|¿Cómo quieres que te contactemos?
rq.note|En aquest concepte, l’ajuda es pot demanar al moment, sense dies d’antelació.|En este concepto, la ayuda se puede pedir en el momento, sin días de antelación.
rq.send|Envia la sol·licitud|Enviar la solicitud
rq.sent|Sol·licitud enviada|Solicitud enviada
ct.chat|Xat|Chat
ct.call|Trucada|Llamada
ct.sms|Missatge de text|Mensaje de texto
nd.wheel|Faig servir cadira de rodes|Uso silla de ruedas
nd.ramp|Necessito rampa per pujar|Necesito rampa para subir
nd.dog|Viatjo amb gos d’assistència|Viajo con perro de asistencia
nd.escort|Vull acompanyament dins l’estació|Quiero acompañamiento dentro de la estación
nd.written|Prefereixo comunicació escrita|Prefiero comunicación escrita
nd.time|Necessito més temps per pujar i baixar|Necesito más tiempo para subir y bajar
req.s0|Rebuda|Recibida
req.s1|Confirmada|Confirmada
req.s2|Personal assignat|Personal asignado
req.s3|Completada|Completada
req.cancelled|Sol·licitud cancel·lada|Solicitud cancelada
req.see|Veure l’estat|Ver el estado
req.staff|Et trobaran al punt d’assistència de {s}.|Te encontrarán en el punto de asistencia de {s}.
req.simNote|Estat simulat: avança sol per a la demostració.|Estado simulado: avanza solo para la demostración.
req.cancel|Cancel·la la sol·licitud|Cancelar la solicitud
req.markDone|Marca com a feta|Marcar como hecha
req.fromJourney|Enviada des del mode viatge|Enviada desde el modo viaje
chat.sim|Simulació: respostes automàtiques de demostració, no és personal real.|Simulación: respuestas automáticas de demostración, no es personal real.
chat.hello|Hola! Soc l’assistent de Tothom a bord. En què et puc ajudar?|¡Hola! Soy el asistente de Tothom a bord. ¿En qué te puedo ayudar?
chat.q1|Necessito una rampa|Necesito una rampa
chat.q2|L’ascensor no funciona|El ascensor no funciona
chat.q3|M’he perdut a l’estació|Me he perdido en la estación
chat.label|Escriu el teu missatge|Escribe tu mensaje
chat.ph|Escriu aquí…|Escribe aquí…
chat.send|Envia|Enviar
chat.typing|Escrivint…|Escribiendo…
chat.clear|Esborra la conversa|Borrar la conversación
bot.hi|Hola! Explica’m què necessites i t’ajudo.|¡Hola! Cuéntame qué necesitas y te ayudo.
bot.ramp|Entesos. Pots demanar la rampa ara a «Demana assistència» i el personal t’esperarà a la porta del vagó. També pots activar «Assistència automàtica» a Accessibilitat.|Entendido. Puedes pedir la rampa ahora en «Pedir asistencia» y el personal te esperará en la puerta del vagón. También puedes activar «Asistencia automática» en Accesibilidad.
bot.lift|Ho sento. A «Viatges» veuràs quines estacions tenen ascensors avariats i quina és la sortida alternativa. Si vols, aviso el personal perquè t’acompanyi.|Lo siento. En «Viajes» verás qué estaciones tienen ascensores averiados y cuál es la salida alternativa. Si quieres, aviso al personal para que te acompañe.
bot.lost|Tranquil. Digues-me a quina estació ets. El personal del punt d’assistència pot venir a buscar-te; demana «Orientació a l’estació».|Tranquilo. Dime en qué estación estás. El personal del punto de asistencia puede venir a buscarte; pide «Orientación en la estación».
bot.ticket|A «Viatges» veuràs el preu orientatiu de cada trajecte. Aquesta app no ven bitllets.|En «Viajes» verás el precio orientativo de cada trayecto. Esta app no vende billetes.
bot.default|Gràcies. Ho passo a una persona de l’equip. Mentrestant, pots crear una sol·licitud a «Demana assistència».|Gracias. Lo paso a una persona del equipo. Mientras tanto, puedes crear una solicitud en «Pedir asistencia».
call.sim|Trucada simulada. No es fa cap trucada real.|Llamada simulada. No se hace ninguna llamada real.
call.start|Inicia la trucada|Iniciar la llamada
call.sub|Durant la trucada veuràs la transcripció en text, útil si no hi sents bé.|Durante la llamada verás la transcripción en texto, útil si no oyes bien.
call.with|Centre d’assistència (simulat)|Centro de asistencia (simulado)
call.tr|Transcripció en directe|Transcripción en directo
call.l1|Hola, centre d’assistència. Com et podem ajudar?|Hola, centro de asistencia. ¿Cómo te podemos ayudar?
call.l2|Veig el teu viatge i les teves preferències. Avisem el personal de l’estació.|Veo tu viaje y tus preferencias. Avisamos al personal de la estación.
call.l3|T’esperaran a la porta del vagó amb la rampa. Alguna cosa més?|Te esperarán en la puerta del vagón con la rampa. ¿Algo más?
call.end|Penja|Colgar
call.ended|Trucada finalitzada|Llamada finalizada
sv.guest|Entra per veure els bitllets i les compres.|Entra para ver los billetes y las compras.
sv.tickets|Bitllets|Billetes
sv.noTk|No tens bitllets|No tienes billetes
sv.noTkSub|Quan compris un bitllet, apareixerà aquí.|Cuando compres un billete, aparecerá aquí.
sv.purchases|Compres|Compras
sv.noBuy|Encara no has fet cap compra|Todavía no has hecho ninguna compra
sv.trip|Trajecte|Trayecto
sv.total|Total|Total
sv.reqs|Sol·licituds en curs: {n}.|Solicitudes en curso: {n}.
p.edit|Dades personals|Datos personales
p.guest|Estàs fent servir l’app com a convidat. Tot funciona; amb un compte guardes bitllets i historial.|Estás usando la app como invitado. Todo funciona; con una cuenta guardas billetes e historial.
p.notifs|Notificacions|Notificaciones
p.history|Historial de viatges|Historial de viajes
p.a11y|Preferències d’accessibilitat|Preferencias de accesibilidad
p.demo|Escenaris de demostració|Escenarios de demostración
p.logout|Tanca la sessió|Cerrar sesión
p.loggedOut|Sessió tancada|Sesión cerrada
p.privacy|Les dades d’aquesta demo només es guarden en aquest navegador.|Los datos de esta demo solo se guardan en este navegador.
p.reset|Restableix les dades de la demo|Restablecer los datos de la demo
p.resetDone|Dades de la demo restablertes|Datos de la demo restablecidos
f.name|Nom|Nombre
f.email|Correu electrònic|Correo electrónico
f.emailHint|Fes servir un correu inventat, per exemple nom@prova.cat.|Usa un correo inventado, por ejemplo nombre@prueba.cat.
f.phone|Telèfon|Teléfono
f.pw|Contrasenya|Contraseña
f.pwHint|Mínim 8 caràcters i un número. No facis servir la teva contrasenya habitual.|Mínimo 8 caracteres y un número. No uses tu contraseña habitual.
auth.demo|Demo: inici de sessió simulat. Les dades es guarden només en aquest navegador.|Demo: inicio de sesión simulado. Los datos se guardan solo en este navegador.
auth.useDemo|Usa el compte de prova|Usar la cuenta de prueba
auth.forgot|He oblidat la contrasenya|He olvidado la contraseña
auth.have|Ja tinc compte|Ya tengo cuenta
auth.create|Crea el compte|Crear la cuenta
auth.created|Compte creat. Benvingut/da!|Cuenta creada. ¡Bienvenido/a!
auth.welcome|Hola de nou, {n}|Hola de nuevo, {n}
auth.consent|Entenc que és una demostració i que les dades es guarden només en aquest navegador.|Entiendo que es una demostración y que los datos se guardan solo en este navegador.
rec.lead|Escriu el correu del compte i et donarem un codi.|Escribe el correo de la cuenta y te daremos un código.
rec.send|Envia el codi|Enviar el código
rec.sim|Simulació: el codi que rebries per correu és {c}.|Simulación: el código que recibirías por correo es {c}.
rec.noAccount|cap (no hi ha cap compte amb aquest correu en aquesta demo)|ninguno (no hay ninguna cuenta con ese correo en esta demo)
rec.code|Codi de 6 xifres|Código de 6 cifras
rec.newpw|Contrasenya nova|Contraseña nueva
rec.save|Desa i entra|Guardar y entrar
rec.done|Contrasenya canviada|Contraseña cambiada
n.readAll|Marca-ho tot com a llegit|Marcar todo como leído
n.none|No tens notificacions|No tienes notificaciones
n.new|Nova|Nueva
notif.welcome|Benvingut/da a Tothom a bord.|Bienvenido/a a Tothom a bord.
notif.lift|{s}: ascensors fora de servei. Et proposem una estació alternativa.|{s}: ascensores fuera de servicio. Te proponemos una estación alternativa.
notif.bought|Bitllet comprat: {o} → {d}.|Billete comprado: {o} → {d}.
notif.req|Sol·licitud rebuda: {type} a {s}.|Solicitud recibida: {type} en {s}.
notif.step1|Sol·licitud confirmada: {type}.|Solicitud confirmada: {type}.
notif.step2|Personal assignat per a: {type}.|Personal asignado para: {type}.
a.title|Accessibilitat|Accesibilidad
a.lead|Combina-ho com vulguis. Es guarda en aquest dispositiu.|Combínalo como quieras. Se guarda en este dispositivo.
a.read|Lectura i pantalla|Lectura y pantalla
a.text|Mida del text|Tamaño del texto
a.textN|Text {n}%|Texto {n}%
a.smaller|Text més petit|Texto más pequeño
a.bigger|Text més gran|Texto más grande
a.contrast|Alt contrast|Alto contraste
a.contrastSub|Colors més marcats i vores clares|Colores más marcados y bordes claros
a.theme|Mode de color|Modo de color
a.th.auto|Automàtic|Automático
a.th.light|Clar|Claro
a.th.dark|Fosc|Oscuro
a.easy|Lectura fàcil|Lectura fácil
a.easySub|Frases més curtes i més espai entre línies|Frases más cortas y más espacio entre líneas
a.simple|Interfície simplificada|Interfaz simplificada
a.simpleSub|Només el més important a cada pantalla|Solo lo más importante en cada pantalla
a.big|Botons grans|Botones grandes
a.bigSub|Zones de toc més grans|Zonas táctiles más grandes
a.picto|Pictogrames amb text|Pictogramas con texto
a.pictoSub|Icones al costat de cada text|Iconos junto a cada texto
a.motion|Redueix les animacions|Reducir las animaciones
a.motionSub|Sense moviments ni parpelleigs|Sin movimientos ni parpadeos
a.alerts|Com vols rebre els avisos|Cómo quieres recibir los avisos
a.visual|Avisos visuals|Avisos visuales
a.visualSub|La pantalla es marca quan hi ha un avís|La pantalla se marca cuando hay un aviso
a.sound|Avisos sonors|Avisos sonoros
a.soundSub|Un so curt abans de cada avís important|Un sonido corto antes de cada aviso importante
a.vib|Vibració|Vibración
a.vibSub|El mòbil vibra als avisos importants|El móvil vibra en los avisos importantes
a.vibNo|Aquest dispositiu no permet vibrar|Este dispositivo no permite vibrar
a.tts|Lectura en veu alta|Lectura en voz alta
a.ttsSub|Llegeix els avisos i el títol de cada pantalla|Lee los avisos y el título de cada pantalla
a.ttsNo|Aquest navegador no pot llegir en veu alta|Este navegador no puede leer en voz alta
a.test|Prova un avís|Probar un aviso
a.testMsg|Això és un avís de prova|Esto es un aviso de prueba
a.voice|Control per veu|Control por voz
a.voiceSub|Digues «viatges», «assistència» o «perfil» per anar-hi.|Di «viajes», «asistencia» o «perfil» para ir.
a.voiceNo|En aquest navegador o entorn no es pot fer servir el micròfon. En una app instal·lada sí que funcionaria.|En este navegador o entorno no se puede usar el micrófono. En una app instalada sí funcionaría.
a.voiceTry|Parla ara|Habla ahora
a.listening|Escoltant…|Escuchando…
a.voiceUnknown|No he entès «{s}»|No he entendido «{s}»
a.voiceErr|No s’ha pogut fer servir el micròfon|No se ha podido usar el micrófono
a.lang|Idioma|Idioma
a.langMore|Preparat per afegir més idiomes (anglès, francès…).|Preparado para añadir más idiomas (inglés, francés…).
a.needs|Preferències d’assistència|Preferencias de asistencia
a.needsSub|Opcional. Sense diagnòstics: marca només el que t’ajuda.|Opcional. Sin diagnósticos: marca solo lo que te ayuda.
a.kb|Teclat|Teclado
a.kbSub|Tab per moure’t, Intro per triar. Alt+A obre aquesta pantalla i Alt+H, l’assistència.|Tab para moverte, Intro para elegir. Alt+A abre esta pantalla y Alt+H, la asistencia.
a.reset|Torna a les opcions inicials|Volver a las opciones iniciales
a.resetDone|Opcions inicials restablertes|Opciones iniciales restablecidas
a.on|Activat|Activado
a.off|Desactivat|Desactivado
demo.title|Escenaris de demostració|Escenarios de demostración
demo.lead|Cada escenari aplica unes preferències i t’obre la pantalla adequada.|Cada escenario aplica unas preferencias y te abre la pantalla adecuada.
demo.go|Activa l’escenari|Activar el escenario
sc.on|Escenari activat: {n}|Escenario activado: {n}
sc.older|Persona gran que busca un trajecte|Persona mayor que busca un trayecto
sc.olderSub|Text al 150% i botons grans. Obre el cercador amb Sants → Granollers.|Texto al 150% y botones grandes. Abre el buscador con Sants → Granollers.
sc.visual|Persona amb baixa visió|Persona con baja visión
sc.visualSub|Text al 175%, alt contrast i lectura en veu alta.|Texto al 175%, alto contraste y lectura en voz alta.
sc.hearing|Persona sorda o amb pèrdua auditiva|Persona sorda o con pérdida auditiva
sc.hearingSub|Avisos visuals i vibració, sense so. Obre el mode viatge: fes avançar el tren.|Avisos visuales y vibración, sin sonido. Abre el modo viaje: haz avanzar el tren.
sc.mobility|Persona amb mobilitat reduïda|Persona con movilidad reducida
sc.mobilitySub|Necessitats de cadira i rampa guardades. Obre la sol·licitud d’assistència.|Necesidades de silla y rampa guardadas. Abre la solicitud de asistencia.
sc.account|Usuari que consulta els seus viatges|Usuario que consulta sus viajes
sc.accountSub|Entra amb el compte de prova i obre bitllets, compres i sol·licituds.|Entra con la cuenta de prueba y abre billetes, compras y solicitudes.
sc.cognitive|Persona que necessita una interfície senzilla|Persona que necesita una interfaz sencilla
sc.cognitiveSub|Interfície simplificada, lectura fàcil, pictogrames i sense animacions.|Interfaz simplificada, lectura fácil, pictogramas y sin animaciones.
err.from|Tria l’estació d’origen.|Elige la estación de origen.
err.to|Tria l’estació de destinació.|Elige la estación de destino.
err.same|L’origen i la destinació no poden ser iguals.|El origen y el destino no pueden ser iguales.
err.date|Tria avui o un dia futur.|Elige hoy o un día futuro.
err.email|Escriu un correu vàlid, per exemple nom@prova.cat.|Escribe un correo válido, por ejemplo nombre@prueba.cat.
err.pw|Escriu la contrasenya.|Escribe la contraseña.
err.pwRule|Ha de tenir 8 caràcters o més i almenys un número.|Debe tener 8 caracteres o más y al menos un número.
err.name|Escriu el teu nom.|Escribe tu nombre.
err.consent|Has d’acceptar per continuar.|Debes aceptar para continuar.
err.exists|Ja hi ha un compte amb aquest correu.|Ya hay una cuenta con este correo.
err.login|El correu o la contrasenya no són correctes.|El correo o la contraseña no son correctos.
err.code|El codi no és correcte o ha caducat.|El código no es correcto o ha caducado.
err.auth|Has d’entrar per comprar.|Tienes que entrar para comprar.
err.net|Sense connexió. Torna-ho a provar quan en tinguis.|Sin conexión. Vuelve a intentarlo cuando tengas.
err.phone|Escriu un telèfon vàlid o deixa’l buit.|Escribe un teléfono válido o déjalo vacío.
err.type|Tria què necessites.|Elige qué necesitas.
err.station|Tria l’estació.|Elige la estación.
net.on|Torna a haver-hi connexió|Vuelve a haber conexión
net.off|Sense connexió: pots seguir consultant el que tens desat|Sin conexión: puedes seguir consultando lo que tienes guardado
`;
const D = Object.fromEntries(LANGS.map(l => [l, {}]));
for (const line of RAW.trim().split('\n')) {
  const [k, ca, es] = line.split('|');
  D.ca[k] = ca; D.es[k] = es ?? ca;
}
for (const line of EN.trim().split('\n')) { const i = line.indexOf('|'); D.en[line.slice(0, i)] = line.slice(i + 1); }
let lang = 'ca', easy = false;
export function setLang(l, e) { lang = D[l] ? l : 'ca'; easy = !!e; }
export const getLang = () => lang;
export function t(k, v = {}) {
  if (v.n != null && v.n != 1 && (D[lang][k + '_pl'] || D.ca[k + '_pl'])) k += '_pl';
  const s = (easy && D[lang][k + '_fa']) || D[lang][k] || D.ca[k] || k;
  return s.replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
}
export const has = k => k in D.ca;
