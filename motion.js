// Motion for index.html.
// The hidden start states live in site.css under html.motion. The inline script in <head>
// adds that class only when the visitor allows motion, and removes it again if this file
// never runs, so content is never left hidden.
window.motionReady = true;

const root = document.documentElement;
const COUNT_DURATION_MS = 1000;

// Shadow under the top bar once the page has scrolled. Not movement, so always on.
const topbar = document.querySelector('.topbar');
const updateTopbar = () => topbar.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', updateTopbar, { passive: true });
updateTopbar();

function onFirstView(elements, callback, threshold) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        callback(entry.target);
      });
    },
    { threshold, rootMargin: '0px 0px -40px 0px' }
  );
  elements.forEach((el) => observer.observe(el));
}

function setUpReveal() {
  document.querySelectorAll('[data-reveal-stagger]').forEach((group) => {
    [...group.children].forEach((child, i) => child.style.setProperty('--i', i));
  });
  const targets = document.querySelectorAll('[data-reveal], [data-reveal-stagger], [data-loop]');
  onFirstView(targets, (el) => el.classList.add('is-visible'), 0.1);
}

// "~80%", "151K", "2,215", "2.8×" -> prefix, number, suffix, decimals, thousands commas.
function parseNumber(text) {
  const match = text.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, digits, suffix] = match;
  return {
    prefix,
    suffix,
    value: Number(digits.replace(/,/g, '')),
    decimals: (digits.split('.')[1] || '').length,
    grouping: digits.includes(','),
  };
}

function formatNumber(n, spec) {
  const number = n.toLocaleString('en-US', {
    minimumFractionDigits: spec.decimals,
    maximumFractionDigits: spec.decimals,
    useGrouping: spec.grouping,
  });
  return spec.prefix + number + spec.suffix;
}

function countUp(shown, spec, finalText) {
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / COUNT_DURATION_MS, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    shown.textContent = t < 1 ? formatNumber(spec.value * eased, spec) : finalText;
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Screen readers get the final number at once; only the visible copy counts up.
function prepareCounter(el) {
  const finalText = el.textContent.trim();
  const spec = parseNumber(finalText);
  if (!spec) return null;
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  shown.textContent = formatNumber(0, spec);
  const spoken = document.createElement('span');
  spoken.className = 'sr-only';
  spoken.textContent = finalText;
  el.replaceChildren(shown, spoken);
  return () => countUp(shown, spec, finalText);
}

function setUpCounters() {
  const starters = new Map();
  document.querySelectorAll('[data-count]').forEach((el) => {
    const start = prepareCounter(el);
    if (start) starters.set(el, start);
    el.classList.add('is-ready');
  });
  onFirstView([...starters.keys()], (el) => starters.get(el)(), 0.6);
}

if (!('IntersectionObserver' in window)) {
  root.classList.remove('motion');
} else if (root.classList.contains('motion')) {
  setUpReveal();
  setUpCounters();
}
