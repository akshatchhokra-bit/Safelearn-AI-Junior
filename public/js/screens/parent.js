// PARENT CORNER: what the child learned, and questions to talk about at home.
import { getProgress } from '../api.js';
import { header, esc, session } from '../ui.js';

const QUESTIONS = [
  'Where did you spot AI today?',
  'How does AI learn? Can you teach me?',
  'What should we never tell a chatbot?'
];

export async function render(app) {
  const data = await getProgress();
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
          <p class="muted">Ask ${name} these to talk about what they learned.</p>
          <ol class="talk-list">${QUESTIONS.map(q => `<li>${q}</li>`).join('')}</ol>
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
      </aside>
    </main>`;
}
