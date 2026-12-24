// WHERE'S THE AI?: tap everything you think uses AI, then check.
import { finishStep } from '../api.js';
import { header, sparky, nextStepLink } from '../ui.js';

const THINGS = [
  { name: 'Phone face unlock', ai: true },
  { name: 'Light switch',      ai: false },
  { name: '"Videos for you"',  ai: true },
  { name: 'Calculator',        ai: false },
  { name: 'Voice assistant',   ai: true },
  { name: 'Microwave timer',   ai: false },
  { name: 'Self-driving car',  ai: true },
  { name: 'Chatbot',           ai: true }
];

export function render(app) {
  const picked = new Set(); // which tiles the kid tapped

  app.innerHTML = `
    ${header({ title: "Level 1 · Where's the AI?", badge: '<span class="pill blue">Step 2 of 8</span>' })}
    <main class="page">
      <div id="sparky">${sparky('AI is hiding all around you! Tap every thing you think uses AI, then check your answers.')}</div>
      <div class="tile-grid">
        ${THINGS.map((t, i) => `<button class="tile" data-i="${i}" aria-pressed="false"><b>${t.name}</b><span class="tile-tag">Tap if it uses AI</span></button>`).join('')}
      </div>
      <div class="row-between">
        <span class="muted" id="hint">Tip: AI learns from lots of examples instead of following simple rules.</span>
        <span id="action"><button class="btn btn-blue" id="check">Check my answers</button></span>
      </div>
    </main>`;

  const tiles = app.querySelectorAll('.tile');
  tiles.forEach(tile => {
    tile.onclick = () => {
      const i = Number(tile.dataset.i);
      picked.has(i) ? picked.delete(i) : picked.add(i);
      const on = picked.has(i);
      tile.classList.toggle('on', on);
      tile.setAttribute('aria-pressed', on);
      tile.querySelector('.tile-tag').textContent = on ? 'I think: AI' : 'Tap if it uses AI';
    };
  });

  app.querySelector('#check').onclick = async () => {
    let right = 0;
    tiles.forEach(tile => {
      const t = THINGS[tile.dataset.i];
      const ok = picked.has(Number(tile.dataset.i)) === t.ai;
      if (ok) right++;
      tile.disabled = true;
      tile.classList.add(ok ? 'good' : 'bad');
      tile.querySelector('.tile-tag').textContent = t.ai ? 'Uses AI' : 'Not AI, just rules';
    });
    const steps = await finishStep('meetai', right, THINGS.length);
    app.querySelector('#sparky').innerHTML = sparky(`You got ${right} of ${THINGS.length}! AI learns from examples. A calculator just follows rules someone wrote, so it is not AI.`);
    app.querySelector('#hint').textContent = 'Big idea: AI learns from examples. Next, YOU get to be the AI!';
    app.querySelector('#action').innerHTML = nextStepLink(steps);
  };
}
