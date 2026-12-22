import { test } from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import assert from 'node:assert/strict';
import { axisFor, conceptSvg, conceptCsv, conceptDetails, validateConcept } from './concept-figures.mjs';
import { renderEditorialPng } from './raster-art.mjs';

const figure = { slug: 'worked-unit-cost', kind: 'bar', title: 'Cost for a completed order', unit: 'USD per order', points: [{ label: 'Scenario A', value: .025 }, { label: 'Scenario B', value: .03 }], method: 'Divide 3000 USD by 120000 attempts or 100000 completed orders. Illustrative counts, with the same cost scope.', alt: 'A worked comparison of two denominators.', dataOrigin: 'synthetic', steps: [], studyPaths: ['finops'] };

test('decimal charts use their observed maximum and render deterministically at both image sizes', () => {
  const svg = conceptSvg(figure);
  assert.match(svg, /width="655"/);
  assert.doesNotMatch(svg, /NaN|Infinity/);
  const png = renderEditorialPng(svg);
  assert.equal(png.readUInt32BE(16), 1280); assert.equal(png.readUInt32BE(20), 720);
  assert.deepEqual(png, renderEditorialPng(svg));
  const social = renderEditorialPng(conceptSvg(figure, 1200, 630));
  assert.equal(social.readUInt32BE(16), 1200); assert.equal(social.readUInt32BE(20), 630);
});

test('zero-valued and line charts render valid geometry', () => {
  for (const kind of ['bar', 'line']) {
    const svg = conceptSvg({ ...figure, kind, points: figure.points.map(point => ({ ...point, value: 0 })) });
    assert.doesNotMatch(svg, /NaN|Infinity/);
    assert.ok(renderEditorialPng(svg).length > 1000);
  }
});

test('figure inputs cannot hide invalid values or invent an empirical data origin', () => {
  for (const value of [-1, Infinity, NaN, '12']) assert.throws(() => validateConcept({ ...figure, points: [{ label: 'A', value }, figure.points[1]] }), /invalid chart/);
  assert.throws(() => validateConcept({ ...figure, dataOrigin: 'customer measurement' }), /illustrative origin/);
  assert.throws(() => validateConcept({ ...figure, kind: 'flow', steps: [] }), /3–5/);
});

test('text alternatives, methodology and downloadable values share the same authored data', () => {
  const csv = conceptCsv(figure), html = conceptDetails(figure);
  assert.match(csv, /"Scenario A","0.025","USD per order","synthetic"/);
  assert.match(html, /Synthetic worked example/);
  assert.match(html, /0.025 USD per order/);
  assert.match(html, /Divide 3000 USD/);
  assert.match(html, /worked-unit-cost.csv/);
});

test('flow diagrams explain a model without implying quantitative results', () => {
  const flow = { ...figure, kind: 'flow', dataOrigin: 'conceptual', points: [], steps: [{ label: 'Observe', detail: 'Record the boundary.' }, { label: 'Test', detail: 'Try a small change.' }, { label: 'Review', detail: 'Check the outcome.' }] };
  const svg = conceptSvg(flow), html = conceptDetails(flow);
  assert.match(svg, /Conceptual model/); assert.match(html, /not measured customer results/);
  assert.doesNotMatch(html, /Download these/);
  assert.ok(renderEditorialPng(svg).length > 1000);
});

test('authored labels are escaped as text in SVG and HTML', () => {
  const amended = { ...figure, title: 'A < B & C', points: [{ label: '<script>alert(1)</script>', value: 1 }, figure.points[1]] };
  assert.doesNotMatch(conceptSvg(amended), /<script>/);
  assert.match(conceptDetails(amended), /&lt;script&gt;/);
});


test('social chart backgrounds fill the viewport without transparent letterboxing', () => {
  const bitmap = new Resvg(conceptSvg(figure, 1200, 630), { font: { loadSystemFonts: false } }).render();
  for (const [x, y] of [[0, 0], [1199, 0], [0, 629], [1199, 629]]) {
    const offset = (y * 1200 + x) * 4;
    assert.deepEqual([...bitmap.pixels.subarray(offset, offset + 4)], [243, 246, 250, 255]);
  }
});

test('chart axes use round steps that reach the largest value', () => {
  for (const max of [0.05, 0.15, 1, 3, 12, 22, 25, 99, 540, 1200, 52000]) {
    const { top, ticks } = axisFor(max);
    assert.ok(top >= max && top <= max * 1.7, `${max} fits under ${top}`);
    assert.ok(ticks.length >= 3 && ticks.length <= 6);
    const step = ticks[1];
    assert.ok([1, 2, 2.5, 5].some(n => Math.abs(step / 10 ** Math.floor(Math.log10(step) + 1e-9) - n) < 1e-6), `step ${step}`);
  }
  assert.deepEqual(axisFor(99.95, 'percent of requests').ticks, [0, 25, 50, 75, 100]);
});
