const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const pad = n => String(n).padStart(2, '0');
const now = new Date(), TODAY = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
const mins = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const clock = m => ((Math.floor(m / 60) + 11) % 12 + 1) + ':' + pad(m % 60), ampm = m => m < 720 ? ' AM' : ' PM';
const ALL = [...DATES].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([id, s, e, place, addr, what, chapter]) => {
  const d = new Date(id + 'T12:00'), f = o => d.toLocaleDateString('en-US', o), k = id.replace(/-/g, ''), c = { id, place, addr, what, chapter, up: id >= TODAY,
    day: f({ weekday: 'long' }), md: f({ month: 'long', day: 'numeric' }), year: id.slice(0, 4) };
  if (addr) c.map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place + ', ' + addr);
  if (s) {
    const a = mins(s), z = mins(e), t = m => k + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00';
    c.arrive = clock(a - 30) + ampm(a - 30); c.time = clock(a) + ' to ' + clock(z) + ampm(z);
    c.cal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Concerto at ' + place) + '&dates=' + t(a - 30) + '/' + t(z) + '&ctz=America/New_York&location=' + encodeURIComponent(place + ', ' + addr) + '&details=' + encodeURIComponent('Players arrive ' + c.arrive + '. The concert is ' + c.time + '. Wear black.');
  }
  return c;
});
const UP = ALL.filter(c => c.up), PAST = ALL.filter(c => !c.up).reverse();
const row = c => `<li class="rv"><p class="when"><b>${c.md}</b>${c.day}${c.up ? '' : ', ' + c.year}</p><div><h3>${c.place}</h3>${c.what ? `<p>${c.what}</p>` : ''}${c.addr ? `<p><a href="${c.map}">${c.addr}</a></p>` : ''}</div><p class="hrs">${c.up && c.arrive ? `<b>Arrive ${c.arrive}</b>Concert ${c.time}` : c.up ? 'Time to come' : '<b>Played</b>'}</p>${c.up && c.cal ? `<p><a class="btn line" href="${c.cal}" aria-label="Add ${c.md} at ${c.place} to Google Calendar">Add to calendar</a></p>` : ''}</li>`;
const list = a => '<ul class="dates">' + a.map(row).join('') + '</ul>';

$$('[data-dates]').forEach(b => { const a = b.dataset.dates === 'past' ? PAST : UP; b.innerHTML = a.length ? list(a) : '<p>New dates are on the way.</p>'; });
$$('[data-chapter]').forEach(b => { const a = ALL.filter(c => c.chapter === b.dataset.chapter), u = a.filter(c => c.up), p = a.filter(c => !c.up).reverse(); if (a.length) b.innerHTML = u.concat(p).map(c => `<p class="one"><b>${c.md}, ${c.year}</b>${c.up ? 'Coming up' + (c.arrive ? '. Players arrive ' + c.arrive : '') : 'Played'}${c.place !== c.chapter ? '<br>' + c.place : ''}</p>`).join(''); });

// Next concert panel
const nx = $('#next');
if (nx && UP.length) { const c = UP[0]; nx.innerHTML = `<div><h2>Next concert</h2><p class="nd">${c.day},<br>${c.md}</p><p class="np"><strong>${c.place}</strong>${c.arrive ? `<br>Players arrive ${c.arrive}<br>Concert ${c.time}` : ''}</p></div><div>${UP.length > 1 ? '<h3>After that</h3><ul>' + UP.slice(1, 4).map(e => `<li><strong>${e.md}</strong><span>${e.place}</span></li>`).join('') + '</ul>' : ''}<a class="u" href="dates.html">All dates</a></div>`; }
$$('[data-upcount]').forEach(e => { e.dataset.n = UP.length; e.textContent = UP.length; });

