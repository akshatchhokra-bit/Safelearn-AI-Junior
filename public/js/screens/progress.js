// MY PROGRESS: before vs after quiz scores, badges, the next mission, and the pledge.
import { getProgress, signPledge } from '../api.js';
import { header, icon, picture } from '../ui.js';

// One badge per activity, earned by finishing that step
const BADGES = [
  { step: 'meetai',    name: 'AI Spotter',    color: '#2457D6', bg: '#E8EEFF', icon: 'eye' },
  { step: 'train',     name: 'Bot Builder',   color: '#2457D6', bg: '#E8EEFF', icon: 'sparky' },
  { step: 'detective', name: 'Bug Detective', color: '#B4501C', bg: '#FFF1E6', icon: 'search' },
  { step: 'trust',     name: 'Trust Pro',     color: '#1F7A4D', bg: '#E6F4EC', icon: 'check' },
  { step: 'privacy',   name: 'Privacy Hero',  color: '#1F7A4D', bg: '#E6F4EC', icon: 'shield' }
];

export async function render(app) {
  const data = await getProgress();
  const step = key => data.steps.find(s => s.key === key);
  const preDone = !!step('pre').doneAt, postDone = !!step('post').doneAt;
  const gain = data.post.right - data.pre.right;

  app.innerHTML = `
    ${header({ title: 'My Progress' })}
    <main class="page progress-grid">
      <section>
        <h1 class="page-title">${postDone ? 'Look how much you learned!' : 'Your progress so far'}</h1>
        <div class="card">
          <div class="row-between"><b>AI Smarts Quiz</b><span class="muted small">${data.pre.total} questions</span></div>
          ${bar('Before missions', preDone ? data.pre.right : null, data.pre.total, '#A9B4D0')}
          ${bar('After missions',  postDone ? data.post.right : null, data.post.total, '#2457D6')}
          <p class="total">${postDone && preDone
            ? (gain > 0 ? `+${gain} points. Way to go!` : 'You kept your score. Try the missions again to grow it!')
            : preDone ? 'Finish the missions, then take the final quiz to see how much you grew.' : 'Start with the warm-up quiz in My missions.'}</p>
        </div>
        <div class="badges">
          ${BADGES.map(b => badge(b, step(b.step))).join('')}
        </div>
      </section>
      <aside>
        <div class="card">
          <span class="pick-label">PICKED JUST FOR YOU</span>
          <h2 class="pick-title">${data.pick.reason === 'done' ? data.pick.title : 'Next: ' + data.pick.title}</h2>
          <p>${data.pick.message}</p>
          ${data.pick.key ? `<a class="btn btn-blue wide" href="#step/${data.pick.key}">${data.pick.reason === 'practice' ? 'Practice now' : 'Start now'}</a>` : ''}
        </div>
        <div class="card sand">
          <b>My AI safety pledge</b>
          <p>I will keep my info private, check what AI tells me, and ask a grown-up when something feels wrong.</p>
          <button class="btn btn-outline wide" id="pledge" type="button" ${data.pledgeSignedAt ? 'disabled' : ''}>
            ${data.pledgeSignedAt ? 'Pledge signed on ' + new Date(data.pledgeSignedAt).toLocaleDateString() : 'Sign my pledge'}
          </button>
        </div>
      </aside>
    </main>`;

  app.querySelector('#pledge').onclick = async () => { await signPledge(); render(app); };
}

// One score bar. right = null means "not taken yet"
function bar(label, right, total, color) {
  const pct = right === null || !total ? 0 : Math.round((100 * right) / total);
  return `
    <div class="bar-row">
      <span class="bar-label">${label}</span>
      <div class="bar" role="img" aria-label="${right === null ? 'not taken yet' : right + ' of ' + total}"><div style="width:${pct}%;background:${color}"></div></div>
      <span class="bar-num">${right === null ? '-' : right + '/' + total}</span>
    </div>`;
}

function badge(b, step) {
  const earned = !!(step && step.doneAt);
  const detail = !earned ? `Finish ${step.title} to earn`
    : b.step === 'detective' ? `Judged ${step.score} of ${step.total} cases`
    : b.step === 'train' ? `Trained Sparky on ${step.score} pictures`
    : `Finished ${step.title}`;
  return `
    <div class="badge ${earned ? '' : 'locked'}" style="background:${b.bg}">
      ${picture(`badges/${b.step}.png`, '', 'badge-img', icon(b.icon, 40, b.color, 1.7))}
      <b>${b.name}</b>
      <span>${detail}</span>
    </div>`;
}
