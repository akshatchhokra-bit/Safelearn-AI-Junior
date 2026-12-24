// PARENT CORNER: what the child learned, talking points, and starting over.
import { getProgress, saveParentChecks, resetProgress } from '../api.js';
import { header, esc, session } from '../ui.js';

const QUESTIONS = [
  'Where did you spot AI today?',
  'How does AI learn? Can you teach me?',
  'What should we never tell a chatbot?'
];

export async function render(app) {
  const data = await getProgress();
  const checks = data.parentChecks;                            // which questions were talked about
  const name = esc(session.user.firstName);
  const done = data.steps.filter(s => s.doneAt);
  const next = data.steps.find(s => s.status === 'next');
  const later = data.steps.filter(s => !s.doneAt && s !== next);

  app.innerHTML = `
    ${header({ title: 'Parent Corner', badge: `For grown-ups · showing ${name}'s progress only` })}
    <main class="page parent-grid">
      <section>
        <h1 class="page-title">So far, ${name} learned…</h1>
        <p class="muted big">${done.length} of ${data.steps.length} steps done · about ${data.minutes} minutes total</p>
        <div class="three-cards">
          <div class="info-card green"><span class="label">DONE</span>
            <b>${done.length ? done.map(s => s.title).join(', ') : 'Nothing yet'}</b></div>
          <div class="info-card blue"><span class="label">UP NEXT</span>
            <b>${next ? next.title : 'All done!'}</b><span>${next ? `About ${next.minutes} minutes` : 'Every step finished'}</span></div>
          <div class="info-card sand"><span class="label">LATER</span>
            <b>${later.length ? later.length + ' more steps' : 'Nothing left'}</b><span>${[...new Set(later.map(s => s.levelName))].join(', ')}</span></div>
        </div>
        <div class="card">
          <h2>Dinner-table questions</h2>
          ${QUESTIONS.map((q, i) => `
            <button class="check-row ${checks.includes(i) ? 'on' : ''}" data-i="${i}" aria-pressed="${checks.includes(i)}" type="button">
              <span class="box">${checks.includes(i) ? '✓' : ''}</span>${q}
            </button>`).join('')}
        </div>
        <div class="card">
          <h2>Quiz results</h2>
          <p>Warm-up quiz: <b>${data.steps[0].doneAt ? data.pre.right + ' of ' + data.pre.total : 'not taken yet'}</b> ·
             Final quiz: <b>${data.steps.at(-1).doneAt ? data.post.right + ' of ' + data.post.total : 'not taken yet'}</b></p>
        </div>
      </section>
      <aside>
        <div class="card peach">
          <h2>Why talk about it?</h2>
          <p>Kids meet AI in apps, games and search every day. A short talk at home helps them know when to trust it and what never to share.</p>
        </div>
        <div class="card">
          <b>Home tips</b>
          <p>Use AI tools in a shared room. Many chatbots are for ages 13+. Agree on what never gets shared: name, address, school, photos.</p>
        </div>
        <div id="reset-area"><button class="btn btn-outline wide" id="reset" type="button">Start over (erase ${name}'s progress)</button></div>
      </aside>
    </main>`;

  // Tick a dinner-table question, and save it
  app.querySelectorAll('.check-row').forEach(row => {
    row.onclick = async () => {
      const i = Number(row.dataset.i);
      const list = checks.includes(i) ? checks.filter(n => n !== i) : [...checks, i];
      await saveParentChecks(list);
      render(app);
    };
  });


  // Erasing needs a second click, so it can't happen by accident
  app.querySelector('#reset').onclick = () => {
    app.querySelector('#reset-area').innerHTML = `
      <div class="verdict bad">
        <p><b>Erase ${name}'s answers, scores and badges?</b> The profile stays, and nobody else's work is touched.</p>
        <button class="btn btn-peach wide" id="yes" type="button">Yes, erase everything</button>
        <button class="btn btn-outline wide" id="no" type="button">Cancel</button>
      </div>`;
    app.querySelector('#yes').onclick = async () => { await resetProgress(); location.hash = 'path'; };
    app.querySelector('#no').onclick = () => render(app);
  };
}
