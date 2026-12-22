// Guarda el juego en el móvil para abrirlo sin conexión, y también cada sprite y grito que se va usando.
// Al cambiar cualquier archivo del juego hay que cambiar VERSION para que los móviles descarguen lo nuevo.
const VERSION = 'e559fad5', APP = 'app-' + VERSION, MEDIOS = 'medios-2', TOPE = 1500;
const ARCHIVOS = [ "./", "css/estilo.css", "fuentes/barlow-600.woff2", "fuentes/barlow-800i.woff2", "fuentes/dela.woff2", "iconos/icono-180.png", "iconos/icono-192.png", "iconos/icono-512.png", "iconos/icono-mask-512.png", "index.html", "js/ataques/cine.js", "js/ataques/definitivas.js", "js/ataques/mapa.js", "js/ataques/tipos.js", "js/ataques/vivos.js", "js/combate/controles.js", "js/combate/director.js", "js/combate/hud.js", "js/combate/ia.js", "js/combate/logica.js", "js/combate/tiempo.js", "js/escena/arena.js", "js/escena/camara.js", "js/escena/luchador.js", "js/escena/mundo.js", "js/escena/particulas.js", "js/escena/piezas.js", "js/nucleo/api.js", "js/nucleo/audio.js", "js/nucleo/gif.js", "js/nucleo/guardado.js", "js/nucleo/reloj.js", "js/principal.js", "js/ui/pantallas.js", "js/vendor/three.min.js", "manifest.webmanifest" ];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== APP && k !== MEDIOS && (k.startsWith('app-') || k.startsWith('medios-'))).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) { e.respondWith(caches.match(e.request.mode === 'navigate' ? './index.html' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); return; }
  if (u.hostname === 'raw.githubusercontent.com') e.respondWith(medio(e.request));
});
async function medio(q) {
  const c = await caches.open(MEDIOS), g = await c.match(q.url); if (g) return g;
  const r = await fetch(q.url, { mode: 'cors' }); // con CORS para poder leer los píxeles
  if (r.ok) { c.put(q.url, r.clone()).then(async () => { if (Math.random() < .02) { const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - TOPE))) await c.delete(x); } }).catch(() => {}); }
  return r;
}
