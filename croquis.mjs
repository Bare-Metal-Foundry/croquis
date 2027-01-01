#!/usr/bin/env node
/*
 * Croquis headless: build constrained 2D sketches from a JSON description,
 * check them with the same solver as the web app, and export SVG, PDF,
 * TikZ, Croquis .json files and share links. No dependencies: it loads the
 * solver and the renderer straight from index.html.
 *
 *   node croquis.mjs build spec.json --svg out.svg --pdf out.pdf --require-full
 *   node croquis.mjs example > spec.json
 *   node croquis.mjs help
 *
 * Library:
 *   import { build } from './croquis.mjs';
 *   const d = await build(spec);   // d.report, await d.svg(), await d.pdf(), ...
 *
 * Copyright (c) 2026 Stépane Binon. PolyForm Noncommercial License 1.0.0.
 * https://github.com/Bare-Metal-Foundry/croquis
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const APP_URL = 'https://bare-metal-foundry.github.io/croquis/';
const REPO = 'https://github.com/Bare-Metal-Foundry/croquis';

/* ------------------------------------------------------------------ */
/* Loading the app's code without a browser                           */
/* ------------------------------------------------------------------ */
// Helvetica advance widths (1/1000 em) for ASCII 32-126, used to measure text.
const HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const HELV_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
// The same for Times, regular and bold: the "serif" font of texts.
const TIMES = [250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444,
  921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500,
  333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541];
const TIMES_BOLD = [250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500,
  930, 722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778, 611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500,
  333, 500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500, 556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520];
