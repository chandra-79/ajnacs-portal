import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comparison, figureHook, metricsHook, sequenceHook } from './explore.mjs';
import { crumbs } from './shell.mjs';

const data = html => JSON.parse(html.match(/data-explore="([^"]*)"/)[1]
  .replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'));

test('two-bar comparisons state direction, size and relative change', () => {
  assert.equal(comparison('hours', ['Before', 'After'], ['10', '4']), 'After is 6 hours lower than Before (−60%).');
  assert.equal(comparison('hours', ['Before', 'After'], ['4', '6']), 'After is 2 hours higher than Before (+50%).');
  assert.equal(comparison('ms', ['A', 'B'], ['7', '7']), 'A and B are equal.');
  assert.equal(comparison('ms', ['A', 'B', 'C'], ['1', '2', '3']), '');
});

test('percentages are compared in points and a zero baseline has no relative change', () => {
  assert.equal(comparison('%', ['A', 'B'], ['20', '25']), 'B is 5 percentage points higher than A.');
  assert.doesNotMatch(comparison('ms', ['A', 'B'], ['0', '5']), /Infinity|NaN|%/);
});

test('hooks stay hidden without JavaScript and keep authored values unchanged', () => {
  const html = figureHook({ kind: 'bar', unit: 'USD "net"', points: [{ label: 'A <b>', value: .025 }, { label: 'B & C', value: .03 }] });
  assert.match(html, / hidden><\/div>$/);
  assert.deepEqual(data(html).points, [{ label: 'A <b>', value: .025 }, { label: 'B & C', value: .03 }]);
  assert.equal(data(html).unit, 'USD "net"');
  assert.deepEqual(data(metricsHook([['Latency', 'ms', '120', '80']], ['Before', 'After'])).metrics[0].points,
    [{ label: 'Before', value: 120 }, { label: 'After', value: 80 }]);
});

test('a sequence with repeated steps gets no ordering exercise', () => {
  assert.equal(sequenceHook(['Plan', 'Check', 'Plan']), '');
  assert.equal(data(sequenceHook(['Plan', 'Check'])).steps.length, 2);
});

test('breadcrumbs start at home and mark the current page', () => {
  const html = crumbs(['/insights/', 'Insights'], [null, 'A post']);
  assert.match(html, /aria-label="Breadcrumb"><a href="\/">Home<\/a>/);
  assert.match(html, /aria-current="page"/);
});
