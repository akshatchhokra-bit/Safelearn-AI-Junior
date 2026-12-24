// HOW IT WORKS: shown once after a kid makes a profile, and any time from My missions.
import { markIntroSeen } from '../api.js';
import { topBar, sparky, icon, esc, session, go } from '../ui.js';

const PARTS = [
  { icon: 'pencil', color: '#2457D6', title: 'Warm-up quiz',  text: 'First, show what you already know.' },
  { icon: 'shapes', color: '#B4501C', title: '6 missions',    text: 'Play them in any order. Each one takes about 10 minutes.' },
  { icon: 'star',   color: '#1F7A4D', title: 'Final quiz',    text: 'See how much you grew, then sign your AI safety pledge.' }
];

export function render(app) {
  const user = session.user;
  app.innerHTML = `
    ${topBar()}
    <main class="page narrow">
      ${sparky(`Hi ${esc(user.firstName)}! I'm Sparky, a robot who is still learning. You'll help me learn, and learn about AI too. Here's how it works:`)}
      <ol class="how-steps">
        ${PARTS.map((p, i) => `
          <li class="how-step">
            <span class="how-num" style="background:${p.color}">${i + 1}</span>
            ${icon(p.icon, 40, p.color, 2)}
            <span><b>${p.title}</b><span>${p.text}</span></span>
          </li>`).join('')}
      </ol>
      <div class="card sand">
        <p><b>Your work saves by itself.</b> You can stop any time and come back later.</p>
        <p><b>Lost?</b> Tap <b>My missions</b> at the top to see every activity.</p>
        <p><b>Next time</b>, log in with your username: <b>${esc(user.username)}</b></p>
      </div>
      <button class="btn btn-blue wide start-btn" id="go" type="button">Let's go!</button>
    </main>`;

  app.querySelector('#go').onclick = async () => {
    await markIntroSeen();
    go('path');
  };
}
