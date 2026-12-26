// MY MISSIONS: the main screen. One big card per activity, with a clear "Do this next".
import { getPath } from '../api.js';
import { topBar, sparky, picture, esc, session } from '../ui.js';

export async function render(app) {
  const steps = await getPath();
  const next = steps.find(s => s.status === 'next');
  const done = steps.filter(s => s.status === 'done').length;
  const name = esc(session.user.firstName);

  // What Sparky says depends on how far the kid got
  let message;
  if (!next) message = `You did every mission, ${name}! Go to <b>My progress</b> to see your badges.`;
  else if (next.key === session.user.lastStep) message = `Welcome back, ${name}! Pick up where you left off: <b>${next.title}</b>.`;
  else if (done === 0) message = `Hi ${name}! Start with mission 1, the <b>Warm-up quiz</b>.`;
  else message = `Great job, ${name}! Next up: <b>${next.title}</b>.`;

  app.innerHTML = `
    ${topBar()}
    <main class="page">
      ${sparky(message)}
      ${next ? `<a class="btn btn-blue go-btn" href="#step/${next.key}">Start: ${next.title}</a>` : ''}
      <div class="row-between">
        <h1 class="page-title">My missions</h1>
        <div class="done-meter">
          <b>${done} of ${steps.length} done</b>
          <div class="bar"><div style="width:${Math.round(100 * done / steps.length)}%;background:#1F7A4D"></div></div>
        </div>
      </div>
      <div class="mission-grid">
        ${steps.map(missionCard).join('')}
      </div>
      <div class="row-between">
        <a class="nav-btn" href="#intro">How does this work?</a>
        <a class="nav-btn" href="#lessons">Extra practice quizzes</a>
      </div>
    </main>`;
}

// One activity card. Locked cards are not links, so they can't be opened yet.
// If public/images/missions/<key>.jpg exists (like missions/train.jpg), it shows at the top of the card.
function missionCard(s) {
  const button = {
    next:   `<span class="btn btn-blue">Start</span>`,
    open:   `<span class="btn btn-outline">Start</span>`,
    done:   `<span class="btn btn-sand">Play again</span>`,
    locked: `<span class="lock-note">Locked: ${s.lockedReason}</span>`
  }[s.status];
  const tag = s.status === 'done' ? `<span class="done-tag">✓ Done${s.total ? ` · ${s.score}/${s.total}` : ''}</span>`
    : s.status === 'next' ? `<span class="next-tag">Do this next</span>` : '';

  const inner = `
    ${picture(`missions/${s.key}.jpg`, '', 'mission-img')}
    <span class="mission-top"><span class="mission-num">${s.position}</span>${tag}</span>
    <b class="mission-title">${s.title}</b>
    <span class="mission-blurb">${s.blurb}</span>
    <span class="mission-foot"><span class="muted small">About ${s.minutes} min</span>${button}</span>`;

  return s.status === 'locked'
    ? `<div class="mission locked" aria-disabled="true">${inner}</div>`
    : `<a class="mission ${s.status}" href="#step/${s.key}">${inner}</a>`;
}
