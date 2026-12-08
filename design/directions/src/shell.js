// Shell behaviour. BOARD (src/palette.json) and rt are in scope. Palette chips
// and Tailwind tokens for each direction, a bar on every browser frame that
// resizes it, a live status bar and island on every phone, Replay.
const SIGNAL = '<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor"/><rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor"/><rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor"/></svg>';
const WIFI = '<svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true"><path d="M8 11.4 5.5 8.9a3.5 3.5 0 0 1 5 0Z" fill="currentColor"/><path d="M3.3 6.7a6.6 6.6 0 0 1 9.4 0" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M1 4.3a9.9 9.9 0 0 1 14 0" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>';
const BATTERY = '<svg width="27" height="13" viewBox="0 0 27 13" aria-hidden="true"><rect x="0.5" y="0.5" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".45"/><rect x="2.5" y="2.5" width="16" height="8" rx="2" fill="currentColor"/><path d="M24.5 4.5v4a2 2 0 0 0 0-4Z" fill="currentColor" opacity=".5"/></svg>';

const copyText = (text, done) => {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else done();
  } catch (_) { done(); }
};

document.querySelectorAll('.dir').forEach((dir) => {
  const key = ['d1', 'd2', 'd3'].find((k) => dir.classList.contains(k));
  const data = key ? BOARD[key] : null;
  if (!data) return;

  const pal = dir.querySelector('.dir-pal');
  if (pal) {
    data.colors.forEach((c) => {
      const chip = rt.el('button', { class: 'chip', type: 'button', title: `Copy ${c.hex}` },
        `<span class="chip-sw" style="background:var(--c-${c.name})"></span><span class="chip-n">${c.name}</span><span class="chip-x">${c.hex}</span><span class="chip-r">${c.role}</span>`);
      const hexEl = chip.querySelector('.chip-x');
      chip.addEventListener('click', () => copyText(c.hex, () => {
        hexEl.textContent = 'copied';
        setTimeout(() => { hexEl.textContent = c.hex; }, 1100);
      }));
      pal.appendChild(chip);
    });
  }

  const tok = dir.querySelector('.dir-tokens');
  if (tok) {
    const lines = ['@import "tailwindcss";', '', '@theme {', '  --color-*: initial;'];
    data.colors.forEach((c) => lines.push(`  --color-${c.name}: ${c.hex};`));
    lines.push('');
    Object.entries(data.fontStacks).forEach(([k, v]) => lines.push(`  --font-${k}: ${v};`));
    lines.push('}');
    const css = lines.join('\n');
    const details = rt.el('details', { class: 'tok' },
      `<summary>Tailwind CSS v4 tokens for ${data.name}</summary><div class="tok-body"><pre><code></code></pre><button class="tok-copy" type="button">${rt.icon('copy')}<span>Copy</span></button></div>`);
    details.querySelector('code').textContent = css;
    const label = details.querySelector('.tok-copy span');
    details.querySelector('.tok-copy').addEventListener('click', () => copyText(css, () => {
      label.textContent = 'Copied';
      setTimeout(() => { label.textContent = 'Copy'; }, 1100);
    }));
    tok.appendChild(details);
  }
});

document.querySelectorAll('.site').forEach((site) => {
  const screen = site.querySelector('.site-screen');
  if (!screen) return;
  const bar = rt.el('div', { class: 'site-bar' },
    '<span class="site-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="site-tab">Lina’s Tour · Acasă</span><span class="site-w" role="group" aria-label="Frame width"></span><span class="site-px" aria-hidden="true"></span>');
  site.insertBefore(bar, screen);
  const group = bar.querySelector('.site-w');
  const px = bar.querySelector('.site-px');
  const buttons = [['Desktop', ''], ['Tablet', '820px'], ['Phone', '390px']].map(([label, width], i) => {
    const b = rt.el('button', { type: 'button', 'aria-pressed': String(i === 0) }, label);
    b.addEventListener('click', () => {
      site.style.maxWidth = width;
      buttons.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    });
    group.appendChild(b);
    return b;
  });
  new ResizeObserver(() => { px.textContent = `${Math.round(screen.getBoundingClientRect().width)} px`; }).observe(screen);
});

const statusBars = Array.from(document.querySelectorAll('.phone-status'));
statusBars.forEach((bar) => {
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = `<span class="ps-time">${rt.clockText()}</span><span class="ps-icons">${SIGNAL}${WIFI}${BATTERY}</span>`;
});
setInterval(() => {
  const t = rt.clockText();
  statusBars.forEach((bar) => { const s = bar.querySelector('.ps-time'); if (s && s.textContent !== t) s.textContent = t; });
}, 15000);

document.querySelectorAll('.phone-screen').forEach((screen) => {
  if (!screen.querySelector('.phone-island')) screen.appendChild(rt.el('div', { class: 'phone-island', 'aria-hidden': 'true' }));
});

document.querySelectorAll('.replay').forEach((btn) => {
  btn.addEventListener('click', () => {
    const dir = btn.closest('.dir');
    if (dir) dir.dispatchEvent(new CustomEvent('ws:replay'));
  });
});
