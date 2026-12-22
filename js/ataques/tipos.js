// Color y materia de cada tipo. a: principal, b: profundo, c: núcleo, h: humo, ui/tx: botones.
import { TX } from '../escena/particulas.js';
export const TIPOS = {
  normal:   { a: '#ffe3a3', b: '#b9823c', c: '#fffdf2', h: '#8f8474', ui: '#a8a39a', tx: '#14110f', tex: TX.estrella, n: 'Normal' },
  fire:     { a: '#ff7a18', b: '#d81e05', c: '#fff0a8', h: '#3a2622', ui: '#ff5a1f', tx: '#14110f', tex: TX.llama, n: 'Fuego' },
  water:    { a: '#46b8ff', b: '#0a4fd0', c: '#eafcff', h: '#a9d8ee', ui: '#2f8dff', tx: '#ffffff', tex: TX.gota, n: 'Agua' },
  electric: { a: '#ffd91a', b: '#ff9a00', c: '#ffffff', h: '#55506a', ui: '#ffd400', tx: '#14110f', tex: TX.raya, n: 'Eléctrico' },
  grass:    { a: '#7be03a', b: '#16803a', c: '#f6ffcf', h: '#6e8a52', ui: '#3fae3a', tx: '#ffffff', tex: TX.hoja, n: 'Planta' },
  ice:      { a: '#8fe9ff', b: '#2f8fe0', c: '#ffffff', h: '#cfeefa', ui: '#5fd0e6', tx: '#14110f', tex: TX.nieve, n: 'Hielo' },
  fighting: { a: '#ff5a34', b: '#a5122a', c: '#fff1c9', h: '#7d6a5c', ui: '#d8324a', tx: '#ffffff', tex: TX.estrella, n: 'Lucha' },
  poison:   { a: '#c85cff', b: '#5d1391', c: '#f3c4ff', h: '#4b2b5c', ui: '#a04bd0', tx: '#ffffff', tex: TX.burbuja, n: 'Veneno' },
  ground:   { a: '#ffb052', b: '#8a4a16', c: '#fff0c4', h: '#9a7a55', ui: '#d98a3d', tx: '#14110f', tex: TX.roca, n: 'Tierra' },
  flying:   { a: '#bfe2ff', b: '#6d8fe8', c: '#ffffff', h: '#cfd9ea', ui: '#8fb4ff', tx: '#14110f', tex: TX.pluma, n: 'Volador' },
  psychic:  { a: '#ff5fb0', b: '#8a1fd0', c: '#ffe9fb', h: '#5a3a6a', ui: '#ff5a97', tx: '#14110f', tex: TX.aro, n: 'Psíquico' },
  bug:      { a: '#c6e61c', b: '#5d8a08', c: '#faffd0', h: '#76803c', ui: '#9dbd16', tx: '#14110f', tex: TX.hex, n: 'Bicho' },
  rock:     { a: '#e2bd7a', b: '#6e5128', c: '#fff4d6', h: '#8d7c62', ui: '#bfa45f', tx: '#14110f', tex: TX.roca, n: 'Roca' },
  ghost:    { a: '#9a6bff', b: '#33117a', c: '#e9dcff', h: '#241640', ui: '#6b4fb8', tx: '#ffffff', tex: TX.llama, n: 'Fantasma' },
  dragon:   { a: '#6d7dff', b: '#5310d8', c: '#d8f4ff', h: '#2c2560', ui: '#5b4df0', tx: '#ffffff', tex: TX.llama, n: 'Dragón' },
  dark:     { a: '#e0344e', b: '#2a0a2e', c: '#ffc9c9', h: '#17101c', ui: '#4a3f4d', tx: '#ffffff', tex: TX.humo, n: 'Siniestro' },
  steel:    { a: '#cfe0ee', b: '#5c7f9e', c: '#ffffff', h: '#6a7480', ui: '#7fa3bd', tx: '#14110f', tex: TX.esquirla, n: 'Acero' },
  fairy:    { a: '#ff9ed2', b: '#e84aa0', c: '#fffbe8', h: '#e6b4d2', ui: '#ff8fc8', tx: '#14110f', tex: TX.estrella, n: 'Hada' },
};
