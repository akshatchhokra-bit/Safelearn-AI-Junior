// MY MISSIONS: the main screen. One big card per activity, with a clear "Do this next".
import { getPath } from '../api.js';
import { topBar, icon, sparky, esc, session } from '../ui.js';

// A picture and color for each activity
const LOOK = {
  pre:       { icon: 'pencil', color: '#2457D6' },
  meetai:    { icon: 'eye',    color: '#2457D6' },
  beai:      { icon: 'shapes', color: '#2457D6' },
  train:     { icon: 'cat',    color: '#B4501C' },
  detective: { icon: 'search', color: '#B4501C' },
  trust:     { icon: 'check',  color: '#1F7A4D' },
  privacy:   { icon: 'shield', color: '#1F7A4D' },
  post:      { icon: 'star',   color: '#1F7A4D' }
};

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
      ${next ? `<a class="btn btn-blue go-btn" href="#step/${next.key}">${icon('star', 22, '#fff', 2)} Start: ${next.title}</a>` : ''}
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
        <a class="nav-btn" href="#intro">${icon('sparky', 20, 'currentColor', 2)} How does this work?</a>
        <a class="nav-btn" href="#lessons">${icon('pencil', 20, 'currentColor', 2)} Extra practice quizzes</a>
      </div>
    </main>`;
}

// One activity card. Locked cards are not links, so they can't be opened yet.
function missionCard(s) {
  const look = LOOK[s.key] || LOOK.pre;
  const button = {
    next:   `<span class="btn btn-blue">Start</span>`,
    open:   `<span class="btn btn-outline">Start</span>`,
    done:   `<span class="btn btn-sand">Play again</span>`,
    locked: `<span class="lock-note">${icon('lock', 18, 'currentColor', 2)} ${s.lockedReason}</span>`
  }[s.status];
  const corner = s.status === 'done'
    ? `<span class="done-tag">${icon('check', 16, '#fff', 3)} Done${s.total ? ` · ${s.score}/${s.total}` : ''}</span>`
    : s.status === 'next' ? `<span class="next-tag">Do this next</span>` : '';

  const inner = `
    ${corner}
    <span class="mission-top">
      <span class="mission-num" style="background:${look.color}">${s.position}</span>
      ${icon(look.icon, 40, look.color, 1.9)}
    </span>
    <b class="mission-title">${s.title}</b>
    <span class="mission-blurb">${s.blurb}</span>
    <span class="mission-foot"><span class="muted small">About ${s.minutes} min</span>${button}</span>`;

  return s.status === 'locked'
    ? `<div class="mission locked" aria-disabled="true">${inner}</div>`
    : `<a class="mission ${s.status}" href="#step/${s.key}">${inner}</a>`;
}
