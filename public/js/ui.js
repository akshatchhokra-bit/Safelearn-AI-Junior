// UI: small pieces every screen shares. Sparky, the top bar, headers, icons.

// Who is logged in. main.js fills this in before drawing any screen.
export const session = { user: null };

// Goes to a screen. If we're already on it, draws it again.
export function go(hash) {
  if (location.hash === '#' + hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}

// The picture files in public/images. main.js fills this in once, when the app starts.
export const images = new Set();

// Shows public/images/<file> if that file exists. If not, shows the fallback (or nothing).
export function picture(file, alt, cls = '', fallback = '') {
  return images.has(file) ? `<img class="${cls}" src="/images/${file}" alt="${alt}">` : fallback;
}

// Makes text safe to put inside HTML (so a name like <b> shows as text, not as code)
export function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// ---------- Icons (simple line drawings) ----------
export const icons = {
  logo:   '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><circle cx="9.5" cy="11" r="1"/><circle cx="14.5" cy="11" r="1"/><path d="M9.5 14.5c1.5 1 3.5 1 5 0"/>',
  sparky: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="12.5" r="1.3"/><circle cx="15" cy="12.5" r="1.3"/><path d="M9.5 16h5"/>',
  back:   '<path d="M15 6l-6 6 6 6"/>',
  lock:   '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check:  '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  cross:  '<path d="M7 7l10 10M17 7L7 17"/>',
  shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-4.5"/>',
  eye:    '<circle cx="12" cy="12" r="3"/><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/>',
  cat:    '<path d="M5 5l3 4M19 5l-3 4"/><path d="M5 5v8a7 7 0 0 0 14 0V5"/><circle cx="9.5" cy="12" r="0.8"/><circle cx="14.5" cy="12" r="0.8"/><path d="M11 15h2l-1 1z"/>',
  pencil: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  star:   '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  shapes: '<circle cx="8" cy="8" r="4"/><path d="M16 4l4 7h-8z"/><rect x="12" y="14" width="7" height="7" rx="1"/><path d="M4 16l4 4M8 16l-4 4"/>',
  home:   '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  dog:    '<path d="M7 5C4 5 3 9 4 12l3-1"/><path d="M17 5c3 0 4 4 3 7l-3-1"/><path d="M7 7h10v6a5 5 0 0 1-10 0z"/><circle cx="10" cy="11" r="0.8"/><circle cx="14" cy="11" r="0.8"/><path d="M11 14h2l-1 1.2z"/>'
};

// Draws an icon. size in pixels, color is the line color.
export function icon(name, size = 24, color = 'currentColor', width = 1.8) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

// ---------- Sparky's speech banner ----------
// Uses images/sparky.png as Sparky's face when it exists
export function sparky(text) {
  return `
    <div class="sparky">
      ${picture('sparky.png', 'Sparky', 'sparky-face')}
      <p class="sparky-text">${text}</p>
    </div>`;
}

// ---------- Top bar: the same on every kid screen, so it's always clear where to go ----------
const NAV = [
  { href: '#path',     label: 'My missions' },
  { href: '#progress', label: 'My progress' },
  { href: '#lessons',  label: 'Practice' },
  { href: '#parent',   label: 'Parent Corner' }
];

export function topBar() {
  const here = '#' + (location.hash.replace('#', '').split('/')[0] || 'path');
  const name = session.user ? esc(session.user.firstName) : '';
  return `
    <header class="topbar">
      <a class="brand" href="#path">${picture('logo.png', '', 'logo small')} SafeLearn</a>
      <nav class="topnav">
        ${NAV.map(n => `<a class="nav-btn ${n.href === here ? 'here' : ''}" href="${n.href}">${n.label}</a>`).join('')}
      </nav>
      <span class="who">Hi, ${name}! <button class="link-btn" type="button" data-logout>Log out</button></span>
    </header>`;
}

// ---------- Screen header: top bar, then a "back" button, the title, and a badge ----------
export function header({ back = '#path', backLabel = 'My missions', title, badge = '' }) {
  return `
    ${topBar()}
    <div class="screen-head">
      <a class="back-link" href="${back}">← ${backLabel}</a>
      <span class="screen-title">${title}</span>
      <span class="head-badge">${badge}</span>
    </div>`;
}

// ---------- After an activity is finished: what to do next ----------
export function nextStepLink(steps, label = 'Next') {
  const next = steps.find(s => s.status === 'next');
  const back = `<a class="btn btn-outline" href="#path">Back to my missions</a>`;
  const first = next
    ? `<a class="btn btn-peach" href="#step/${next.key}">${label}: ${next.title}</a>`
    : `<a class="btn btn-green" href="#progress">See my progress</a>`;
  return `<span class="next-links">${first}${back}</span>`;
}
