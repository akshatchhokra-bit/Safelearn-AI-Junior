// ROUTER: reads the address after # and shows the matching screen.
// Nobody logged in -> the welcome screen. First visit -> "How it works" first.
import { sparky, session, go, images } from './ui.js';
import { getMe, logout, startStep, getImages } from './api.js';

import * as home      from './screens/home.js';
import * as intro     from './screens/intro.js';
import * as path      from './screens/path.js';
import * as quiz      from './screens/quiz.js';
import * as meetai    from './screens/meetai.js';
import * as beai      from './screens/beai.js';
import * as train     from './screens/train.js';
import * as detective from './screens/detective.js';
import * as trust     from './screens/trust.js';
import * as privacy   from './screens/privacy.js';
import * as progress  from './screens/progress.js';
import * as parent    from './screens/parent.js';
import * as lessons   from './screens/lessons.js';
import * as admin     from './screens/admin.js';

const app = document.getElementById('app');

// Which screen draws each activity (#step/<key>)
const stepScreens = { pre: quiz, post: quiz, meetai, beai, train, detective, trust, privacy };

// Asks the server who is logged in. null = nobody.
async function whoIsLoggedIn() {
  try {
    return await getMe();
  } catch (err) {
    if (err.status === 401) return null;
    throw err;
  }
}

// Which screen draws each address
async function pickScreen(name, id) {
  if (name === 'admin') return [admin];             // the admin page has its own password

  session.user = await whoIsLoggedIn();
  if (!session.user) return [home];                 // not logged in: welcome screen
  if (!session.user.introSeen || name === 'intro') return [intro];

  if (name === 'step' && stepScreens[id]) {
    try {
      await startStep(id);                          // remembers what the kid opened, for "pick up where you left off"
    } catch (err) {
      if (err.status === 403) return [path];        // still locked: back to My missions
      throw err;
    }
    return [stepScreens[id], id];
  }
  if (name === 'progress') return [progress];
  if (name === 'parent')   return [parent];
  if (name === 'lessons')  return [lessons, id];    // #lessons or #lessons/2
  return [path];                                    // everything else: My missions
}

async function route() {
  const [name, id] = location.hash.replace('#', '').split('/');   // "#step/train" -> ["step", "train"]
  try {
    const [screen, screenId] = await pickScreen(name, id);
    await screen.render(app, screenId);
  } catch (err) {
    console.error(err);
    app.innerHTML = `<main class="page">${sparky("Oops! I couldn't reach the server. Is it running? (" + err.message + ')')}</main>`;
  }
  window.scrollTo(0, 0);
}

// Every "Log out" button on every screen
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-logout]')) return;
  await logout();
  go('welcome');
});

// Find out which pictures exist, then draw the first screen
async function start() {
  try { (await getImages()).forEach(file => images.add(file)); } catch { /* no pictures: plain look */ }
  window.addEventListener('hashchange', route);
  route();
}
start();
