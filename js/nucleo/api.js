// Todo el contenido sale de la PokéAPI. Se resume y se guarda en el dispositivo (IndexedDB) para no pedirlo dos veces.
import { MAPA, FUERA, RELLENO, Z_TIPO } from '../ataques/mapa.js';
import { TIPOS } from '../ataques/tipos.js';
const API = 'https://pokeapi.co/api/v2/', V = 'v2:';
let db; const mem = new Map();
const abre = () => db ??= new Promise(ok => { try { const r = indexedDB.open('cataclismo', 1); r.onupgradeneeded = () => r.result.createObjectStore('api'); r.onsuccess = () => { try { r.result.transaction('api', 'readwrite').objectStore('api').delete(IDBKeyRange.bound('v1:', 'v1:\uffff')); } catch { /* da igual */ } ok(r.result); }; r.onerror = () => ok(null); } catch { ok(null); } });
const lee = async k => { const d = await abre(); if (!d) return; return new Promise(ok => { const q = d.transaction('api').objectStore('api').get(V + k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(); }); };
const graba = async (k, v) => { const d = await abre(); if (d) try { d.transaction('api', 'readwrite').objectStore('api').put(v, V + k); } catch { /* sin sitio */ } };
const claves = async pre => { const d = await abre(); if (!d) return []; return new Promise(ok => { const q = d.transaction('api').objectStore('api').getAllKeys(IDBKeyRange.bound(V + pre, V + pre + '\uffff')); q.onsuccess = () => ok(q.result.map(k => k.slice((V + pre).length))); q.onerror = () => ok([]); }); };
let vivos = 0; const cola = []; const turno = () => new Promise(r => { const f = () => { vivos++; r(); }; vivos < 8 ? f() : cola.push(f); }); const suelta = () => { vivos--; cola.shift()?.(); };
export async function pide(ruta, intentos = 3) { const u = ruta.startsWith('http') ? ruta : API + ruta; for (let i = 0; ; i++) { await turno(); try { const r = await fetch(u); if (r.ok) return await r.json(); if (r.status === 404) throw Object.assign(new Error('404'), { no: 1 }); throw new Error(r.status); } catch (e) { if (e.no || !navigator.onLine || i >= intentos - 1) throw e; } finally { suelta(); } await new Promise(r => setTimeout(r, 400 * 2 ** i)); } }
const caché = (k, f) => { if (!mem.has(k)) mem.set(k, (async () => { const g = await lee(k); if (g) return g; const v = await f(); graba(k, v); return v; })().catch(e => { mem.delete(k); throw e; })); return mem.get(k); };
const id = u => +u.match(/\/(\d+)\/?$/)[1];
const es = l => l.find(n => n.language.name === 'es')?.name ?? l.find(n => n.language.name === 'en')?.name;
const bonito = s => s.split('-').map(x => x[0].toUpperCase() + x.slice(1)).join(' ').replace(/ (10|50)$/, ' $1 %');
export const NT = Object.keys(TIPOS);
export const base = { listo: false };
const S = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
// Un único estilo en todo el juego: el pixel art de Blanco y Negro, que cubre todas las generaciones, megas y formas
const BN = S + 'versions/generation-v/black-white/';
export const mini = i => `${BN}${i}.png`, vivo = i => `${BN}animated/${i}.gif`;
const FORMAS_NO = /-(totem|starter|cap|star|belle|phd|libre|cosplay|mode|build|disguised|busted|original|world|own-tempo|battle-bond|power-construct|eternal|gulping|gorging|hangry|dada|family-of-three|segment|zero|plumage)\b/;
// tablas generales: tipos, clases de daño y lista completa
export async function cargaBase(av = () => {}) {
  let n = 0; const tot = NT.length + 4, p = x => { av(++n / tot); return x; };
  const [fis, esp, sp, tod, ...tp] = await Promise.all([caché('fis', async () => (await pide('move-damage-class/2')).moves.map(m => m.name)).then(p), caché('esp', async () => (await pide('move-damage-class/3')).moves.map(m => m.name)).then(p), caché('especies', async () => (await pide('pokemon-species?limit=2000')).results.map(r => [id(r.url), r.name])).then(p), caché('todos', async () => (await pide('pokemon?limit=3000')).results.map(r => [id(r.url), r.name])).then(p),
    ...NT.map(t => caché('tipo:' + t, async () => { const d = await pide('type/' + t), r = d.damage_relations; return { es: es(d.names), x2: r.double_damage_to.map(x => x.name), x05: r.half_damage_to.map(x => x.name), x0: r.no_damage_to.map(x => x.name), at: d.moves.map(m => m.name), pk: d.pokemon.map(q => id(q.pokemon.url)) }; }).then(p))]);
  base.clase = new Map([...fis.map(s => [s, 'physical']), ...esp.map(s => [s, 'special'])]); base.tipo = new Map(); base.rel = {}; base.tiposDe = new Map();
  tp.forEach((d, i) => { const t = NT[i]; base.rel[t] = d; TIPOS[t].n = d.es || TIPOS[t].n; d.at.forEach(s => base.tipo.set(s, t)); d.pk.forEach(k => { if (!base.tiposDe.has(k)) base.tiposDe.set(k, []); base.tiposDe.get(k).push(t); }); });
  const nom = new Map(sp); base.lista = [...sp.map(([i, s]) => ({ i, n: bonito(s).replace(/ F$/, ' ♀').replace(/ M$/, ' ♂'), s })), ...tod.filter(([i, s]) => i > 10000 && !FORMAS_NO.test(s)).map(([i, s]) => ({ i, n: bonito(s.replace(/-gmax$/, '-gigamax')), s, forma: 1 }))]; base.porId = new Map(base.lista.map(x => [x.i, x])); base.atk = new Set(await claves('at:')); base.listo = true;
}
export const efic = (t, def) => def.reduce((m, d) => m * (base.rel[t].x2.includes(d) ? 2 : base.rel[t].x05.includes(d) ? .5 : base.rel[t].x0.includes(d) ? .25 : 1), 1);
export const pokemon = i => caché('pk:' + i, async () => {
  const d = await pide('pokemon/' + i), bn = d.sprites.versions?.['generation-v']?.['black-white'] || {}, an = bn.animated || {}, st = {}; d.stats.forEach(s => { st[s.stat.name] = s.base_stat; }); let nombre = bonito(d.name); try { const s = await pide('pokemon-species/' + id(d.species.url)); nombre = es(s.names) || nombre; const r = d.name.replace(s.name, '').replace(/^-/, ''); if (d.id > 10000 && r) nombre += ' ' + bonito(r.replace('gmax', 'gigamax')); } catch { /* sin nombre localizado */ }
  return { id: d.id, nombre, tipos: d.types.map(t => t.type.name).filter(t => TIPOS[t]), altura: d.height, st: { ps: st.hp, at: st.attack, de: st.defense, ae: st['special-attack'], ds: st['special-defense'], ve: st.speed }, sprites: { frente: an.front_default, espalda: an.back_default, fijo: bn.front_default || mini(i), fijoEsp: bn.back_default }, grito: d.cries?.latest || d.cries?.legacy, ataques: d.moves.map(m => m.move.name) };
});
export const ataque = s => caché('at:' + s, async () => { const d = await pide('move/' + s); base.atk?.add(s); return { s: d.name, n: es(d.names), tipo: d.type.name, poder: d.power, clase: d.damage_class.name }; });
const baraja = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
// Kit de combate: tres ataques vistosos y distintos entre sí + la definitiva de su tipo
export async function kit(p) {
  const fav = p.st.at > p.st.ae ? 'physical' : 'special', dis = p.ataques.filter(s => base.clase.has(s) && base.tipo.has(s) && !FUERA.has(s) && (navigator.onLine || base.atk.has(s))), nota = s => (MAPA[s] ? 3 : 0) + (base.clase.get(s) === fav ? 1.4 : 0) + Math.random() * 2.4, orden = l => baraja(l).map(s => [nota(s), s]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const de = t => orden(dis.filter(s => base.tipo.get(s) === t)), sal = [], formas = new Set(); const prueba = async l => { for (const s of l.slice(0, 7)) { if (sal.some(a => a.s === s)) continue; const f = MAPA[s]?.[0]; if (f && formas.has(f) && Math.random() < .85) continue; let a; try { a = await ataque(s); } catch { continue; } if (!a.poder || a.poder < 50) continue; formas.add(f); sal.push(a); return true; } return false; };
  const t = p.tipos.length ? p.tipos : ['normal']; await prueba(de(t[0])) || await prueba(RELLENO[t[0]]); await prueba(de(t[1] || t[0])) || await prueba(RELLENO[t[1] || t[0]]); const otros = orden(dis.filter(s => !t.includes(base.tipo.get(s)) && base.tipo.get(s) !== 'normal')); await prueba(otros); if (sal.length < 3) await prueba(orden(dis)); for (const s of ['hyper-beam', 'swift', 'body-slam']) if (sal.length < 3) await prueba([s]);
  if (!sal.length) throw new Error('Sin ataques disponibles');
  const T = t.length > 1 && t[0] === 'normal' ? t[1] : t[0]; let n = 'Cataclismo'; try { n = (await ataque(Z_TIPO[T] + '--physical')).n; } catch { /* nombre propio */ }
  return { ataques: sal, def: { s: 'def-' + T, n, tipo: T, poder: 190, clase: fav, def: true } };
}
