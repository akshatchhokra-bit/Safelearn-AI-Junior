// BE THE AI: the kid learns a pattern from labeled examples, then sorts new ones,
// exactly the way an AI learns. Blips are round, Zorps are spiky. Color is a trick!
import { finishStep } from '../api.js';
import { header, sparky, nextStepLink } from '../ui.js';

// Draws a little creature. shape: 'round' or 'spiky'
function creature(shape, color) {
  const body = shape === 'round'
    ? `<circle cx="40" cy="42" r="26" fill="${color}"/>`
    : `<polygon points="40,10 48,30 70,26 56,42 70,58 48,54 40,74 32,54 10,58 24,42 10,26 32,30" fill="${color}"/>`;
  return `<svg viewBox="0 0 80 84" width="88" height="92" aria-hidden="true">${body}<circle cx="33" cy="40" r="4" fill="#1B1E3C"/><circle cx="47" cy="40" r="4" fill="#1B1E3C"/></svg>`;
}

const EXAMPLES = [
  { shape: 'round', color: '#7FA7FF', label: 'Blip' },
  { shape: 'spiky', color: '#FFB98A', label: 'Zorp' },
  { shape: 'round', color: '#9ED3B5', label: 'Blip' },
  { shape: 'spiky', color: '#C9B6FF', label: 'Zorp' }
];

// New creatures to sort. Colors are mixed up on purpose: only the shape matters.
const TESTS = [
  { shape: 'round', color: '#FFB98A', answer: 'Blip' },
  { shape: 'spiky', color: '#7FA7FF', answer: 'Zorp' },
  { shape: 'spiky', color: '#9ED3B5', answer: 'Zorp' },
  { shape: 'round', color: '#C9B6FF', answer: 'Blip' }
];

export function render(app) {
  const answers = {}; // test index -> 'Blip' or 'Zorp'

  app.innerHTML = `
    ${header({ title: 'Level 1 · Be the AI', badge: '<span class="pill blue">Step 3 of 8</span>' })}
    <main class="page">
      <div id="sparky">${sparky('Now YOU are the AI! Study the examples, find the pattern, then sort the new creatures.')}</div>
      <h2>1. Learn from these examples</h2>
      <div class="creature-row">
        ${EXAMPLES.map(e => `<div class="creature-card">${creature(e.shape, e.color)}<b>${e.label}</b></div>`).join('')}
      </div>
      <h2>2. Sort the new creatures</h2>
      <div class="creature-row">
        ${TESTS.map((t, i) => `
          <div class="creature-card" id="test-${i}">
            ${creature(t.shape, t.color)}
            <div class="pair">
              <button class="mini" data-i="${i}" data-pick="Blip">Blip</button>
              <button class="mini" data-i="${i}" data-pick="Zorp">Zorp</button>
            </div>
            <span class="tile-tag"></span>
          </div>`).join('')}
      </div>
      <div class="row-between">
        <span class="muted" id="hint">Tip: look for what ALL the Blips have in common.</span>
        <span id="action"><button class="btn btn-blue" id="check">Check my sorting</button></span>
      </div>
      <p class="error-text" id="error" aria-live="polite"></p>
    </main>`;

  app.querySelectorAll('.mini').forEach(btn => {
    btn.onclick = () => {
      answers[btn.dataset.i] = btn.dataset.pick;
      app.querySelectorAll(`.mini[data-i="${btn.dataset.i}"]`).forEach(b => b.classList.toggle('on', b === btn));
      app.querySelector('#error').textContent = '';
    };
  });

  app.querySelector('#check').onclick = async () => {
    if (Object.keys(answers).length < TESTS.length) {
      app.querySelector('#error').textContent = 'Sort all 4 creatures first.';
      return;
    }
    let right = 0;
    TESTS.forEach((t, i) => {
      const ok = answers[i] === t.answer;
      if (ok) right++;
      const card = app.querySelector(`#test-${i}`);
      card.classList.add(ok ? 'good' : 'bad');
      card.querySelector('.tile-tag').textContent = ok ? 'Right!' : `It's a ${t.answer}`;
      card.querySelectorAll('.mini').forEach(b => (b.disabled = true));
    });
    const steps = await finishStep('beai', right, TESTS.length);
    app.querySelector('#sparky').innerHTML = sparky(`You sorted ${right} of ${TESTS.length}! Blips are round and Zorps are spiky. The colors were a trick. That's how AI learns: it finds patterns in examples.`);
    app.querySelector('#hint').textContent = 'Big idea: the examples you learn from decide what you get right.';
    app.querySelector('#action').innerHTML = nextStepLink(steps);
  };
}
