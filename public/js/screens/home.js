// WELCOME: the first screen. New kids make a profile, returning kids log in with their username.
import { register, login, logout } from '../api.js';
import { icon, esc, go } from '../ui.js';

export function render(app) {
  showChoice(app);
}

// The logo and title, on top of every welcome step
function frame(inner) {
  return `
    <section class="home">
      <div>
        <span class="logo">${icon('logo', 54, '#fff', 1.7)}</span>
        <h1>SafeLearn AI Junior</h1>
        <p class="tagline">Where kids learn AI, safely</p>
      </div>
      ${inner}
      <a class="small muted" href="#admin">Admin</a>
    </section>`;
}

// Step 1: new or returning?
function showChoice(app) {
  app.innerHTML = frame(`
    <h2>Have you been here before?</h2>
    <div class="choice-cards">
      <button class="big-card" id="new" type="button">${icon('star', 44, '#2457D6', 2)}<b>I'm new</b><span>Make my profile</span></button>
      <button class="big-card" id="back" type="button">${icon('sparky', 44, '#1F7A4D', 2)}<b>I've been here before</b><span>Log in</span></button>
    </div>`);
  app.querySelector('#new').onclick = () => showRegister(app);
  app.querySelector('#back').onclick = () => showLogin(app);
}

// New kid: first and last name
function showRegister(app) {
  app.innerHTML = frame(`
    <form class="card form-card" id="form">
      <h2>Make my profile</h2>
      <label>My first name <input name="first" autocomplete="off" maxlength="20" required></label>
      <label>My last name <input name="last" autocomplete="off" maxlength="20" required></label>
      <p class="error-text" id="error" aria-live="polite"></p>
      <button class="btn btn-blue wide" type="submit">Make my profile</button>
      <button class="btn btn-outline wide" type="button" id="cancel">Go back</button>
    </form>`);
  const form = app.querySelector('#form');
  form.first.focus();
  app.querySelector('#cancel').onclick = () => showChoice(app);
  form.onsubmit = async e => {
    e.preventDefault();                     // stop the page from reloading
    try {
      const user = await register(form.first.value, form.last.value);
      showUsername(app, user);
    } catch (err) {
      app.querySelector('#error').textContent = err.message;
    }
  };
}

// Profile made: show the username they will need next time
function showUsername(app, user) {
  app.innerHTML = frame(`
    <div class="card form-card center">
      <h2>Your profile is ready, ${esc(user.firstName)}!</h2>
      <p class="big">Next time, log in with this username:</p>
      <p class="username">${esc(user.username)}</p>
      <p class="muted">Ask a grown-up to help you write it down.</p>
      <button class="btn btn-blue wide" id="next" type="button">Next</button>
    </div>`);
  app.querySelector('#next').onclick = () => go('intro');
}

// Returning kid: username only
function showLogin(app) {
  app.innerHTML = frame(`
    <form class="card form-card" id="form">
      <h2>Welcome back!</h2>
      <label>My username <input name="username" autocomplete="off" placeholder="first.last" required></label>
      <p class="muted small">It's your first name, a dot, then your last name. Like: maya.lee</p>
      <p class="error-text" id="error" aria-live="polite"></p>
      <button class="btn btn-blue wide" type="submit">Log in</button>
      <button class="btn btn-outline wide" type="button" id="cancel">Go back</button>
    </form>`);
  const form = app.querySelector('#form');
  form.username.focus();
  app.querySelector('#cancel').onclick = () => showChoice(app);
  form.onsubmit = async e => {
    e.preventDefault();
    try {
      const user = await login(form.username.value);
      showConfirm(app, user);
    } catch (err) {
      app.querySelector('#error').textContent = err.message;
    }
  };
}

// "Is this you?" so a kid who mistypes doesn't end up in someone else's profile
function showConfirm(app, user) {
  app.innerHTML = frame(`
    <div class="card form-card center">
      <h2>Are you ${esc(user.firstName)} ${esc(user.lastName)}?</h2>
      <button class="btn btn-green wide" id="yes" type="button">Yes, that's me</button>
      <button class="btn btn-outline wide" id="no" type="button">No, that's not me</button>
    </div>`);
  app.querySelector('#yes').onclick = () => go(user.introSeen ? 'path' : 'intro');
  app.querySelector('#no').onclick = async () => { await logout(); showLogin(app); };
}