function measureShim() {
  const ctx = {
    font: '12px sans-serif',
    measureText(t) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font), size = m ? +m[1] : 12;
      const mono = /mono/i.test(this.font), bold = /^\s*(italic\s+)?(bold|[6-9]00)\s/.test(this.font), W = /Times/.test(this.font) ? (bold ? TIMES_BOLD : TIMES) : bold ? HELV_BOLD : HELV;
      let w = 0;
      for (const ch of String(t)) { const c = ch.codePointAt(0); w += mono ? 600 : c >= 32 && c <= 126 ? W[c - 32] : 600; }
      return { width: w * size / 1000 };
    },
  };
  return ctx;
}
let loaded = null;
/* Returns { K: the solver (SketchCore), H: the renderer }. */
export function load() {
  if (loaded) return loaded;
  const html = readFileSync(fileURLToPath(new URL('./index.html', import.meta.url)), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (scripts.length < 2) throw new Error('index.html does not contain the Croquis scripts.');
  const g = globalThis;
  const set = (k, v) => { if (g[k] === undefined) g[k] = v; };
  set('window', g);
  g.CROQUIS_HEADLESS = true;
  set('document', {
    createElement: (tag) => (tag === 'canvas' ? { width: 0, height: 0, getContext: () => measureShim() } : { setAttribute() {}, append() {}, style: {} }),
    createElementNS: () => ({ setAttribute() {}, append() {} }),
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener() {}, documentElement: { setAttribute() {}, removeAttribute() {} }, body: { classList: { add() {}, toggle() {} } },
  });
  set('localStorage', { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 });
  set('matchMedia', () => ({ matches: false, addEventListener() {} }));
  set('requestAnimationFrame', () => 0);
  set('location', { protocol: 'https:', origin: 'https://bare-metal-foundry.github.io', pathname: '/croquis/', hash: '', search: '', href: APP_URL });
  for (const code of scripts.slice(0, 2)) (0, eval)(code);
  if (!g.SketchCore || !g.CroquisHeadless) throw new Error('The Croquis scripts did not load.');
  loaded = { K: g.SketchCore, H: g.CroquisHeadless };
  return loaded;
}

/* ------------------------------------------------------------------ */
/* Building a sketch from a description                                */
/* ------------------------------------------------------------------ */
const REL_ALIASES = {
  horizontal: 'horizontal', vertical: 'vertical', parallel: 'parallel', perpendicular: 'perpendicular', collinear: 'collinear', centered: 'centered',
  equal: 'equal', tangent: 'tangent', concentric: 'concentric', coradial: 'coradial', coincident: 'coincident', merge: 'coincident',
  on: 'on', pointon: 'on', midpoint: 'midpoint', symmetric: 'symmetric', intersection: 'intersection', fix: 'fix', fixed: 'fix',
};
const DIM_ALIASES = {
  distance: 'distance', length: 'distance', horizontal: 'hdistance', hdistance: 'hdistance', vertical: 'vdistance', vdistance: 'vdistance',
  radius: 'radius', diameter: 'diameter', angle: 'angle',
};
class SpecError extends Error {}

/* ------------------------------------------------------------------ */
/* Fields the description may have, to catch typos                      */
/* ------------------------------------------------------------------ */
const words = (s) => s.split(' ');
const FIELDS = {
  top: words('name units real entities relations dimensions notes measure sheet groups layers showRelations hideConstruction'),
  real: words('line text arrow point'),
  entity: { all: words('id type construction style label group hidden'), point: ['at'], line: ['from', 'to'], circle: ['center', 'r', 'd'], arc: words('center from to r start end'), rect: words('from to corner size'), slot: words('from to width'), polygon: words('center vertex sides inscribed') },
  style: words('color dash width marker size widthMm sizeMm fill fillOpacity fillOp opacity arrow head startHead arrowMm startArrowMm'),
  label: words('text size textMm color align valign bold italic underline font'),
  part: words('text size textMm color bold italic underline font'),
  relation: ['type', 'refs'],
  dimension: words('type refs value driven name offset side hidden group widthMm textMm arrowMm'),
  note: {
    all: words('type text color hidden group layer widthMm sizeMm textMm arrowMm'), text: words('at offset leader width size frame align bold italic underline font'), force: words('at angle length push'),
    moment: words('at radius ccw angle'), torque: words('at radius ccw angle'), load: words('from to q q0 q1 side'), support: words('at kind angle'), spring: ['from', 'to'], damper: ['from', 'to'], frame: words('at angle length x y'), mass: ['at'],
  },
  measure: words('name type refs'),
  group: words('id name color hidden'),
  layer: words('id name color hidden locked'),
  sheet: words('size orient scale projection zones fields'),
};
/* How many letters to change to turn a into b. */
function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/* Lists what a description holds that Croquis does not know. "comment" and
   names starting with $ or _ are left to the author. */
function unknownFields(spec, K, H) {
  const out = [];
  const look = (o, known, where) => {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    for (const k of Object.keys(o)) {
      if (known.includes(k) || k === 'comment' || /^[$_]/.test(k)) continue;
      const near = known.map((q) => [editDistance(k.toLowerCase(), q.toLowerCase()), q]).sort((a, b) => a[0] - b[0])[0];
      out.push((where ? where + ': ' : '') + 'unknown field "' + k + '"' + (near && near[0] <= 2 && near[0] < k.length ? ' (did you mean "' + near[1] + '"?)' : '') + ', ignored.');
    }
  };
  const each = (key, fn) => { if (Array.isArray(spec[key])) spec[key].forEach((o, i) => { if (o && typeof o === 'object') fn(o, key + '[' + i + ']' + (o.id ? ' (' + o.id + ')' : '')); }); };
  const typed = (table, o) => (Object.hasOwn(table, o.type) ? table.all.concat(table[o.type]) : null);
  const color = (v, where) => { if (v !== undefined && v !== null && !H.colors.includes(v) && !/^#[0-9a-f]{6}$/i.test(v)) out.push(where + ': "' + v + '" is not a color Croquis knows, ignored.'); };
  const parts = (text, where) => { if (Array.isArray(text)) text.forEach((p, i) => { look(p, FIELDS.part, where + '[' + i + ']'); if (p) color(p.color, where + '[' + i + '].color'); }); };
  look(spec, FIELDS.top, '');
  look(spec.real, FIELDS.real, 'real');
  each('entities', (o, w) => {
    const known = typed(FIELDS.entity, o);
    if (known) look(o, known, w);
    look(o.label, FIELDS.label, w + '.label');
    if (o.label) color(o.label.color, w + '.label.color');
    if (Array.isArray(o.label)) parts(o.label, w + '.label'); else parts(o.label && o.label.text, w + '.label.text');
    const st = o.style;
    if (!st || typeof st !== 'object') return;
    look(st, FIELDS.style, w + '.style');
    const ok = K.cleanStyle(Object.assign({}, st, { fillOp: st.fillOpacity !== undefined ? st.fillOpacity : st.fillOp })) || {};
    for (const k of FIELDS.style) {
      if (st[k] === undefined || st[k] === null) continue;
      if (k === 'color' || k === 'fill') color(st[k], w + '.style.' + k);
      else if (k === 'fillOpacity' || k === 'fillOp' || k === 'opacity') { if (!Number.isFinite(+st[k])) out.push(w + '.style.' + k + ': "' + st[k] + '" is not a number, ignored.'); }
      else if (ok[k] === undefined) out.push(w + '.style.' + k + ': "' + st[k] + '" is not a value Croquis knows, ignored.');
    }
  });
  each('relations', (o, w) => look(o, FIELDS.relation, w));
  each('dimensions', (o, w) => look(o, FIELDS.dimension, w));
  each('notes', (o, w) => { const known = typed(FIELDS.note, o); if (known) look(o, known, w); color(o.color, w + '.color'); if (o.type === 'text') parts(o.text, w + '.text'); });
  each('measure', (o, w) => look(o, FIELDS.measure, w));
  each('groups', (o, w) => { look(o, FIELDS.group, w); color(o.color, w + '.color'); });
  each('layers', (o, w) => { look(o, FIELDS.layer, w); color(o.color, w + '.color'); });
  look(spec.sheet, FIELDS.sheet, 'sheet');
  if (spec.sheet) look(spec.sheet.fields, Object.keys(K.defaultSheet().fields), 'sheet.fields');
  return out;
}

/* Builds the sketch described by spec (see `node croquis.mjs help`).
   Returns the sketch, a report and export functions. With { strict: true },
   an unknown field is an error instead of a warning. */
export async function build(spec, options = {}) {
  const { K, H } = load();
  if (!spec || typeof spec !== 'object') throw new SpecError('The description must be a JSON object.');
  const units = spec.units === 'in' ? 'in' : 'mm';
  const k = units === 'in' ? 25.4 : 1;
  const L = (v, what) => { const n = +v; if (!Number.isFinite(n)) throw new SpecError(what + ' must be a number.'); return n * k; };
  const P = (p, what) => { if (!Array.isArray(p) || p.length !== 2) throw new SpecError(what + ' must be [x, y].'); return { x: L(p[0], what), y: L(p[1], what) }; };
  const sk = new K.Sketch();
  sk.units = units;
  const name = String(spec.name || 'Drawing').slice(0, 120);
  // symbols with real sizes, in the units of the description (pixels without it)
  if (spec.real) {
    const r = { on: true };
    if (typeof spec.real === 'object') for (const q of K.REAL_KEYS) if (spec.real[q] !== undefined) r[q] = L(spec.real[q], 'real.' + q);
    // The other symbols (gaps, small circles…) follow the lines, or else the texts.
    if (r.line || r.text) { r.k = r.line ? r.line / 1.6 : r.text / 13; r.own = true; }
    sk.real = K.cleanReal(r);
  }
  const report = { ok: true, name, units, status: '', dof: 0, problems: [], warnings: unknownFields(spec, K, H), dimensions: [], measures: [] };
  if (options.strict && report.warnings.length) throw new SpecError(report.warnings.map((w) => w.replace(/, ignored\.$/, '.')).join('\n'));
  if (typeof spec.showRelations === 'boolean') sk.showRel = spec.showRelations;
  if (spec.hideConstruction) sk.hideConstruction = true;

  /* The words and the look of a text: o.text is a string, or a list of strings
     and parts with their own look. Sizes of parts are relative to the text's. */
  const styled = (o, where) => {
    const font = (v, w) => { if (v !== undefined && v !== 'default' && !K.TEXT_FONTS.includes(v)) throw new SpecError(w + ': "font" must be ' + K.TEXT_FONTS.join(', ') + ' or default.'); return v === 'default' ? 'ui' : v; };
    const out = { bold: o.bold, italic: o.italic, underline: o.underline, font: font(o.font, where) };
    if (!Array.isArray(o.text)) return Object.assign(out, { text: o.text === undefined || o.text === null ? '' : String(o.text) });
    out.runs = o.text.map((p, i) => {
      const w = where + '.text[' + i + ']', q = p && typeof p === 'object' ? p : { text: p };
      if (q.text === undefined || q.text === null) throw new SpecError(w + ': give its "text".');
      const r = { t: String(q.text), bold: q.bold, italic: q.italic, underline: q.underline, font: font(q.font, w), color: q.color };
      for (const [key, usual] of [['textMm', 0], ['size', o.textMm ? 0 : 14]]) {
        if (q[key] === undefined) continue;
        if (!(+q[key] > 0)) throw new SpecError(w + ': "' + key + '" must be a number above zero.');
        if (!(+o[key] > 0 || usual)) throw new SpecError(w + ': give "' + key + '" to the whole text too, so that the sizes compare.');
        r.k = +q[key] / (+o[key] || usual);
      }
      return r;
    });
    out.text = out.runs.map((r) => r.t).join('');
    return out;
  };

  // groups and note layers, that items name by their id
  const groups = new Map(), layers = new Map();
  for (const [key, into] of [['groups', groups], ['layers', layers]]) (spec[key] || []).forEach((o, i) => {
    const where = key + '[' + i + ']';
    if (!o || typeof o.id !== 'string' || !o.id) throw new SpecError(where + ': give an "id" that items can refer to.');
    if (into.has(o.id)) throw new SpecError(where + ': the id "' + o.id + '" is used twice.');
    const color = K.cleanColor(o.color), label = String(o.name || o.id).slice(0, 80);
    const id = key === 'groups' ? sk.addGroup(label, color) : sk.addLayer(label, color);
    const it = (key === 'groups' ? sk.groups : sk.layers).get(id);
    if (o.hidden) it.hidden = true;
    if (key === 'layers' && o.locked) it.locked = true;
    into.set(o.id, id);
  });
  const member = (o, where, into, key) => {
    if (o[key] === undefined || o[key] === null) return 0;
    if (!into.has(o[key])) throw new SpecError(where + ': unknown ' + key + ' "' + o[key] + '". ' + (into.size ? 'Known: ' + [...into.keys()].join(', ') + '.' : 'Declare it in "' + key + 's".'));
    return into.get(o[key]);
  };
  const named = new Map([['origin', { kind: 'point', id: sk.originId }]]);
  const def = (id, v, where) => {
    if (typeof id !== 'string' || !/^[A-Za-z_][\w-]*$/.test(id)) throw new SpecError(where + ': "id" must be a name such as base or hole_1.');
    if (named.has(id)) throw new SpecError(where + ': the id "' + id + '" is used twice.');
    named.set(id, v);
  };
  /* Resolves "id", "id.start", "id.end", "id.center", rect parts... to a sketch entity id. */
  const ref = (r, where) => {
    if (typeof r !== 'string') throw new SpecError(where + ': a reference must be a string such as "base.start".');
    if (named.has(r)) { const v = named.get(r); if (v.id) return v.id; throw new SpecError(where + ': "' + r + '" is a group of entities; name one part, e.g. "' + r + '.' + Object.keys(v.parts)[0] + '".'); }
    const dot = r.lastIndexOf('.');
    if (dot > 0) {
      const base = r.slice(0, dot), part = r.slice(dot + 1);
      const v = named.get(base);
      if (v && v.parts && v.parts[part]) return v.parts[part];
      const inner = v ? null : (() => { try { return ref(base, where); } catch (e) { return null; } })();
      const e = sk.get(v && v.id ? v.id : inner);
      if (e) {
        const m = { start: 'p1', end: 'p2', center: 'c' }[part];
        if (m && e[m]) return e[m];
      }
    }
    throw new SpecError(where + ': unknown reference "' + r + '". Known: ' + [...named.keys()].slice(0, 30).join(', ') + '.');
  };
  const style = (e, st) => {
    if (!st) return;
    const s = K.cleanStyle(Object.assign({}, st, { label: undefined, fillOp: st.fillOpacity !== undefined ? st.fillOpacity : st.fillOp }));
    if (s) e.style = s;
  };

  // entities
  (spec.entities || []).forEach((o, i) => {
    const where = 'entities[' + i + ']' + (o && o.id ? ' (' + o.id + ')' : '');
    if (!o || typeof o !== 'object') throw new SpecError(where + ' must be an object.');
    const opt = { construction: !!o.construction };
    let made;
    switch (o.type) {
      case 'point': { const p = P(o.at, where + '.at'); made = { kind: 'point', id: sk.addPoint(p.x, p.y, opt) }; break; }
      case 'line': { const a = P(o.from, where + '.from'), b = P(o.to, where + '.to'); made = { kind: 'line', id: sk.addLine(a.x, a.y, b.x, b.y, opt) }; break; }
      case 'circle': {
        const c = P(o.center, where + '.center');
        const r = o.r !== undefined ? L(o.r, where + '.r') : o.d !== undefined ? L(o.d, where + '.d') / 2 : NaN;
        if (!(r > 0)) throw new SpecError(where + ': give a positive "r" or "d".');
        made = { kind: 'circle', id: sk.addCircle(c.x, c.y, r, opt) };
        break;
      }
      case 'arc': {
        // counter-clockwise from "from" to "to" around "center", or by radius and angles in degrees
        const c = P(o.center, where + '.center');
        let a, b;
        if (o.from && o.to) { a = P(o.from, where + '.from'); b = P(o.to, where + '.to'); }
        else {
          const r = L(o.r, where + '.r'), s = (+o.start || 0) * Math.PI / 180, e = (+o.end || 0) * Math.PI / 180;
          a = { x: c.x + r * Math.cos(s), y: c.y + r * Math.sin(s) }; b = { x: c.x + r * Math.cos(e), y: c.y + r * Math.sin(e) };
        }
        made = { kind: 'arc', id: sk.addArc(c.x, c.y, a.x, a.y, b.x, b.y, opt) };
        break;
      }
      case 'rect': {
        const a = P(o.from || o.corner, where + '.from'), b = o.to ? P(o.to, where + '.to') : (() => { const s = P(o.size, where + '.size'); return { x: a.x + s.x, y: a.y + s.y }; })();
        const lo = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }, hi = { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) };
        const r = K.makeRect(sk, lo, hi, opt);
        const [bottom, right, top, left] = r.lines;
        made = { kind: 'rect', parts: { bottom, right, top, left, bl: r.corners[0], br: r.corners[1], tr: r.corners[2], tl: r.corners[3] } };
        break;
      }
      case 'slot': {
        const a = P(o.from, where + '.from'), b = P(o.to, where + '.to');
        const s = K.makeSlot(sk, a, b, L(o.width, where + '.width'), opt);
        made = { kind: 'slot', parts: { side1: s.lines[0], side2: s.lines[1], end1: s.arcs[0], end2: s.arcs[1], axis: s.centerline, c1: s.c1, c2: s.c2 } };
        break;
      }
      case 'polygon': {
        const c = P(o.center, where + '.center'), v = P(o.vertex, where + '.vertex');
        const p = K.makePolygon(sk, c, v, +o.sides || 6, o.inscribed !== false, opt);
        const parts = { circle: p.circle, center: p.center };
        p.lines.forEach((id, j) => { parts['edge' + (j + 1)] = id; });
        made = { kind: 'polygon', parts };
        break;
      }
      default: throw new SpecError(where + ': unknown type "' + o.type + '". Use point, line, circle, arc, rect, slot or polygon.');
    }
    if (made.id) style(sk.get(made.id), o.style);
    else if (o.style) for (const id of Object.values(made.parts)) { const e = sk.get(id); if (e && e.type !== 'point') style(e, o.style); }
    const own = (made.id ? [made.id] : Object.values(made.parts)).map((id) => sk.get(id)).filter((e) => e && !e.owner);
    const gid = member(o, where, groups, 'group');
    for (const e of own) { if (gid) e.group = gid; if (o.hidden) e.hidden = true; }
    if (o.label !== undefined && o.label !== null) {
      // written in the middle of the closed shape that this edge belongs to
      const g = Array.isArray(o.label) || typeof o.label !== 'object' ? { text: o.label } : o.label;
      if (g.valign !== undefined && !['top', 'middle', 'bottom'].includes(g.valign)) throw new SpecError(where + '.label: "valign" must be top, middle or bottom.');
      const l = Object.assign({}, g, styled(g, where + '.label'), { mm: g.textMm });
      const holder = o.type === 'point' ? null : own.find((e) => e.type !== 'point' && (!e.construction || o.construction)), label = K.cleanLabel(l);
      if (!holder) throw new SpecError(where + ': a point has no room for a "label"; use a text note.');
      if (label) holder.style = Object.assign({}, holder.style, { label });
    }
    def(o.id || (o.type + (i + 1)), made, where);
  });

  // relations
  const labelOf = new Map();
  (spec.relations || []).forEach((o, i) => {
    const where = 'relations[' + i + ']';
    let type = REL_ALIASES[String(o && o.type).toLowerCase()];
    if (!type) throw new SpecError(where + ': unknown relation "' + (o && o.type) + '".');
    const refs = (o.refs || []).map((r, j) => ref(r, where + '.refs[' + j + ']'));
    if (type === 'on') {
      const target = sk.get(refs[1]);
      type = target && target.type === 'line' ? 'pointOnLine' : 'pointOnCircle';
    }
    const before = new Set(sk.cons.keys());
    const r = K.addRelation(sk, type, refs);
    const tag = where + ' ' + o.type + ' ' + (o.refs || []).join(', ');
    if (r.status === 'redundant') report.warnings.push(tag + ': already implied by other relations, skipped.');
    else if (r.status !== 'ok') { report.problems.push(tag + ': conflicts with the other relations and dimensions (not added).'); report.ok = false; }
    for (const cid of sk.cons.keys()) if (!before.has(cid)) labelOf.set(cid, tag);
  });

  // dimensions
  const dims = [], sides = [];
  (spec.dimensions || []).forEach((o, i) => {
    const where = 'dimensions[' + i + ']';
    let type = DIM_ALIASES[String(o && o.type).toLowerCase()];
    if (!type) throw new SpecError(where + ': unknown dimension "' + (o && o.type) + '".');
    let refs = (o.refs || []).map((r, j) => ref(r, where + '.refs[' + j + ']'));
    const E = refs.map((id) => sk.get(id));
    if ((type === 'distance' || type === 'hdistance' || type === 'vdistance') && refs.length === 1 && E[0].type === 'line') refs = [E[0].p1, E[0].p2];
    else if (type === 'distance' && refs.length === 2) {
      if (E[0].type === 'point' && E[1].type === 'line') type = 'pointLineDistance';
      else if (E[0].type === 'line' && E[1].type === 'point') { type = 'pointLineDistance'; refs = [refs[1], refs[0]]; }
      else if (E[0].type === 'line' && E[1].type === 'line') type = 'lineLineDistance';
    }
    const value = o.value === undefined || o.value === null ? undefined : type === 'angle' ? +o.value : L(o.value, where + '.value');
    const opts = { value, driven: !!o.driven, name: typeof o.name === 'string' ? o.name : undefined };
    if (o.offset !== undefined && !o.side && type !== 'angle' && type !== 'radius' && type !== 'diameter') opts.label = { o: L(o.offset, where + '.offset'), t: 0 };
    if (o.side !== undefined && !['above', 'below', 'left', 'right'].includes(o.side)) throw new SpecError(where + ': "side" must be above, below, left or right.');
    const r = K.addDimension(sk, type, refs, opts);
    if (r.id && K.sizesMm(o)) sk.cons.get(r.id).fmt = K.sizesMm(o);
    const gid = member(o, where, groups, 'group');
    if (r.id && gid) sk.cons.get(r.id).group = gid;
    if (r.id && o.hidden) sk.cons.get(r.id).hidden = true;
    const tag = where + ' ' + o.type + ' ' + (o.refs || []).join(', ') + (value !== undefined ? ' = ' + o.value : '');
    if (r.status === 'redundant') { report.problems.push(tag + ': the geometry is already fixed by other constraints, so this dimension would over-define it. Remove it or set "driven": true.'); report.ok = false; }
    else if (r.status !== 'ok') { report.problems.push(tag + ': the sketch cannot reach this value with its other relations and dimensions.'); report.ok = false; }
    else { labelOf.set(r.id, tag); dims.push({ cid: r.id, spec: o, where }); if (o.side) sides.push({ cid: r.id, side: o.side, dist: o.offset !== undefined ? Math.abs(L(o.offset, where + '.offset')) : 10 * k, where }); }
  });

  // notes (annotations that follow the geometry)
  const anchor = (a, where) => {
    if (Array.isArray(a)) { const p = P(a, where); return { k: 'free', x: p.x, y: p.y }; }
    if (typeof a === 'string') {
      const at = /^(.*)@([-\d.]+)$/.exec(a);
      if (at) { const id = ref(at[1], where); const e = sk.get(id); return { k: 'on', id, t: e.type === 'circle' ? (+at[2]) * Math.PI / 180 : +at[2] }; }
      if (a.endsWith('.mid')) { const id = ref(a.slice(0, -4), where); if (sk.get(id).type !== 'line') throw new SpecError(where + ': ".mid" works on lines.'); return { k: 'mid', id }; }
      const id = ref(a, where);
      if (sk.get(id).type !== 'point') throw new SpecError(where + ': attach to a point ("line.start"), a line midpoint ("line.mid") or a position along a curve ("line@0.25").');
      return { k: 'pt', id };
    }
    throw new SpecError(where + ' must be a reference or [x, y].');
  };
  (spec.notes || []).forEach((o, i) => {
    const where = 'notes[' + i + ']';
    const t = String(o && o.type);
    if (t !== 'text' && o.text && typeof o.text === 'object') throw new SpecError(where + ': "text" must be a string. Only text notes and labels take a list of parts.');
    const p = t === 'text' ? {} : { text: o.text === undefined ? '' : String(o.text) };
    if (o.color) p.color = o.color;
    Object.assign(p, K.sizesMm(o));
    const gid = member(o, where, groups, 'group'), lid = member(o, where, layers, 'layer');
    if (gid) p.group = gid;
    if (lid) p.layer = lid;
    if (o.hidden) p.hidden = true;
    if (t === 'text' && p.textMm) p.mm = p.textMm;
    switch (t) {
      case 'text':
        p.a = anchor(o.at, where + '.at'); p.leader = o.leader !== undefined ? !!o.leader : !Array.isArray(o.at);
        p.off = o.offset ? { x: L(o.offset[0], where), y: L(o.offset[1], where) } : { x: 3 * k, y: 3 * k };
        if (o.size) p.size = +o.size;
        if (o.frame) p.frame = true;
        if (o.align !== undefined && !['left', 'center', 'right'].includes(o.align)) throw new SpecError(where + ': "align" must be left, center or right.');
        if (o.align && o.align !== 'left') p.align = o.align;
        {
          const x = styled(o, where), runs = K.cleanRuns(Object.assign({}, x, K.cleanLook(x), { runs: x.runs }));
          Object.assign(p, { text: x.text }, K.cleanLook(x), runs ? { runs } : {});
        }
        if (o.width !== undefined) { p.wrap = L(o.width, where + '.width'); if (!(p.wrap > 0)) throw new SpecError(where + ': "width" must be above zero.'); }
        break;
      case 'force': p.a = anchor(o.at, where + '.at'); p.dir = { ang: +o.angle || 0, ref: 0 }; p.len = o.length ? L(o.length, where) : 20; p.head = !!o.push; break;
      case 'moment': case 'torque': p.a = anchor(o.at, where + '.at'); p.r = o.radius ? L(o.radius, where) : 8; p.ccw = o.ccw !== false; p.ang = o.angle !== undefined ? +o.angle : 90; break;
      case 'load': p.a = anchor(o.from, where + '.from'); p.b = anchor(o.to, where + '.to'); p.q0 = L(o.q0 !== undefined ? o.q0 : o.q || 8, where); p.q1 = L(o.q1 !== undefined ? o.q1 : o.q || 8, where); p.side = o.side === -1 ? -1 : 1; break;
      case 'support': delete p.text; p.a = anchor(o.at, where + '.at'); p.kind = ['fixed', 'pin', 'roller'].includes(o.kind) ? o.kind : 'pin'; p.ang = o.angle !== undefined ? +o.angle : 90; break;
      case 'spring': case 'damper': p.a = anchor(o.from, where + '.from'); p.b = anchor(o.to, where + '.to'); break;
      case 'frame': p.a = anchor(o.at, where + '.at'); p.dir = { ang: +o.angle || 0, ref: 0 }; p.len = o.length ? L(o.length, where) : 14; if (o.x) p.lx = String(o.x); if (o.y) p.ly = String(o.y); break;
      case 'mass': p.a = anchor(o.at, where + '.at'); break;
      default: throw new SpecError(where + ': unknown note "' + t + '". Use text, force, moment, load, support, spring, damper, frame or mass.');
    }
    sk.addNote(t === 'torque' ? 'moment' : t, p);
  });

  K.solve(sk);

  // dimension text on the requested side of what it measures
  if (sides.length) {
    H.use(sk, { name });
    for (const d of sides) if (!H.placeDim(d.cid, d.side, d.dist)) report.warnings.push(d.where + ': "side": "' + d.side + '" does not apply to this dimension (e.g. "above" on a vertical one); the default place was kept.');
  }

  // fills with no closed outline are not drawn
  const open = new Set(H.unfilled(sk));
  for (const [id, v] of named) {
    const parts = v.parts ? Object.entries(v.parts).filter(([, e]) => open.has(e)).map(([p]) => id + '.' + p) : open.has(v.id) ? [id] : [];
    for (const p of parts) report.warnings.push(p + ': has a fill but is not part of a closed outline of that fill, so nothing is filled.');
  }

  const bare = new Set(H.unlabelled(sk));
  for (const [id, v] of named) if ((v.id ? [v.id] : Object.values(v.parts)).some((e) => bare.has(e))) report.warnings.push(id + ': has a "label" but is not part of a closed outline, so it is not shown.');

  // optional drawing sheet
  if (spec.sheet) {
    const s = spec.sheet, sh = K.defaultSheet();
    if (s.size && K.SHEET_SIZES[s.size]) sh.size = s.size;
    if (s.orient === 'portrait') sh.orient = 'portrait';
    if (['first', 'third', 'none'].includes(s.projection)) sh.projection = s.projection;
    if (s.zones === false) sh.zones = false;
    Object.assign(sh.fields, { tolerance: '' }, s.fields || {});
    if (!sh.fields.title) sh.fields.title = name;
    sk.sheet = sh;
    H.use(sk, { name });
    const m = /^\s*([\d.]+)\s*:\s*([\d.]+)\s*$/.exec(String(s.scale || 'auto'));
    if (s.scale && s.scale !== 'auto' && !m) throw new SpecError('sheet.scale must be "auto" or a ratio such as "1:2" or "2:1".');
    // centred for the scale actually used, so an explicit scale does not push the part off the frame
    const fits = H.fitSheet(sh, m ? { n: +m[1], d: +m[2] } : null);
    if (!fits) report.warnings.push('sheet: at ' + sh.scale.n + ':' + sh.scale.d + ' the drawing is larger than the space above the title block; use a smaller scale, a bigger sheet or "scale": "auto".');
  }

  // verdict
  const an = K.analyze(sk);
  report.status = an.status === 'full' ? 'fully defined' : an.status === 'over' ? 'over defined' : 'under defined';
  report.dof = an.dof;
  for (const cid of [...an.redundant, ...an.unsat]) {
    const msg = (labelOf.get(cid) || 'an automatic relation') + ': conflicts with other constraints.';
    if (!report.problems.includes(msg)) report.problems.push(msg);
    report.ok = false;
  }
  for (const d of dims) {
    const c = sk.cons.get(d.cid);
    if (!c) continue;
    const v = K.measureDim(sk, c);
    report.dimensions.push({ name: c.name, at: d.where, type: d.spec.type, value: c.type === 'angle' ? round(v) : round(v / k) });
  }
  (spec.measure || []).forEach((o, i) => {
    const where = 'measure[' + i + ']';
    let type = DIM_ALIASES[String(o && o.type).toLowerCase()];
    if (!type) { report.problems.push(where + ': unknown measure type "' + (o && o.type) + '".'); return; }
    let refs = (o.refs || []).map((r, j) => ref(r, where + '.refs[' + j + ']'));
    const E = refs.map((id) => sk.get(id));
    if ((type === 'distance' || type === 'hdistance' || type === 'vdistance') && refs.length === 1 && E[0].type === 'line') refs = [E[0].p1, E[0].p2];
    else if (type === 'distance' && refs.length === 2 && E[0].type !== E[1].type && (E[0].type === 'line' || E[1].type === 'line')) { type = 'pointLineDistance'; if (E[0].type === 'line') refs = [refs[1], refs[0]]; }
    else if (type === 'distance' && E.length === 2 && E[0].type === 'line' && E[1].type === 'line') type = 'lineLineDistance';
    const c = { type, refs, data: K.relData(sk, type, refs, {}) };
    const v = Math.abs(K.measureDim(sk, c));
    report.measures.push({ name: o.name || where, type: o.type, value: type === 'angle' ? round(v) : round(v / k) });
  });
  if (report.status === 'over defined') report.ok = false;

  const use = (o) => H.use(sk, Object.assign({ name }, o));
  return {
    sketch: sk,
    report,
    json: () => JSON.stringify(Object.assign({ name }, sk.toJSON()), null, 1),
    svg: async (o) => { use(o); return H.svg(o); },
    pdf: async (o) => { use(o); return H.pdf(); },
    tikz: async (o) => { use(o); return H.tikz(o); },
    dxf: async () => { use(); return H.dxf().text; },
    link: async (mode = 'view') => { use(); return H.link(mode); },
  };
}
const round = (v) => +(+v).toPrecision(10);

/* Renders an existing Croquis .json file (exported from the app). */
export async function open(json) {
  const { K, H } = load();
  const j = typeof json === 'string' ? JSON.parse(json) : json;
  const sk = K.Sketch.fromJSON(j);
  K.solve(sk);
  const name = String(j.name || 'Drawing');
  const an = K.analyze(sk);
  const use = (o) => H.use(sk, Object.assign({ name }, o));
  return {
    sketch: sk,
    report: { ok: an.status !== 'over', name, status: an.status === 'full' ? 'fully defined' : an.status === 'over' ? 'over defined' : 'under defined', dof: an.dof,
      warnings: H.unfilled(sk).map((id) => sk.get(id).name + ': has a fill but is not part of a closed outline of that fill, so nothing is filled.') },
    json: () => JSON.stringify(Object.assign({ name }, sk.toJSON()), null, 1),
    svg: async (o) => { use(o); return H.svg(o); },
    pdf: async (o) => { use(o); return H.pdf(); },
    tikz: async (o) => { use(o); return H.tikz(o); },
    dxf: async () => { use(); return H.dxf().text; },
    link: async (mode = 'view') => { use(); return H.link(mode); },
  };
}

/* ------------------------------------------------------------------ */
/* Command line                                                        */
/* ------------------------------------------------------------------ */
export const EXAMPLE = {
  name: 'Crank and slider',
  units: 'mm',
  entities: [
    { id: 'crank', type: 'line', from: [0, 0], to: [25, 15] },
    { id: 'rod', type: 'line', from: [25, 15], to: [90, 0] },
    { id: 'rail', type: 'line', from: [-10, 0], to: [120, 0], construction: true },
  ],
  relations: [
    { type: 'coincident', refs: ['crank.start', 'origin'] },
    { type: 'coincident', refs: ['crank.end', 'rod.start'] },
    { type: 'coincident', refs: ['rail.start', 'origin'] },
    { type: 'horizontal', refs: ['rail'] },
    { type: 'on', refs: ['rod.end', 'rail'] },
  ],
  dimensions: [
    { type: 'length', refs: ['crank'], value: 30 },
    { type: 'length', refs: ['rod'], value: 80 },
    { type: 'angle', refs: ['rail', 'crank'], value: 40 },
    { type: 'length', refs: ['rail'], value: 130, offset: -10 },
  ],
  notes: [
    { type: 'moment', at: 'crank.start', radius: 7, angle: 200, text: 'ω' },
    { type: 'force', at: 'rod.end', angle: 180, length: 18, push: true, text: 'F' },
    { type: 'support', at: 'origin', kind: 'pin', angle: 90 },
  ],
  measure: [
    { name: 'slider position', type: 'horizontal', refs: ['origin', 'rod.end'] },
  ],
};

const HELP = `Croquis headless — build and check constrained 2D sketches, export figures.
${REPO}

Usage
  node croquis.mjs build <spec.json | -> [outputs] [options]
  node croquis.mjs render <drawing.json> [outputs]   render a file saved by the web app
  node croquis.mjs example                          print an example description
  node croquis.mjs help

Outputs (any number)
  --svg <file>   --pdf <file>   --tikz <file>   --dxf <file>   --json <file>
                 (DXF: solid geometry in mm for CAD/CAM; construction lines left out)
  --link         print a view-only link that opens the drawing in the web app
  --edit-link    print a link that opens an editable copy

Options
  --require-full    exit with code 3 unless the sketch is fully defined
  --no-dims         leave dimensions out of the figures
  --tikz-width <cm> width of the TikZ figure (default 12)
  --standalone      TikZ as a complete .tex document
  --quiet           no report on stdout
  --strict          an unknown field in the description is an error (exit 1), not a warning

Exit codes: 0 ok · 1 bad input · 2 conflicts or over-defined · 3 not fully defined (with --require-full)
The report (JSON on stdout) gives the status, the degrees of freedom left, every conflict with
the item that caused it, the solved dimension values and any "measure" you asked for.

Description (JSON; lengths in "units", angles in degrees)
{
  "name": "Bracket", "units": "mm" | "in",
  "entities": [                                 every entity gets an "id" you refer to
    {"id":"a","type":"point","at":[x,y]},
    {"id":"b","type":"line","from":[x,y],"to":[x,y],"construction":false},
    {"id":"c","type":"circle","center":[x,y],"r":5}            (or "d": diameter),
    {"id":"d","type":"arc","center":[x,y],"from":[x,y],"to":[x,y]}   counter-clockwise
         (or "r", "start", "end" in degrees),
    {"id":"e","type":"rect","from":[x,y],"to":[x,y]}  parts: e.bottom e.right e.top e.left, corners e.bl e.br e.tr e.tl
    {"id":"f","type":"slot","from":[x,y],"to":[x,y],"width":8}  parts: f.side1 f.side2 f.end1 f.end2 f.axis f.c1 f.c2
    {"id":"g","type":"polygon","center":[x,y],"vertex":[x,y],"sides":6}  parts: g.edge1… g.circle g.center
    optional on any entity: "style": {"color":"blue"|"#rrggbb","dash":"dash|hidden|dot|dashdot|center|phantom",
                                      "width":1.6, "opacity":0.5 (of the line), "fill":"blue", "fillOpacity":0.3}
                 on a point also: "marker":"dot|circle|square|diamond|cross|x", "size":2.9
                 on a line or arc also: "arrow":"start|end|both" (which ends are marked), "head":"arrow|open|triangle|diamond|soliddiamond|dot|cross"
                                          (with what; size "arrowMm" in mm; "startHead" and "startArrowMm" for a start that differs)
                 real sizes in mm: "widthMm":0.35 instead of "width", "sizeMm":2 (diameter) instead of "size"
    optional on any closed shape: "label": "Text" | {"text":"…","size":14,"textMm":3,"color":"blue","align":"left|center|right",
                                                     "valign":"top|middle|bottom","bold":true,"italic":true,"underline":true,"font":"sans|serif|mono"}
                 written in its middle, wrapped to fit (for lines and arcs, on one edge of the outline)
                 in a label or a text note, "text" can be a list of parts with their own look:
                 [{"text":"Idle\\n","bold":true,"size":16}, "waits for ", {"text":"start","font":"mono","color":"blue"}]
    optional on entities, dimensions and notes: "group":"id", "hidden":true; on notes also "layer":"id"
  ],
  "groups": [ {"id":"holes","name":"Mounting holes","color":"green","hidden":false} ],
  "layers": [ {"id":"loads","name":"Loads","color":"magenta","hidden":false,"locked":false} ],   for notes
  references: "id", "id.start", "id.end", "id.center", rect/slot/polygon parts, and "origin".
  Colors: ink grey red orange amber green teal cyan blue violet magenta brown, or #rrggbb.

  "relations": [ {"type":"horizontal|vertical|parallel|perpendicular|collinear|equal|tangent|
                  concentric|coradial|coincident|on|midpoint|centered|symmetric|intersection|fix",
                  "refs":[...]} ],
      coincident: two points · on: point + line/circle/arc · midpoint: point + line ·
      centered: two parallel lines, middle to middle · symmetric: a, b, axis line · intersection: point, line, line · fix: one entity
  "dimensions": [ {"type":"length|distance|horizontal|vertical|radius|diameter|angle",
                   "refs":[...], "value":80, "driven":false, "side":"above", "offset":10} ],
      side: above|below|left|right puts the text on that side, "offset" mm away (default 10).
      Without side, "offset" is signed: positive is on the left when going from the first
      reference to the second (horizontal dimensions: above; vertical: left).
      length: one line · distance: two points, point + line, or two parallel lines ·
      horizontal / vertical: two points or one line · angle: two lines
  "notes": [ {"type":"text","at":ref|[x,y],"text":"Bracket","offset":[dx,dy]},
                 (also "size":14, "align":"left|center|right", "bold":true, "italic":true, "underline":true,
                  "font":"sans|serif|mono", "frame":true, "leader":false, "width":40 to wrap longer lines)
             {"type":"force","at":ref,"angle":-90,"length":20,"text":"F_1","push":false},
             {"type":"moment","at":ref,"radius":8,"ccw":true,"text":"M"},
             {"type":"load","from":ref,"to":ref,"q":8,"text":"q"},
             {"type":"support","at":ref,"kind":"fixed|pin|roller","angle":90},
             {"type":"spring"|"damper","from":ref,"to":ref,"text":"k"},
             {"type":"frame","at":ref,"angle":0}, {"type":"mass","at":ref} ]
      note anchors: a point ("rod.end"), a line midpoint ("rod.mid"), a position along a curve
      ("rod@0.25", or "circle@90" in degrees), or a free position [x, y].
      "_" and "^" make sub/superscripts: F_1, m^2. A subscript of more than two letters or
      digits needs braces, F_{max}: names such as run_test and go_to_end stay as they are. For a plain
      character write \\\\_ or \\\\^ (in JSON): is\\\\_ok.
      Dimensions and notes also take sizes in mm: "widthMm" (lines), "textMm", "arrowMm", and
      "sizeMm" for the symbol of a support, mass, spring or damper.
  "real": true | {"line":0.35,"text":2.5,"arrow":2,"point":1.2}
      real sizes instead of pixels: every line, text and arrow has a size in "units" of the
      part, the same in every output (true: usual sizes for the size of the part or of the sheet).
  "hideConstruction": true   leaves out construction lines (the axis of a slot, the circle of a polygon)
  "showRelations": false     hides the relation badges when the drawing is opened in the web app
  "measure": [ {"name":"stroke","type":"distance","refs":[...]} ]   values reported, nothing drawn
  "sheet": {"size":"A4|A3|A2|A1|A0|Letter|Tabloid","orient":"landscape|portrait","scale":"1:2"|"auto",
            "projection":"first|third|none","fields":{"company":"","number":"","rev":"A","drawn":""}}
}

Tips for rigorous figures: give approximate coordinates, then let relations and dimensions
fix the exact geometry; aim for "fully defined" (dof 0) and treat any problem as an error.
Licence: free for personal and noncommercial use (PolyForm Noncommercial 1.0.0); commercial use
needs the author's approval: https://www.linkedin.com/in/stepane-binon/`;

async function main(argv) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') { process.stdout.write(HELP + '\n'); return 0; }
  if (cmd === 'example') { process.stdout.write(JSON.stringify(EXAMPLE, null, 2) + '\n'); return 0; }
  if (cmd !== 'build' && cmd !== 'render') { process.stderr.write('Unknown command "' + cmd + '". Try: node croquis.mjs help\n'); return 1; }
  const opts = { out: {} };
  let input = null;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (['--svg', '--pdf', '--tikz', '--json', '--dxf'].includes(a)) opts.out[a.slice(2)] = rest[++i];
    else if (a === '--link') opts.link = 'view';
    else if (a === '--edit-link') opts.link = 'edit';
    else if (a === '--require-full') opts.requireFull = true;
    else if (a === '--no-dims') opts.noDims = true;
    else if (a === '--standalone') opts.standalone = true;
    else if (a === '--quiet') opts.quiet = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--tikz-width') opts.tikzWidth = +rest[++i];
    else if (!input) input = a;
    else { process.stderr.write('Unexpected argument "' + a + '".\n'); return 1; }
  }
  if (!input) { process.stderr.write('Give a file to read, or - for standard input.\n'); return 1; }
  let text;
  try { text = input === '-' ? readFileSync(0, 'utf8') : readFileSync(input, 'utf8'); }
  catch (e) { process.stderr.write('Cannot read ' + input + ': ' + e.message + '\n'); return 1; }
  let d;
  try { d = cmd === 'build' ? await build(JSON.parse(text), { strict: opts.strict }) : await open(text); }
  catch (e) {
    const msg = e instanceof SyntaxError ? 'The input is not valid JSON: ' + e.message : e.message;
    if (opts.quiet) process.stderr.write(msg + '\n'); else process.stdout.write(JSON.stringify({ ok: false, error: msg }, null, 2) + '\n');
    return 1;
  }
  const fig = { dims: !opts.noDims };
  const files = [];
  if (opts.out.svg) { writeFileSync(opts.out.svg, await d.svg(fig) || ''); files.push(opts.out.svg); }
  if (opts.out.pdf) { const b = await d.pdf(fig); if (b) { writeFileSync(opts.out.pdf, b); files.push(opts.out.pdf); } }
  if (opts.out.tikz) { writeFileSync(opts.out.tikz, await d.tikz(Object.assign({}, fig, { width: opts.tikzWidth || 12, standalone: !!opts.standalone })) || ''); files.push(opts.out.tikz); }
  if (opts.out.dxf) { writeFileSync(opts.out.dxf, await d.dxf()); files.push(opts.out.dxf); }
  if (opts.out.json) { writeFileSync(opts.out.json, d.json()); files.push(opts.out.json); }
  const report = Object.assign({}, d.report, { files });
  if (opts.link) {
    report.link = await d.link(opts.link);
    if (report.link.length > load().H.longLink) report.warnings = (report.warnings || []).concat('The link is ' + report.link.length + ' characters long: some chat and mail apps cut long links short. Send the --json file instead.');
  }
  if (!opts.quiet) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  if (!d.report.ok) return 2;
  if (opts.requireFull && d.report.status !== 'fully defined') return 3;
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import('node:path')).resolve(process.argv[1])) {
  process.exitCode = await main(process.argv.slice(2));
}
