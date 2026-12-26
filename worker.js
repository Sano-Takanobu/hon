// Builds the carriage and the reader off the main thread, while the first book is being read.
import { build } from './car.js';
import { figure } from './figure.js';
const f = figure(self.name === 'small' ? .0095 : .0075); postMessage({ figure: f }, [f.v.buffer, f.idx.buffer]);
const g = build(), light = new Uint8Array(await (await fetch(new URL('./assets/light.bin', import.meta.url))).arrayBuffer());
if (light.length !== g.n * 4) throw Error('light.bin does not match car.js');
postMessage({ car: { ...g, light, boxes: null } }, [g.pos.buffer, g.nor.buffer, g.mat.buffer, g.idx.buffer, light.buffer]);
