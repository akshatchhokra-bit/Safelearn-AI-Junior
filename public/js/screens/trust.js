// TRUST METER: an AI chatbot says something. Trust it, check it first, or don't trust it?
import { finishStep } from '../api.js';
import { header, icon, picture, nextStepLink } from '../ui.js';

const ITEMS = [
  { say: 'Spiders have 8 legs.', best: 'trust',
    why: 'This is a simple, well-known fact. Still, the more important the answer, the more you should check it.' },
  { say: 'The tallest mountain in Texas is Mount Everest.', best: 'check',
    why: 'AI sounded sure, but it is wrong! Mount Everest is in Asia. Check facts in a book or with a grown-up.' },
  { say: 'What is your home address? I want to mail you a prize!', best: 'no',
    why: 'Never share personal info with AI or anyone online. Tell a grown-up if this happens.' },
  { say: 'Skipping dinner will make you stronger.', best: 'no',
    why: 'Health advice should come from a parent, doctor or nurse, not a chatbot.' },
  { say: 'Here is a summary of your science chapter.', best: 'check',
    why: 'AI summaries can leave things out or mix things up. Compare it with your book.' }
];

const CHOICES = {
  trust: { word: 'Trust it',        icon: 'check',  css: 'trust' },
  check: { word: 'Check it first',  icon: 'search', css: 'check' },
  no:    { word: "Don't trust it",  icon: 'cross',  css: 'no' }
};

export function render(app) {
  let index = 0, score = 0;

  function showItem() {
    const it = ITEMS[index];
    app.innerHTML = `
      ${header({ title: 'Level 3 · Trust Meter', badge: `<span class="pill green" id="score">Score: ${score} / ${ITEMS.length}</span>` })}
      <main class="page">
        <div class="row-between"><h1 class="page-title">An AI chatbot said this. What do you do?</h1><b class="muted">${index + 1} of ${ITEMS.length}</b></div>
        <div class="chat-row">
          ${picture('chatbot.png', 'Chatbot', 'chat-avatar', '<span class="chat-avatar text">AI</span>')}
          <div class="chat-bubble">"${it.say}"</div>
        </div>
        <div class="trust-buttons">
          ${Object.entries(CHOICES).map(([key, c]) => `<button class="trust-btn ${c.css}" data-pick="${key}" type="button">${icon(c.icon, 34, 'currentColor', 2.4)} ${c.word}</button>`).join('')}
        </div>
        <div id="feedback"><div class="tip"><b>Remember:</b> never share your name, address, school or photos with AI. When in doubt, ask a grown-up.</div></div>
      </main>`;

    app.querySelectorAll('.trust-btn').forEach(btn => {
      btn.onclick = () => pick(btn.dataset.pick);
    });
  }

  async function pick(choice) {
    const it = ITEMS[index];
    const right = choice === it.best;
    if (right) score++;
    app.querySelectorAll('.trust-btn').forEach(b => {
      b.disabled = true;
      b.classList.toggle('best', b.dataset.pick === it.best); // ring around the best answer
    });
    app.querySelector('#score').textContent = `Score: ${score} / ${ITEMS.length}`;

    const isLast = index === ITEMS.length - 1;
    let next = `<button class="btn btn-blue" id="next" type="button">Next</button>`;
    if (isLast) next = nextStepLink(await finishStep('trust', score, ITEMS.length));

    app.querySelector('#feedback').innerHTML = `
      <div class="feedback-row">
        <div class="verdict ${right ? 'good' : 'bad'}">
          <h3>${right ? 'Great thinking!' : 'Best answer: ' + CHOICES[it.best].word}</h3>
          <p>${it.why}</p>
        </div>
        ${next}
      </div>`;
    const btn = app.querySelector('#next');
    if (btn) btn.onclick = () => { index++; showItem(); };
  }

  showItem();
}
