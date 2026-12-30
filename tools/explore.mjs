/* Data hooks for the interactive exercises. The generator writes only authored
   values into the page; assets/js/interact.js turns them into controls. Without
   JavaScript the hooks stay empty and hidden, and the chart, the steps and the
   comparison sentence are still there to read. */
import { esc } from "./lib.mjs";
import { metricValue } from "./measurements.mjs";

const hook = data => `<div class="explore" data-explore="${esc(JSON.stringify(data))}" hidden></div>`;

// "percent" and "%" mean the same thing; one spelling keeps the wording right.
const symbol = unit => unit === "percent" ? "%" : unit;

const show = value => Number(value.toPrecision(4)).toLocaleString("en-US", { maximumFractionDigits: 6 });

export function figureHook(figure) {
  return figure.kind === "flow"
    ? hook({ kind: "steps", steps: figure.steps.map(({ label, detail }) => ({ label, detail })) })
    : hook({ kind: "values", recall: true, unit: symbol(figure.unit), points: figure.points.map(({ label, value }) => ({ label, value })) });
}

export function lessonHook(lesson) {
  return hook({ kind: "values", recall: true, unit: symbol(lesson.unit), points: lesson.points.map(({ label, number }) => ({ label, value: number })) });
}

export function metricsHook(metrics, labels) {
  return hook({ kind: "values", metrics: metrics.map(([label, unit, ...raw]) => ({
    label, unit: symbol(unit), points: raw.map((value, index) => ({ label: labels[index], value: metricValue(value) })),
  })) });
}

export function sequenceHook(stages) {
  return new Set(stages).size === stages.length ? hook({ kind: "steps", steps: stages.map(label => ({ label })) }) : "";
}

/* One plain sentence for the difference a two-bar chart is drawn to show. */
export function comparison(unit, labels, raw) {
  if (raw.length !== 2) return "";
  unit = symbol(unit);
  const [a, b] = raw.map(metricValue);
  if (a === b) return `${labels[0]} and ${labels[1]} are equal.`;
  const direction = b > a ? "higher" : "lower";
  const amount = unit === "%" ? `${show(Math.abs(b - a))} percentage points` : `${show(Math.abs(b - a))} ${unit}`;
  const relative = a && unit !== "%" ? ` (${b > a ? "+" : "−"}${show(Math.abs(b - a) / a * 100)}%)` : "";
  return `${labels[1]} is ${amount} ${direction} than ${labels[0]}${relative}.`;
}