// Month calendar
const cal = $('#calendar');
if (cal && ALL.length) {
  const mOf = id => +id.slice(0, 4) * 12 + +id.slice(5, 7) - 1, M0 = mOf(ALL[0].id), M1 = mOf(ALL[ALL.length - 1].id), first = UP[0] || ALL[ALL.length - 1];
  let m = mOf(first.id), sel = first.id;
  const draw = focus => {
    const y = Math.floor(m / 12), mo = m % 12, st = new Date(y, mo, 1).getDay(), n = new Date(y, mo + 1, 0).getDate();
    $('.month', cal).innerHTML = new Date(y, mo, 1).toLocaleDateString('en-US', { month: 'long' }) + ` <span>${y}</span>`;
    let h = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="dow">${d[0]}<span>${d.slice(1)}</span></div>`).join('');
    for (let i = 0; i < Math.ceil((st + n) / 7) * 7; i++) {
      const d = i - st + 1, ok = d > 0 && d <= n, id = `${y}-${pad(mo + 1)}-${pad(d)}`, ev = ok ? ALL.filter(c => c.id === id) : [];
      h += '<div>' + (ev.length ? `<button type="button" class="day ${id === sel ? 'on' : ev[0].up ? 'up' : 'played'}" data-id="${id}" aria-pressed="${id === sel}" aria-label="${ev[0].day}, ${ev[0].md}, ${ev.map(c => c.place).join(' and ')}, ${ev[0].up ? 'coming up' : 'played'}"><b>${d}</b><i>${ev.map(c => c.place).join('<br>')}</i></button>` : `<span class="num">${ok ? d : ''}</span>`) + '</div>';
    }
    $('.cal', cal).innerHTML = h;
    $('.ear', cal).setAttribute('aria-disabled', m <= M0); $('.lat', cal).setAttribute('aria-disabled', m >= M1);
    const cur = ALL.filter(c => c.id === sel), c = cur[0];
    $('.side', cal).innerHTML = `<p class="st">${c.up ? 'Coming up' : 'Played'}</p><p class="sd">${c.day},<br>${c.md}</p>` + cur.map(c => `${c.arrive ? `<p class="s1">Players arrive ${c.arrive}<br>Concert ${c.time}</p>` : ''}<p class="sv">${c.place}</p>${c.addr ? `<p><a href="${c.map}" aria-label="Directions to ${c.place}, ${c.addr}">${c.addr}</a></p>` : ''}${c.what ? `<p>${c.what}</p>` : ''}${c.up && c.cal ? `<p><a class="u" href="${c.cal}">Add to Google Calendar</a></p>` : ''}`).join('') + (UP.length ? '<div class="jl"><p class="st">All upcoming dates</p>' + UP.map(e => `<button type="button" data-id="${e.id}" aria-pressed="${e.id === sel}"><strong>${e.md}</strong><span>${e.place}</span></button>`).join('') + '</div>' : '');
    if (focus) { const f = $(focus + `[data-id="${sel}"]`, cal); if (f) f.focus({ preventScroll: true }); }
  };
  cal.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.id) { sel = b.dataset.id; m = mOf(sel); draw(b.classList.contains('day') ? '.day' : '.jl '); }
    else { const t = m + (b.classList.contains('ear') ? -1 : 1); if (t < M0 || t > M1) return; m = t; const f = ALL.find(c => mOf(c.id) === m); if (f) sel = f.id; draw(); }
  });
  draw();
}

// Menu
const mb = $('.mbtn'), mp = $('#menu');
if (mb) {
  const set = o => { mp.hidden = !o; mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu'; };
  mb.addEventListener('click', () => set(mp.hidden));
  $('header').addEventListener('keydown', e => { if (e.key === 'Escape' && !mp.hidden) { set(false); mb.focus(); } });
}
const pick = $('#pick');
if (pick) pick.addEventListener('submit', e => { e.preventDefault(); location.href = $('#ch').value; });

// Looping videos: silent, play only while on screen, with sound and pause buttons
const hush = v => $$('video').forEach(o => { if (o !== v) o.controls ? o.pause() : o.muted = true; });
$$('.lv').forEach(box => {
  const v = $('video', box), [snd, ply] = $$('.vb', box); let see = false, held = false;
  v.muted = true; v.loop = true;
  const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
  const go = () => { if (still.matches || !see || held) v.pause(); else play(); };
  const lab = () => { snd.textContent = v.muted ? 'Turn sound on' : 'Turn sound off'; ply.textContent = v.paused ? 'Play video' : 'Pause video'; };
  ['volumechange', 'play', 'pause'].forEach(t => v.addEventListener(t, lab));
  snd.addEventListener('click', () => { v.muted = !v.muted; if (!v.muted) { v.volume = 1; hush(v); held = false; play(); } });
  ply.addEventListener('click', () => { held = !v.paused; v.paused ? play() : v.pause(); });
  still.addEventListener('change', go);
  new IntersectionObserver(e => { see = e[e.length - 1].isIntersecting; go(); }, { rootMargin: '120px' }).observe(v);
});

// Video player with a list of clips
const pl = $('#player');
if (pl) {
  const v = $('video', pl);
  v.addEventListener('play', () => hush(v));
  $$('.pk', pl).forEach(b => b.addEventListener('click', () => {
    $$('.pk', pl).forEach(o => { o.classList.toggle('pkon', o === b); o.setAttribute('aria-pressed', o === b); });
    v.poster = $('img', b).src; v.src = b.dataset.src; v.setAttribute('aria-label', $('b', b).textContent);
    $('.now', pl).innerHTML = `<strong>${$('b', b).textContent}</strong><br>${$('.pd', b).textContent}`;
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  }));
}

// Photo strip
const sn = $('.sn');
if (sn) $$('[data-slide]').forEach(b => b.addEventListener('click', () => sn.scrollBy({ left: b.dataset.slide * sn.clientWidth * .7, behavior: still.matches ? 'auto' : 'smooth' })));

// Numbers count up, and map pins drop in, the first time they're seen
if (!still.matches) {
  const seen = (els, fn, th) => els.forEach(el => { const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); fn(el); } }, { threshold: th }); io.observe(el); });
  seen($$('[data-n]'), el => { const n = +el.dataset.n, t0 = performance.now(), f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 1300)); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, .4);
  $$('.mp').forEach(el => el.classList.add('wait')); seen($$('.mp'), el => el.classList.replace('wait', 'drop'), .15);
}

const copy = $('#copy');
if (copy) copy.addEventListener('click', async () => {
  const text = $$('#letter p').map(p => p.innerText).join('\n\n'), say = $('#copied');
  try { await navigator.clipboard.writeText(text); say.textContent = 'Copied'; }
  catch { const r = document.createRange(); r.selectNodeContents($('#letter')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); say.textContent = 'Selected. Now press copy.'; }
});
