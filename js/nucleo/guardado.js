// Capa única de guardado. Hoy escribe en el dispositivo; el día que haya cuentas basta
// con crear otro adaptador con leer()/escribir() y llamar a guardado.usa(adaptadorServidor).
const CLAVE = 'cataclismo.partida', VERSION = 1;
const local = {
  async leer() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } },
  async escribir(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin espacio o en privado */ } },
};
const nueva = () => ({
  version: VERSION,
  id: (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2)), // servirá para vincular la partida a una cuenta
  creada: Date.now(), modificada: Date.now(), cuenta: null,
  equipo: [6, 448, 94],
  vistos: [], // Pokémon ya descargados: con ellos se puede jugar sin conexión
  marcas: { combates: 0, victorias: 0, racha: 0, espectaculo: 0, perfectos: 0, choques: 0, definitivas: 0 },
  ajustes: { sonido: true, musica: true, vibracion: true, destellos: !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, calidad: 'auto', camara: 'normal', velocidad: 1, auto: false },
});
let adaptador = local;
export const guardado = {
  d: nueva(),
  usa(a) { adaptador = a; },
  async carga() {
    const l = await adaptador.leer(), n = nueva();
    if (l && l.version) this.d = { ...n, ...l, marcas: { ...n.marcas, ...l.marcas }, ajustes: { ...n.ajustes, ...l.ajustes } };
    return this.d;
  },
  guarda() { this.d.modificada = Date.now(); return adaptador.escribir(this.d); },
  exporta() { return JSON.stringify(this.d); },
  async importa(txt) { const d = JSON.parse(txt); if (!d.version || !Array.isArray(d.equipo)) throw new Error('Ese archivo no es una partida'); this.d = { ...nueva(), ...d }; await this.guarda(); },
};
