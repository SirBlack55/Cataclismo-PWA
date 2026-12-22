# Cataclismo

PWA para móvil. No necesita compilar: son archivos sueltos que se suben tal cual.

## Publicarla
Sube **el contenido de esta carpeta** a cualquier alojamiento con HTTPS (GitHub Pages, Netlify, Cloudflare Pages). Abre la dirección en el móvil y pulsa **Instalar en el móvil** (en iPhone: Compartir > Añadir a pantalla de inicio).
Si la abres con doble clic no arranca: los módulos y la instalación necesitan una dirección web. En el PC vale `npx serve`.

**Cada vez que cambies un archivo, cambia `VERSION` en `sw.js`.** Si no, los móviles que ya la tengan seguirán con la versión anterior.

## Controles
- **Móvil:** arrastra a la izquierda para moverte. A la derecha: el botón grande pega (mantenlo), el de las flechas esquiva y los de color lanzan ataques.
- **PC:** WASD o flechas, J pega, Espacio esquiva, 1-2-3 ataques, 4 definitiva.
- **Mando:** stick o cruceta, A pega, B esquiva, X / Y / RB ataques, RT definitiva.

## Estilo de los sprites
Todo el juego usa un único estilo: el pixel art de Blanco y Negro que ofrece la PokéAPI, animado, de frente y de espaldas, para todas las generaciones, megas y formas. Se elige en un solo sitio, `BN` en `js/nucleo/api.js`. La escala también es única: `PX` en `js/escena/mundo.js` dice cuánto mide un píxel en la arena.

El mundo, el humo, las explosiones y los rayos se pintan a baja resolución con el mismo tamaño de píxel que los sprites, y los sprites se dibujan nítidos encima. Está en `dibuja()` y `redimensiona()` de `js/escena/mundo.js`. El radio del escenario es `arena.R` en `js/escena/arena.js`, y lo propio de cada uno (volcán, faro, molino, arcos de hielo, pantallas, planeta) está en `hitos()`. La cámara tiene tres distancias en Ajustes (cerca, normal, lejos).

## Dónde está cada cosa
- `js/ataques/mapa.js` · qué animación usa cada ataque de la PokéAPI. Añadir uno es una palabra en una lista.
- `js/ataques/vivos.js` · los 18 tipos de ataque en tiempo real, con su alcance para la IA y su dibujo para el botón.
- `js/ataques/definitivas.js` · las 18 definitivas de cine, los choques y las entradas. `cine.js` · sus utilidades.
- `js/ataques/tipos.js` · colores y partículas de cada tipo.
- `js/combate/tiempo.js` · el tiempo real: movimiento, golpes, esquivas, empujones y recargas. Aquí se ajusta la velocidad y el daño.
- `js/combate/ia.js` · cómo piensa el rival. `controles.js` · táctil, teclado y mando.
- `js/combate/director.js` · orden del combate. `hud.js` · barras, botones y anillo. `logica.js` · fórmula de daño.
- `js/escena/` · render 3D, cámara, partículas, arena con obstáculos, sprites y piezas de efectos.
- `js/nucleo/api.js` · PokéAPI con caché en el dispositivo.
- `js/nucleo/guardado.js` · guardado. Para tener cuentas: crear un adaptador con `leer()` y `escribir()` y llamar a `guardado.usa(adaptador)`. Cada partida ya lleva un `id` propio para vincularla.
