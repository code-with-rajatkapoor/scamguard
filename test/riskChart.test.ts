// The risk score chart must always run from 0 to 100, so a score of 100 sits
// on the top line and a score of 0 sits on the bottom line. This test draws
// the chart and reads the numbers and the dot positions back.

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LineChart } from '../src/components/AnalyticsDashboard';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const labels = ['Dec 1', 'Dec 2', 'Dec 3'];
const values = [0, 42, 100];
const markup = renderToStaticMarkup(
  createElement(LineChart, {
    values,
    labels,
    color: '#EF4444',
    caption: 'Average score (0 to 100)',
    fixedMax: 100,
  }),
);

// Axis numbers: 0, 50 and 100.
const tickText = [...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1]);
for (const tick of ['0', '50', '100']) {
  check(`score axis shows ${tick}`, tickText.includes(tick), tickText);
}
check('score axis has no other numbers', tickText.filter((text) => /^\d+(\.\d+)?$/.test(text)).length === 3, tickText);

// Dot positions: 0 on the bottom line, 100 on the top line, 42 in the middle part.
const dots = [...markup.matchAll(/<circle[^>]*cx="([\d.]+)"[^>]*cy="([\d.]+)"/g)].map((match) => ({
  cx: Number(match[1]),
  cy: Number(match[2]),
}));
check('one dot per day', dots.length === values.length, dots.length);

const yOf = (tick: string) => {
  const line = [...markup.matchAll(/<line[^>]*y1="([\d.]+)"[^>]*y2="([\d.]+)"/g)][tickText.indexOf(tick)];
  return line ? Number(line[1]) : NaN;
};
const topLine = yOf('100');
const bottomLine = yOf('0');

check('score 0 sits on the bottom line', Math.abs(dots[0].cy - bottomLine) < 0.01, { cy: dots[0].cy, bottomLine });
check('score 100 sits on the top line', Math.abs(dots[2].cy - topLine) < 0.01, { cy: dots[2].cy, topLine });
check(
  'score 42 sits between the lines',
  dots[1].cy < bottomLine && dots[1].cy > topLine,
  { cy: dots[1].cy, topLine, bottomLine },
);

// A score above 100 must not draw outside the chart frame.
const high = renderToStaticMarkup(
  createElement(LineChart, { values: [140], labels: ['Dec 1'], color: '#EF4444', caption: 'Average score', fixedMax: 100 }),
);
const highDot = [...high.matchAll(/<circle[^>]*cy="([\d.]+)"/g)].map((match) => Number(match[1]))[0];
check('a score above 100 stays on the top line', Math.abs(highDot - topLine) < 0.01, { highDot, topLine });

// One day alone shows a dot and no line, so the chart never draws a flat top edge.
check('one day draws no line', !high.includes('<polyline'));

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
