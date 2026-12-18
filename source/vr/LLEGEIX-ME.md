# Tothom a bord · Experiencia VR (WebXR + Three.js)

Prototipo conceptual del Repte 16 RENFE. Todos los datos y comportamientos son simulados.
Las puertas de andén (PSD) son un sistema que ya existe en muchos metros: aquí solo se propone integrarlas en Rodalies. No es una instalación homologada.

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| `dist/` | La experiencia ya compilada. Es lo que se sirve al navegador o a las gafas. |
| `src/main.js` | Lógica: carga del modelo, movimiento, colisiones, VR, interacciones. |
| `src/content.js` | Textos en catalán (puntos informativos, pantallas) y puntos de interés. |
| `public/models/tothom_a_bord.glb` | Modelo optimizado exportado desde `Tothom_a_bord_VR.blend`. |
| `servidor_https.py`, `servir_vr.command` | Servidor HTTPS local para usarlo desde las gafas VR. |

## 1. Usarlo en el ordenador (sin gafas)

- **Opción rápida:** abre el enlace de la versión publicada (el artifact de Claude). Funciona en Chrome, Edge, Safari o Firefox.
- **Opción local:** doble clic en `servir_vr.command` y abre `https://localhost:8443`. El navegador avisará del certificado: pulsa «Avanzado» y luego «Continuar».

Controles: W A S D o flechas para caminar, ← → o Q E para girar, arrastrar con el ratón para mirar, clic para interactuar.
Teclas: I puntos informativos · O ocupación · P puertas · C de pie / sentado · R volver al inicio · F pantalla completa · H ayuda.

## 2. Usarlo con gafas VR (Meta Quest u otras compatibles con WebXR)

WebXR solo funciona en páginas **https**. La versión publicada en Claude se abre dentro de un marco que normalmente no permite VR, así que para las gafas usa el servidor local:

1. El Mac y las gafas deben estar en **la misma red Wi-Fi**.
2. En el Mac, haz doble clic en `servir_vr.command` (la primera vez: clic derecho > Abrir, porque macOS bloquea los scripts descargados). En la terminal aparece una dirección del tipo `https://192.168.1.23:8443`.
3. En las gafas, abre el navegador (Meta Quest Browser), escribe esa dirección y acepta el aviso del certificado (Avanzado > Continuar).
4. Pulsa **«Entrar en realitat virtual»**.

Controles en VR: palanca izquierda caminar · palanca derecha giro de 30° · gatillo mantenido y soltar = teletransporte · gatillo sobre un objeto = interactuar · A puntos informativos · B volver al inicio · X siguiente punto de interés · Y modo sentado (eleva la vista).

Si en la red del instituto las gafas no llegan al Mac (redes con aislamiento de clientes), comparte Internet desde el móvil y conecta los dos dispositivos a esa red.

**No se ha probado con unas gafas reales** desde aquí: solo se ha comprobado en un navegador de escritorio (carga, movimiento, colisiones, puertas, asientos, paneles). Probadlo antes de la presentación.

## 3. Modificarlo

Requiere Node.js 20 o superior.

```bash
npm install
npm run dev      # servidor de desarrollo HTTPS en https://<ip>:5173 (también para las gafas)
npm run build    # genera dist/
```

Para regenerar el modelo después de cambiar la escena en Blender:

```bash
blender -b -P ../generar_estacio_vr.py -- --glb      # crea Tothom_a_bord_VR.blend y vr/public/models/tothom_a_bord.glb
```

o, desde la consola Python de Blender, ejecutando `generar_estacio_vr.py` (ver su cabecera).

## Optimización aplicada

- GLB independiente: el `.blend` original no se toca.
- Sin biseles en la exportación, textos convertidos a malla, materiales procedurales convertidos a color plano compatible con glTF.
- Geometrías compartidas (instancias de asientos, barras, puertas…).
- En el navegador, todo lo estático se fusiona por material (unas 80 llamadas de dibujo) y la colisión usa una sola malla con BVH (three-mesh-bvh).
- Sin sombras dinámicas: luz ambiental, de entorno y una direccional.
- Vidrio simplificado (transparencia simple en vez de transmisión).
