// Banco de pruebas: ?obj=zv|cards|clapper|phone|laptop&q=0.5 (q fijo) o &loop=1
window.__zvBase = new URL('.', import.meta.url).href;
import { createEngine } from './gl/engine.js';
import { store } from './core/store.js';
import { OBJECTS } from './gl/objects/index.js';

const qs = new URLSearchParams(location.search);
const name = qs.get('obj') || 'zv';
const q = parseFloat(qs.get('q') ?? '0.5');
const engine = createEngine(document.getElementById('c'));
const stage = document.getElementById('stage');
if (qs.get('h')) stage.style.height = qs.get('h');
if (qs.get('top')) stage.style.top = qs.get('top');
const obj = await OBJECTS[name](engine);
if (name === 'zv') { store.actP = q; engine.add(stage, obj, { mode: 'act' }); }
else { const st = engine.add(stage, obj, { mode: qs.get('loop') ? 'loop' : 'fixed' }); st.fixedQ = q; }
document.getElementById('info').textContent = `${name} q=${q}`;
window.__ready = true;
window.__setQ = (v) => { store.actP = v; for (const s of []) s; };
