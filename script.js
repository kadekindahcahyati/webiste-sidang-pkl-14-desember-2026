const slides = [...document.querySelectorAll('.slide')];
const chapters = [...document.querySelectorAll('.chapters button')];
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const last = slides.length - 1;
let current = -1;

// Urutan stagger dan fallback jika gambar belum ada
slides.forEach(s => s.querySelectorAll('[data-a],[data-r]').forEach((el, i) => el.style.setProperty('--i', i)));
document.querySelectorAll('figure img, .logo img').forEach(img => {
  img.addEventListener('error', () => img.remove());
  if (img.complete && !img.naturalWidth) img.remove();
});

function go(target) {
  const n = Math.max(0, Math.min(last, target));
  if (n === current) return;
  const from = slides[current], to = slides[n];
  const dir = n > current ? 1 : -1;

  // Batalkan transisi yang masih berjalan agar klik cepat tetap mulus
  slides.forEach(s => {
    s.getAnimations().forEach(a => a.cancel());
    s.classList.remove('leaving');
  });

  if (from) {
    from.classList.remove('active');
    from.classList.add('seen'); // animasi konten hanya diputar sekali
  }
  to.classList.add('active');
  to.scrollTop = 0;

  if (from && !reduced.matches) {
    from.classList.add('leaving');
    const newChapter = from.dataset.ch !== to.dataset.ch;
    const timing = { duration: newChapter ? 700 : 550, easing: EASE };

    // Ganti chapter: tirai penuh. Dalam chapter: geser horizontal.
    const enter = newChapter
      ? [{ clipPath: dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', transform: `translateX(${dir * 8}%)` },
         { clipPath: 'inset(0 0 0 0)', transform: 'none' }]
      : [{ opacity: 0, transform: `translateX(${dir * 72}px)` }, { opacity: 1, transform: 'none' }];
    const exit = newChapter
      ? [{ transform: 'none', opacity: 1 }, { transform: `translateX(${dir * -18}%) scale(.94)`, opacity: .3 }]
      : [{ transform: 'none', opacity: 1 }, { transform: `translateX(${dir * -48}px) scale(.98)`, opacity: 0 }];

    to.animate(enter, timing);
    from.animate(exit, { ...timing, fill: 'forwards' }).onfinish = e => {
      from.classList.remove('leaving');
      e.target.cancel();
    };
  }

  current = n;
  updateUI();
}

function updateUI() {
  const ch = Number(slides[current].dataset.ch);
  chapters.forEach((b, i) => b.setAttribute('aria-current', i === ch));
  $('num').textContent = `${current + 1} / ${slides.length}`;
  $('num').dataset.name = chapters[ch].textContent;
  $('bar').style.transform = `scaleX(${(current + 1) / slides.length})`;
  $('home').disabled = $('prev').disabled = current === 0;
  $('next').disabled = $('end').disabled = current === last;
  document.body.classList.toggle('dark', slides[current].classList.contains('dark'));
  history.replaceState(null, '', `#${current + 1}`);
}

$('home').onclick = () => go(0);
$('prev').onclick = () => go(current - 1);
$('next').onclick = () => go(current + 1);
$('end').onclick = () => go(last);
chapters.forEach((b, i) => b.onclick = () => go(slides.findIndex(s => Number(s.dataset.ch) === i)));

// PageUp/PageDown dipakai oleh kebanyakan remote presentasi
const keys = {
  ArrowLeft: () => go(current - 1), PageUp: () => go(current - 1),
  ArrowRight: () => go(current + 1), PageDown: () => go(current + 1),
  Home: () => go(0), End: () => go(last)
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !keys[e.key]) return;
  e.preventDefault();
  keys[e.key]();
});

// Geser di layar sentuh
let x = 0, y = 0;
$('deck').addEventListener('touchstart', e => ({ clientX: x, clientY: y } = e.touches[0]), { passive: true });
$('deck').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current - Math.sign(dx));
}, { passive: true });

go((parseInt(location.hash.slice(1), 10) || 1) - 1);
