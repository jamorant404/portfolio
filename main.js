const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* pil geser untuk nav dan tab */
function glide(box, el) {
  const g = $('.glider', box);
  g.style.width = el.offsetWidth + 'px';
  g.style.height = el.offsetHeight + 'px';
  g.style.transform = `translate(${el.offsetLeft}px,${el.offsetTop}px)`;
}

/* header */
const header = $('header'), burger = $('.burger'), pills = $('.pills');
const onScroll = () => header.classList.toggle('solid', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

function setMenu(open) {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
}
burger.addEventListener('click', () => setMenu(!header.classList.contains('open')));
$$('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); burger.focus(); }
});
document.addEventListener('click', e => { if (!header.contains(e.target)) setMenu(false); });

const links = $$('a', pills);
function setActive(id) {
  links.forEach(a => {
    const on = a.hash === '#' + id;
    a.classList.toggle('on', on);
    if (on) { a.setAttribute('aria-current', 'true'); glide(pills, a); } else a.removeAttribute('aria-current');
  });
}
const spy = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setActive(e.target.id)), { rootMargin: '-45% 0px -54%' });
links.forEach(a => spy.observe($(a.hash)));
setActive('beranda');

/* tab map */
const tabs = $('.tabs'), tabBtns = $$('[role=tab]', tabs);
function pick(i, focus) {
  tabBtns.forEach((b, n) => {
    b.setAttribute('aria-selected', n === i);
    b.tabIndex = n === i ? 0 : -1;
    $('#p' + n).classList.toggle('on', n === i);
  });
  glide(tabs, tabBtns[i]);
  if (focus) tabBtns[i].focus();
}
tabBtns.forEach((b, i) => {
  b.addEventListener('click', () => pick(i));
  b.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); pick((i + d + tabBtns.length) % tabBtns.length, true); }
  });
});
pick(0);

/* ukuran berubah atau font selesai dimuat: posisikan ulang pil */
const reglide = () => {
  const on = $('.on', pills);
  if (on) glide(pills, on);
  glide(tabs, $('[aria-selected=true]', tabs));
};
new ResizeObserver(reglide).observe(tabs);
addEventListener('resize', reglide);
document.fonts.ready.then(reglide);

/* muncul saat digulir */
const seen = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}), { rootMargin: '0px 0px -6%' });
$$('.rv').forEach(el => seen.observe(el));

/* angka hero */
if (!still) $$('[data-n]').forEach(el => {
  const n = +el.dataset.n, t0 = performance.now() + 350;
  el.style.minWidth = el.offsetWidth + 'px';
  (function tick(t) {
    const p = Math.min(1, Math.max(0, (t - t0) / 1400));
    el.textContent = Math.round(n * (1 - (1 - p) ** 4)) + el.dataset.s;
    if (p < 1) requestAnimationFrame(tick);
  })(performance.now());
});

/* canvas: hanya berjalan saat terlihat di layar */
function scene(canvas, setup, draw) {
  const c = canvas.getContext('2d');
  let w = 0, h = 0, raf = 0, visible = false;
  const frame = t => { c.clearRect(0, 0, w, h); draw(c, w, h, t); };
  const loop = t => { frame(t); raf = requestAnimationFrame(loop); };
  new ResizeObserver(() => {
    if (canvas.clientWidth === w && canvas.clientHeight === h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    setup(w, h);
    frame(performance.now());
  }).observe(canvas);
  if (!still) new IntersectionObserver(([e]) => {
    if (e.isIntersecting === visible) return;
    visible = e.isIntersecting;
    if (visible) raf = requestAnimationFrame(loop); else cancelAnimationFrame(raf);
  }).observe(canvas);
}

let stars = [];
scene($('#stars'), (w, h) => {
  stars = Array.from({ length: Math.min(130, w * h / 9000) }, () => ({
    x: Math.random() * w, y: Math.random() * h, r: Math.random() ** 3 * 1.3 + .4,
    p: Math.random() * 6.28, s: Math.random() * .0012 + .0004, gold: Math.random() < .3,
  }));
}, (c, w, h, t) => {
  for (const s of stars) {
    c.globalAlpha = .2 + .6 * (.5 + .5 * Math.sin(t * s.s + s.p));
    c.fillStyle = s.gold ? '#ecd09c' : '#fff';
    const x = (s.x + t * .0025 * s.r) % w;
    c.beginPath(); c.arc(x, s.y, s.r, 0, 6.29); c.fill();
  }
  /* bintang jatuh tiap 9 detik */
  const k = (t % 9000) / 900;
  if (!still && k < 1) {
    const n = Math.floor(t / 9000), x = w * (.15 + .6 * (n * .37 % 1)) + k * 260, y = h * (.08 + .2 * (n * .61 % 1)) + k * 90;
    const g = c.createLinearGradient(x, y, x - 90, y - 31);
    g.addColorStop(0, '#fff'); g.addColorStop(1, 'transparent');
    c.globalAlpha = Math.sin(k * Math.PI) * .8; c.strokeStyle = g; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 90, y - 31); c.stroke();
  }
  c.globalAlpha = 1;
});

/* medan titik dengan tiga puncak, tinggi mengikuti jumlah kunjungan */
const dots = [];
const peaks = [[-.05, .05, 1.08], [-.62, -.2, .75], [.58, -.12, .6]];
for (let i = 0; i <= 78; i++) for (let j = 0; j <= 46; j++) {
  const x = i / 39 - 1, z = j / 23 - 1;
  let y = .035 * Math.sin(x * 9 + z * 5) + .03 * Math.sin(z * 13 - x * 4);
  for (const [a, b, m] of peaks) y += m * Math.exp(-Math.hypot(x - a, z - b) * 4.6);
  dots.push([x * 1.5, y, z]);
}
scene($('#terrain'), () => {}, (c, w, h, t) => {
  const a = Math.sin(t * .00018) * .5, sin = Math.sin(a), cos = Math.cos(a), k = Math.max(w * .46, 210);
  for (const [x, y, z] of dots) {
    const rx = x * cos - z * sin, rz = x * sin + z * cos, d = 2.6 / (2.9 + rz);
    const sx = w / 2 + rx * k * d, sy = h * .8 - y * h * .74 * d - rz * h * .2 * d;
    if (sx < 0 || sx > w) continue;
    c.globalAlpha = Math.min(1, (.16 + y * .95) * d);
    c.fillStyle = y > .42 ? '#ecd09c' : '#fff';
    c.fillRect(sx, sy, 1.5, 1.5);
  }
  c.globalAlpha = 1;
});
