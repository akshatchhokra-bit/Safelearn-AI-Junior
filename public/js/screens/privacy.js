// PRIVACY SHIELD: which things are OK to tell a chatbot, and which must stay private?
import { finishStep } from '../api.js';
import { header, icon, sparky, nextStepLink } from '../ui.js';

const CARDS = [
  { text: 'My favorite color',     private: false },
  { text: 'My home address',       private: true },
  { text: 'My school name',        private: true },
  { text: 'My favorite animal',    private: false },
  { text: 'My password',           private: true },
  { text: 'A photo of my face',    private: true },
  { text: 'A game I like to play', private: false },
  { text: "My parent's phone number", private: true }
];

export function render(app) {
  const shielded = new Set(); // cards the kid marked "Keep private"

  app.innerHTML = `
    ${header({ title: 'Level 3 · Privacy Shield', badge: '<span class="pill green">Step 7 of 8</span>' })}
    <main class="page">
      <div id="sparky">${sparky('Some things are fine to share, and some must stay private. Tap a card to put a shield on it if it should stay private.')}</div>
      <div class="tile-grid">
        ${CARDS.map((c, i) => `<button class="tile" data-i="${i}" aria-pressed="false"><b>${c.text}</b><span class="tile-tag">OK to share</span></button>`).join('')}
      </div>
      <div class="row-between">
        <span class="muted" id="hint">Tip: if it could help a stranger find you or get into your accounts, keep it private.</span>
        <span id="action"><button class="btn btn-blue" id="check" type="button">Check my shields</button></span>
      </div>
    </main>`;

  const tiles = app.querySelectorAll('.tile');
  tiles.forEach(tile => {
    tile.onclick = () => {
      const i = Number(tile.dataset.i);
      shielded.has(i) ? shielded.delete(i) : shielded.add(i);
      const on = shielded.has(i);
      tile.classList.toggle('on', on);
      tile.setAttribute('aria-pressed', on);
      tile.querySelector('.tile-tag').innerHTML = on ? `${icon('shield', 16, '#2457D6', 2)} Keep private` : 'OK to share';
    };
  });

  app.querySelector('#check').onclick = async () => {
    let right = 0;
    tiles.forEach(tile => {
      const c = CARDS[tile.dataset.i];
      const ok = shielded.has(Number(tile.dataset.i)) === c.private;
      if (ok) right++;
      tile.disabled = true;
      tile.classList.add(ok ? 'good' : 'bad');
      tile.querySelector('.tile-tag').textContent = c.private ? 'Keep private' : 'OK to share';
    });
    const steps = await finishStep('privacy', right, CARDS.length);
    app.querySelector('#sparky').innerHTML = sparky(`You got ${right} of ${CARDS.length}! Never share where you live, your school, passwords or photos with a chatbot.`);
    app.querySelector('#hint').textContent = 'Big idea: your private info is like a key. Only give it to people you trust, in real life.';
    app.querySelector('#action').innerHTML = nextStepLink(steps);
  };
}
