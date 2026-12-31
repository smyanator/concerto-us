const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const still = matchMedia('(prefers-reduced-motion: reduce)');
const MAIN = 'https://concertomusic.org/', MAIL = 'concerto.organization@gmail.com';
let S = null, RAW = null, me = null, user = null, view = '', TODAY = iso(new Date());

// ---- small helpers ----
const day = (id, o) => new Date(id + 'T12:00').toLocaleDateString('en-US', o);
const md = id => day(id, { month: 'long', day: 'numeric' }), wd = id => day(id, { weekday: 'long' });
const mins = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const clock = m => { m = (m + 1440) % 1440; return ((Math.floor(m / 60) + 11) % 12 + 1) + ':' + pad(m % 60) + (m < 720 ? ' AM' : ' PM'); };
const by = id => S.profiles.find(p => p.id === id), nm = p => h(p && p.name || 'No name yet');
// Three portals: 'lead', 'branch' and 'member'. The database enforces them; a leader can also preview the other two.
const BR = ['Volunteer', 'Promotions', 'Event', 'Outreach'], isLead = () => me.role !== 'member';
const level = () => isLead() ? (!view ? 'lead' : view === 'member' ? 'member' : 'branch') : me.branch ? 'branch' : 'member';
const myBranch = () => isLead() && view ? view : me.branch;
const sees = a => a === 'everyone' || level() === 'lead' || (level() === 'branch' && (a === 'branches' || a === myBranch()));
const AUD = [['everyone', 'Everyone'], ['branches', 'Branch members and leaders']].concat(BR.map(b => [b, b + ' branch and leaders']), [['leaders', 'Leaders only']]);
const audTag = a => a === 'everyone' ? '' : `<span class="tag b">${a === 'leaders' ? 'Leaders only' : a === 'branches' ? 'Branch members' : a + ' branch'}</span>`;
const shape = () => { const f = x => x.filter(o => sees(o.audience)); S = { ...RAW, concerts: RAW.concerts.filter(c => !c.off), off: RAW.concerts.filter(c => c.off), news: f(RAW.news), files: f(RAW.files), handbook: f(RAW.handbook), tasks: RAW.tasks.filter(t => level() === 'lead' || (level() === 'branch' && t.branch === myBranch() && t.chapter === me.chapter)), profiles: RAW.profiles.filter(p => level() === 'lead' || p.status === 'approved' || p.id === me.id) }; };
const admin = () => level() === 'lead' && me.role === 'admin', leader = () => level() === 'lead', leads = ch => admin() || (leader() && !!ch && me.chapter === ch);
const where = c => c.place || c.chapter, up = c => c.date >= TODAY;
const time = c => c.starts ? clock(mins(c.starts)) + (c.ends ? ' to ' + clock(mins(c.ends)) : '') : '';
const arrive = c => c.starts ? clock(mins(c.starts) - 30) : '';
const mapUrl = c => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(where(c) + ', ' + c.address);
const calUrl = c => {
  if (!c.starts) return '';
  const k = c.date.replace(/-/g, ''), t = m => k + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00', a = mins(c.starts), z = c.ends ? mins(c.ends) : a + 45;
  const eastern = (S.chapters.find(x => x.name === c.chapter) || {}).region === 'Georgia';
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Concerto at ' + where(c)) + '&dates=' + t(a - 30) + '/' + t(z) + (eastern ? '&ctz=America/New_York' : '') + '&location=' + encodeURIComponent(where(c) + ', ' + c.address) + '&details=' + encodeURIComponent('Players arrive ' + arrive(c) + '. The concert is ' + time(c) + '.');
};
const mine = c => S.lineup.find(s => s.concert_id === c.id && s.member_id === me.id);
const say = t => { const e = $('#say'); e.textContent = t; e.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => e.hidden = true, 3500); };
const none = t => `<p class="none">${t}</p>`;

// ---- page pieces ----
const NAV = () => [['home', 'Home']].concat(level() === 'member' ? [] : [['tasks', 'Tasks']], [['concerts', 'Concerts'], ['music', 'Music'], ['members', 'Members'], ['handbook', 'Handbook']]);
const MORE = [['news', 'Announcements'], ['chapters', 'Chapters'], ['watch', 'Photos and videos'], ['me', 'My profile']];
const waiting = () => S.profiles.filter(p => p.status === 'pending' && p.id !== me.id && p.chapter && leads(p.chapter)).concat(admin() ? S.profiles.filter(p => p.status === 'pending' && !p.chapter) : []);
const allLinks = () => {
  const a = l => l.map(([k, t]) => `<a href="#${k}">${t}</a>`).join('');
  return `<div class="all"><div><h2>Portal</h2>${a(NAV())}</div><div><h2>More</h2>${a(MORE)}</div><div><h2>Main site</h2><a href="${MAIN}">concertomusic.org</a><a href="${MAIN}concerts.html">Public calendar</a><a href="${MAIN}photos.html">Photo album</a><a href="${MAIN}leadership.html">Leadership</a></div><div><h2>Help</h2><a href="mailto:${MAIL}">${MAIL}</a><a href="privacy.html">Privacy</a><button type="button" class="linkb" data-do="out">Sign out</button></div></div>`;
};
const header = inside => `${inside && isLead() && view ? `<div class="pv"><span>You’re seeing what ${view === 'member' ? 'a regular member' : `someone in the ${view} branch`} sees.</span>${small('view', 'Back to leadership', '')}</div>` : ''}<div class="bar"><a class="logo" href="#home"><img src="img/logo.png" alt="" width="80" height="70"><span>Concerto <b>${inside ? { lead: 'leadership', branch: 'branches', member: 'members' }[level()] : 'members'}</b></span></a>${inside
  ? `<nav class="nav" aria-label="Main">${NAV().map(([k, t]) => `<a href="#${k}">${t}</a>`).join('')}</nav><button type="button" class="mbtn" aria-expanded="false" aria-controls="menu">Menu</button>`
  : `<div class="who9" style="margin-left:auto">${user ? '<button type="button" class="linkb" data-do="out">Sign out</button>' : ''}</div>`}<a class="cta" href="${MAIN}">Main website</a></div>${inside ? `<nav id="menu" aria-label="All pages" hidden>${allLinks()}</nav>` : ''}`;
const top9 = (t, lead = '', btns = '') => `<section class="gd"><div class="w pagehd"><h1 class="up1" tabindex="-1">${t}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}${btns ? `<div class="row" style="margin-top:28px">${btns}</div>` : ''}</div></section>`;
const btn = (act, t, cls = '', id = '') => `<button type="button" class="btn ${cls}" data-do="${act}"${id !== '' ? ` data-id="${id}"` : ''}>${t}</button>`;
const small = (act, t, id, label) => `<button type="button" class="linkb" data-do="${act}" data-id="${id}"${label ? ` aria-label="${h(label)}"` : ''}>${t}</button>`;
const gm = c => (S.files.find(f => /groupme\.com/.test(f.url || '') && f.title.includes(c.chapter.replace('Concerto ', ''))) || {}).url;
const play = c => mine(c) ? `You’re playing${mine(c).playing ? ': ' + h(mine(c).playing) : ''}.` : `Want to play? Say “I’m in” in ${gm(c) ? `<a href="${h(gm(c))}" target="_blank" rel="noopener noreferrer">GroupMe</a>` : 'GroupMe'}.`;
const row = c => { const n = S.lineup.filter(s => s.concert_id === c.id).length, k = S.program.filter(p => p.concert_id === c.id).length; return `<li><p class="when"><b>${md(c.date)}</b>${wd(c.date)}${up(c) ? '' : ', ' + c.date.slice(0, 4)}</p><div><h3><a href="#concert/${c.id}">${h(where(c))}</a></h3>${c.occasion ? `<p>${h(c.occasion)}</p>` : ''}${c.place ? `<p class="meta">${h(c.chapter)}</p>` : ''}</div><p class="hrs">${c.starts ? `<b>Arrive ${arrive(c)}</b>Concert ${time(c)}` : up(c) ? 'Time to come' : '<b>Played</b>'}</p><p>${[mine(c) && `<strong>${up(c) ? 'You’re playing' : 'You played'}</strong>`, n && `${n} ${n === 1 ? 'player' : 'players'}`, k && `${k} ${k === 1 ? 'piece' : 'pieces'} listed`].filter(Boolean).join('<br>')}</p></li>`; };
// Handbook text: "### " heading, "- " bullet, "1. " step, **bold**, and links. Everything is escaped first.
const rich = t => {
  let o = '', L = '';
  const inl = s => h(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/https:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>`).replace(MAIL, `<a href="mailto:${MAIL}">${MAIL}</a>`);
  const to = k => { if (L !== k) { o += (L ? `</${L}>` : '') + (k ? `<${k}>` : ''); L = k; } };
  t.split(/\r?\n/).forEach(s => { s = s.trim(); if (!s) return; if (s.startsWith('### ')) { to(''); o += `<h2>${inl(s.slice(4))}</h2>`; } else if (s.startsWith('- ')) { to('ul'); o += `<li>${inl(s.slice(2))}</li>`; } else if (/^\d+\. /.test(s)) { to('ol'); o += `<li>${inl(s.replace(/^\d+\. /, ''))}</li>`; } else { to(''); o += `<p>${inl(s)}</p>`; } });
  to(''); return o;
};
const songs = () => { const m = new Map(); S.program.forEach(p => { const c = S.concerts.find(x => x.id === p.concert_id); if (!c) return; const k = p.title.toLowerCase(), e = m.get(k) || { t: p.title, by: p.composer, at: [] }; e.at.push(c); m.set(k, e); }); return [...m.values()].sort((x, y) => x.t.replace(/^\W+/, '').localeCompare(y.t.replace(/^\W+/, ''))); };
const list = a => `<ul class="dates">${a.map(row).join('')}</ul>`;
const newsItem = n => `<article><p class="meta">${n.pinned ? '<span class="tag" style="margin:0 8px 0 0">Pinned</span>' : ''}${new Date(n.created_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}. ${h(n.chapter || (n.audience === 'everyone' ? 'For everyone' : 'Every chapter'))}${n.audience === 'everyone' ? '' : audTag(n.audience)}${by(n.author) ? '. ' + nm(by(n.author)) : ''}</p><h3>${h(n.title)}</h3>${n.body ? `<p>${h(n.body)}</p>` : ''}${leads(n.chapter) ? `<div class="row">${small('editNews', 'Edit', n.id, 'Edit ' + n.title)}${small('delNews', 'Delete', n.id, 'Delete ' + n.title)}</div>` : ''}</article>`;
const fileRow = f => { const c = S.concerts.find(x => x.id === f.concert_id); return `<li><div><b>${f.path ? small('openFile', h(f.title), f.id) : `<a href="${h(f.url)}" target="_blank" rel="noopener noreferrer">${h(f.title)}</a>`}</b>${audTag(f.audience)}<br><span class="meta">${h(f.kind)}${c ? `. ${h(where(c))}, ${md(c.date)}` : ''}</span></div>${admin() || (leader() && f.added_by === me.id) ? small('delFile', 'Delete', f.id, 'Delete ' + f.title) : ''}</li>`; };
const memberRow = p => { const e = S.priv.find(x => x.id === p.id); return `<li><div><b>${nm(p)}</b>${p.title || p.role !== 'member' ? `<span class="tag">${h(p.title || (p.role === 'admin' ? 'Admin' : 'Chapter leader'))}</span>` : ''}${p.branch ? `<span class="tag b">${p.branch}</span>` : ''}<br>${h(p.instruments || 'No instrument added yet')}<br><span class="meta">${h(p.chapter || 'No chapter yet')}${e && leader() && p.id !== me.id ? '. ' + h(e.email) : ''}</span></div><div class="row">${admin() ? small('editMember', 'Edit', p.id, 'Edit ' + p.name) : leads(p.chapter) ? small('setBranch', 'Change branch', p.id, 'Change branch for ' + p.name) : ''}${p.id !== me.id && (admin() || (leads(p.chapter) && p.role === 'member')) ? small('block', 'Remove', p.id, 'Remove ' + p.name) : ''}</div></li>`; };
const pin = (n, big) => `<svg aria-hidden="true" width="${big ? 38 : 32}" height="${big ? 49 : 41}" viewBox="0 0 36 46"><path d="M18 45C18 45 34 28.5 34 17.5A16 16 0 0 0 2 17.5C2 28.5 18 45 18 45Z" fill="#090801" stroke="#fff" stroke-width="2"/><text x="18" y="23.5" text-anchor="middle" font-size="16" font-weight="700" font-family="Arial,sans-serif" fill="#fff">${n}</text></svg>`;
const map = m => `<div class="mw"><div class="ms" tabindex="0" role="group" aria-label="${m === 'us' ? 'Map of US chapters' : 'Map of chapters around Atlanta'}"><div class="mp ${m} drop"><img src="img/ch-${m}.jpg" alt="">${PINS.filter(p => p[1] === m).map(([n, , x, y], i) => { const c = S.chapters.find(c => c.position === n); return `<a class="pin${x < 15 ? ' l' : x > 85 ? ' r' : ''}" href="#members/${n}" aria-label="${h(c.name)}, ${h(c.city)}" style="left:${x}%;top:${y}%;--i:${i}">${pin(n)}<em>${h(c.school || c.name)}</em></a>`; }).join('')}${m === 'us' ? '<span class="tagp" style="left:69.66%;top:65.45%">6 near Atlanta</span>' : ''}</div></div><a class="osm" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></div>`;

// ---- the three home pages ----
const newsBox = () => { const news = [...S.news].sort((a, b) => b.pinned - a.pinned || b.id - a.id); return `<section class="tint"><div class="w sec"><div class="head"><h2>Announcements</h2>${leader() ? btn('addNews', 'Post an announcement') : ''}</div><div class="news">${news.length ? news.slice(0, 5).map(newsItem).join('') : none('Nothing posted yet.')}</div>${news.length > 5 ? '<p><a class="u" href="#news">See all announcements</a></p>' : ''}</div></section>`; };
const nextUp = () => { const U = S.concerts.filter(up), c = U[0]; return `<aside class="gd up2" aria-label="Next concert">${c ? `<div><h2>Next concert</h2><p class="nd">${wd(c.date)},<br>${md(c.date)}</p><p class="np"><strong>${h(where(c))}</strong>${c.starts ? `<br>Players arrive ${arrive(c)}<br>Concert ${time(c)}` : ''}</p></div><div>${U.length > 1 ? `<h3>After that</h3><ul>${U.slice(1, 4).map(e => `<li><strong>${md(e.date)}</strong><span><a href="#concert/${e.id}">${h(where(e))}</a></span></li>`).join('')}</ul>` : ''}<a class="u" href="#concert/${c.id}">See this concert</a></div>` : '<h2>No dates yet</h2>'}</aside>`; };
const taskRow = t => { const p = by(t.assignee), my = t.assignee === me.id, late = !t.done && t.due && t.due < TODAY; return `<li><div><b>${h(t.title)}</b>${t.done ? '<span class="tag">Done</span>' : late ? '<span class="tag b">Late</span>' : ''}${t.details ? `<br><span style="white-space:pre-line">${h(t.details)}</span>` : ''}<br><span class="meta">${t.due ? `Due ${md(t.due)}. ` : ''}${p ? (my ? 'You have this one.' : nm(p) + ' has this one.') : 'Nobody has this yet.'}${admin() ? ' ' + h(t.chapter) + '.' : ''}</span></div><div class="row">${!t.done && !t.assignee ? btn('takeTask', 'I’ll do it', '', t.id) : ''}${my || leads(t.chapter) ? small('doneTask', t.done ? 'Not done yet' : 'Mark done', t.id, (t.done ? 'Not done yet: ' : 'Mark done: ') + t.title) : ''}${my && !t.done ? small('dropTask', 'Give it back', t.id, 'Give back ' + t.title) : ''}${leads(t.chapter) ? small('editTask', 'Edit', t.id, 'Edit ' + t.title) + small('delTask', 'Delete', t.id, 'Delete ' + t.title) : ''}</div></li>`; };
const open9 = () => S.tasks.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.id - b.id), tasks9 = a => `<ul class="rows">${a.map(taskRow).join('')}</ul>`;
const personRow = (p, b) => { const e = S.priv.find(x => x.id === p.id); return `<li><div><b>${nm(p)}</b><br>${h(e && e.email)}<br><span class="meta">${h(p.chapter || 'Hasn’t picked a chapter')}${p.instruments ? '. ' + h(p.instruments) : ''}</span></div><div class="row">${b}</div></li>`; };
const HOMES = {
  member() {
    const U = S.concerts.filter(up), c = U[0], first = me.name.split(' ')[0];
    const sheets = S.files.filter(f => f.kind === 'Sheet music').length, tunes = songs().length;
    return ['Home', `<section class="dk"><div class="ovh"><img src="img/quartet.jpg" alt="An alto saxophonist and a violinist playing side by side, with more players behind them" class="hero kb" style="object-position:50% 22%"></div><div class="w strip"><div class="dk up1"><h1 tabindex="-1">Hi${first ? ', ' + h(first) : ''}</h1>${c ? `<p class="lead">We play ${h(where(c))} on ${wd(c.date)}, ${md(c.date)}.</p><p style="margin-top:16px">${play(c)}</p>` : '<p class="lead">New dates are on the way.</p>'}</div>${nextUp()}</div></section>
<section class="w sec"><div class="nums"><div><div class="num9" data-n="${U.length}">${U.length}</div><p>${U.length === 1 ? 'concert' : 'concerts'} coming up.<br><a class="u" href="#concerts">See the calendar</a></p></div><div><div class="num9" data-n="${sheets}">${sheets}</div><p>sheet music files to open.<br><a class="u" href="#music">See the music</a></p></div><div><div class="num9" data-n="${tunes}">${tunes}</div><p>songs in our programs so far.<br><a class="u" href="#music/songs">See every song</a></p></div></div><p style="margin-top:40px">Your service hours are in Jibble. <a href="#handbook/hours">How to log them</a></p></section>
${newsBox()}`];
  },
  branch() {
    const b = myBranch(), c = S.concerts.filter(up)[0], T = open9(), g = S.handbook.find(x => x.audience === b), team = S.profiles.filter(p => p.branch === b && p.chapter === me.chapter && p.status === 'approved'), first = me.name.split(' ')[0];
    return [b + ' branch', `<section class="dk"><div class="ovh"><img src="img/trio-laugh.jpg" alt="A pianist, a French horn player and a violinist between pieces" class="hero kb" style="object-position:50% 40%"></div><div class="w strip"><div class="dk up1"><h1 tabindex="-1">${b} branch</h1><p class="lead">Hi${first ? ', ' + h(first) : ''}. ${T.length ? `Your branch has ${T.length} open ${T.length === 1 ? 'task' : 'tasks'}.` : 'There’s nothing open for your branch right now.'}</p>${c ? `<p style="margin-top:16px">${play(c)}</p>` : ''}</div>${nextUp()}</div></section>
<section class="w sec"><div class="head"><h2>Open tasks</h2><a class="u" href="#tasks">See every task</a></div>${T.length ? tasks9(T.slice(0, 6)) : none('When your coordinator adds a task, it’ll show up here.')}</section>${newsBox()}
<section class="w sec two"><div>${g ? `<h2 style="margin-bottom:24px">${h(g.title)}</h2><div class="rich sm">${rich(g.body)}</div>` : ''}</div><div><img src="img/g-${b.toLowerCase()}.jpg" alt="Concerto ${b}" style="width:100%;margin-bottom:40px" loading="lazy"><h2 style="margin-bottom:22px">Your team</h2>${team.length ? `<ul class="rows">${team.map(memberRow).join('')}</ul>` : none('Nobody else is here yet.')}<p style="margin-top:28px">Log your branch hours in Jibble. <a href="#handbook/hours">How to do it</a></p></div></section>`];
  },
  lead() {
    const W = waiting(), U = S.concerts.filter(c => up(c) && leads(c.chapter)), T = open9(), B = S.profiles.filter(p => p.status === 'blocked' && leads(p.chapter)), D = S.handbook.filter(x => x.audience === 'leaders'), F = S.files.filter(x => x.audience === 'leaders');
    const has = c => { const n = S.lineup.filter(s => s.concert_id === c.id).length, k = S.program.filter(p => p.concert_id === c.id).length; return `<li><div><b><a href="#concert/${c.id}">${md(c.date)}, ${h(where(c))}</a></b><br><span class="meta">${n ? `${n} in the line-up` : 'No line-up yet'}. ${k ? `${k} ${k === 1 ? 'piece' : 'pieces'} in the program` : 'No program yet'}.</span></div><div class="row">${small('addPlayer', 'Add a player', c.id, 'Add a player on ' + md(c.date))}${small('addPiece', 'Add a piece', c.id, 'Add a piece on ' + md(c.date))}</div></li>`; };
    return ['Leadership', `<section class="dk"><div class="ovh"><img src="img/team-september.jpg" alt="Seven musicians standing outside a community after a concert" class="hero kb" style="object-position:50% 30%"></div><div class="w strip"><div class="dk up1"><h1 tabindex="-1">Leadership</h1><p class="lead">${W.length ? `${W.length} ${W.length === 1 ? 'person is' : 'people are'} waiting for approval.` : 'Nobody is waiting for approval.'} ${T.length} ${T.length === 1 ? 'task is' : 'tasks are'} open.</p><div class="row" style="margin-top:24px">${btn('addConcert', 'Add a concert', 'gb')}${btn('addTask', 'Add a task', 'line')}${btn('addFile', 'Add files', 'line')}</div></div>${nextUp()}</div></section>
<section class="w sec"><div class="head"><h2>Waiting for approval</h2></div>${W.length ? `<ul class="rows">${W.map(p => personRow(p, btn('approve', 'Approve', '', p.id) + btn('block', 'Decline', 'line', p.id))).join('')}</ul>` : none('Nobody is waiting.')}</section>${trackerBox()}
<section class="tint"><div class="w sec"><div class="head"><h2>Getting concerts ready</h2></div><p style="margin-bottom:22px">Sign-ups stay in GroupMe. Once you know who’s playing, add them here.</p>${U.length ? `<ul class="rows">${U.map(has).join('')}</ul>` : none('No concerts are coming up.')}</div></section>
<section class="w sec"><div class="head"><h2>Branches</h2><a class="u" href="#tasks">See every task</a></div><div class="br4">${BR.map(b => { const n = T.filter(t => t.branch === b).length, m = S.profiles.filter(p => p.branch === b && p.status === 'approved' && leads(p.chapter)).length; return `<div><h3>${b}</h3><p>${n} open ${n === 1 ? 'task' : 'tasks'}<br>${m} ${m === 1 ? 'member' : 'members'}</p>${small('view', 'See their portal', b, `See the ${b} branch portal`)}</div>`; }).join('')}</div><p style="margin-top:32px">Regular members see less. ${small('view', 'See the regular member portal', 'member')}</p></section>${newsBox()}
<section class="w sec"><div class="head"><h2>For leaders only</h2></div><ul class="rows">${D.map(x => `<li><div><b><a href="#handbook/${x.id}">${h(x.title)}</a></b><br><span class="meta">Handbook</span></div></li>`).join('')}${F.map(fileRow).join('')}</ul></section>${B.length ? `<section class="tint"><div class="w sec"><div class="head"><h2>Removed</h2></div><ul class="rows">${B.map(p => personRow(p, btn('approve', 'Let back in', 'line', p.id))).join('')}</ul></div></section>` : ''}`];
  }
};

// ---- pages ----
const V = {
  home() { return HOMES[level()](); },
  tasks() {
    if (level() === 'member') return V.lost();
    const O = open9(), D = S.tasks.filter(t => t.done).sort((a, b) => b.id - a.id).slice(0, 30);
    const body = leader() ? BR.map((b, i) => { const a = O.filter(t => t.branch === b); return `<section class="${i % 2 ? 'tint' : ''}"><div class="w sec"><div class="head"><h2>${b}</h2>${small('addTask', 'Add a task', b, 'Add a task for ' + b)}</div>${a.length ? tasks9(a) : none('Nothing open.')}</div></section>`; }).join('') : `<section class="w sec"><div class="head"><h2>Open</h2></div>${O.length ? tasks9(O) : none('Nothing open right now.')}</section>`;
    return ['Tasks', top9('Tasks', leader() ? 'What each branch is working on.' : `What the ${myBranch()} branch is working on.`, leader() ? btn('addTask', 'Add a task') : '') + body + (D.length ? `<section class="w sec"><div class="head"><h2>Done</h2></div>${tasks9(D)}</section>` : '')];
  },
  news() { return ['Announcements', top9('Announcements') + `<section class="w sec"><div class="news">${[...S.news].reverse().map(newsItem).join('') || none('Nothing posted yet.')}</div></section>`]; },
  concerts() {
    const U = S.concerts.filter(up), P = S.concerts.filter(c => !up(c)).reverse();
    return ['Concerts', `<section class="gd" id="calendar"><div class="w" style="padding-top:44px;padding-bottom:64px"><h1 class="up1" tabindex="-1" style="margin-bottom:36px">Concerts</h1><div class="head" style="margin-bottom:28px;align-items:flex-end"><h2 class="month" aria-live="polite"></h2><div class="row"><button type="button" class="ar ear">Earlier</button><button type="button" class="ar lat">Later</button></div></div><div class="calw"><div><div class="cal"></div><div class="key"><span><i style="background:#090801"></i>Coming up</span><span><i></i>Played</span><span><i style="background:#fff"></i>Selected</span></div></div><aside class="side dk" aria-live="polite"></aside></div></div></section>
<section class="w sec"><div class="head"><h2>Coming up</h2>${leader() ? btn('addConcert', 'Add a concert') : ''}</div>${U.length ? list(U) : none('New dates are on the way.')}</section>${P.length ? `<section class="tint"><div class="w sec"><div class="head"><h2>Already played</h2></div>${list(P)}</div></section>` : ''}`];
  },
  concert(id) {
    const c = S.concerts.find(x => x.id === +id); if (!c) return V.lost();
    const L = leads(c.chapter), sg = S.lineup.filter(s => s.concert_id === c.id && by(s.member_id)), P = S.program.filter(p => p.concert_id === c.id), F = S.files.filter(f => f.concert_id === c.id); const pr = x => { const p = by(x.member_id), k = p.id + ' ' + c.id; return `<li><div><b>${nm(p)}</b><br>${h(x.playing || p.instruments)}</div>${L ? `<div class="row">${small('editPlayer', 'Edit', k, 'Edit ' + p.name)}${small('delPlayer', 'Remove', k, 'Remove ' + p.name + ' from this concert')}</div>` : ''}</li>`; };
    return [where(c), `<section class="sp2 dk"><div class="tx up1"><nav class="cr" aria-label="Breadcrumb"><a href="#concerts">Concerts</a> / <span aria-current="page">${md(c.date)}</span></nav><h1 tabindex="-1">${md(c.date)}</h1><p><strong>${h(where(c))}</strong>${c.occasion ? '<br>' + h(c.occasion) : ''}<br>${h(c.chapter)}</p>${L ? `<div class="row">${btn('editConcert', 'Edit', 'line', c.id)}${btn('delConcert', 'Delete', 'line', c.id)}</div>` : ''}</div>
<div class="gd tx" style="padding:64px var(--pad) 64px 56px">${c.starts ? `<div><h2>Arrive ${arrive(c)}</h2><p style="margin-top:10px">Concert ${time(c)}</p></div>` : up(c) ? '<h2>Time to come</h2>' : '<h2>Played</h2>'}${c.address ? `<p><a href="${mapUrl(c)}" target="_blank" rel="noopener noreferrer">${h(c.address)}</a></p>` : ''}${up(c) ? `<p>${play(c)}</p>${calUrl(c) ? `<a class="u" href="${calUrl(c)}" target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>` : ''}` : ''}</div></section>
${c.notes ? `<section class="tint"><div class="w sec plan"><h2>Notes</h2><p class="lead" style="white-space:pre-line">${h(c.notes)}</p></div></section>` : ''}
<section class="w sec two"><div><div class="head"><h2>Program</h2>${L ? small('addPiece', 'Add a piece', c.id) : ''}</div>${P.length ? `<ol class="prog">${P.map(p => `<li><div><b>${h(p.title)}</b>${p.composer ? '<br>' + h(p.composer) : ''}${p.players ? `<br><span class="meta">${h(p.players)}</span>` : ''}</div>${L ? `<div>${small('editPiece', 'Edit', p.id, 'Edit ' + p.title)} ${small('delPiece', 'Delete', p.id, 'Delete ' + p.title)}</div>` : ''}</li>`).join('')}</ol>` : none(up(c) ? 'The program isn’t up yet.' : 'We don’t have the program for this one.')}</div>
<div><div class="head"><h2>${up(c) ? 'Who’s playing' : 'Who played'}</h2>${L ? small('addPlayer', 'Add a player', c.id) : ''}</div>${sg.length ? `<ul class="rows">${sg.map(pr).join('')}</ul>` : none(up(c) ? 'The line-up isn’t up yet.' : 'Nobody is listed for this one.')}</div></div></section>
<section class="tint"><div class="w sec"><div class="head"><h2>Music and files</h2>${leader() ? small('addFile', 'Add a file', c.id) : ''}</div>${F.length ? `<ul class="rows">${F.map(fileRow).join('')}</ul>` : none('Nothing added for this concert yet.')}</div></section>`];
  },
  music() {
    const K = ['Sheet music', 'Program', 'Recording', 'Document', 'Link'], F = k => S.files.filter(f => f.kind === k).sort((a, b) => (b.concert_id || 0) - (a.concert_id || 0) || a.title.localeCompare(b.title)), T = songs(), name = k => k === 'Sheet music' ? k : k + 's';
    return ['Music', top9('Music', 'Sheet music, every song we have a record of, and the links you need.', leader() ? btn('addFile', 'Add files') : '') + `<section class="w sec">${K.filter(k => F(k).length).map(k => `<h2 style="margin:0 0 22px">${name(k)}</h2><ul class="rows" style="margin-bottom:56px">${F(k).map(fileRow).join('')}</ul>`).join('') || none('Nothing here yet.')}<p>Photos and videos from each concert are on the <a href="#watch">photos page</a>.</p></section><section class="tint" id="songs"><div class="w sec"><div class="head"><h2>Songs we’ve played</h2></div>${T.length ? `<ul class="rows">${T.map(s => `<li><div><b>${h(s.t)}</b>${s.by ? '<br>' + h(s.by) : ''}</div><div>${s.at.map(c => `<a href="#concert/${c.id}">${md(c.date)}, ${c.date.slice(0, 4)}</a>`).join('<br>')}</div></li>`).join('')}</ul>` : none('No songs listed yet.')}<p style="margin-top:28px">We don’t have a full program for every concert. If you remember one, tell a leader.</p></div></section>`];
  },
  members(n) {
    const ch = S.chapters.find(c => c.position === +n);
    return ['Members', top9('Members', 'Everyone who’s been approved, in every chapter.') + `<section class="w sec"><div class="find"><label>Name or instrument<input type="search" id="q"></label><label>Chapter<select id="qc"><option value="">All chapters</option>${S.chapters.map(c => `<option${ch === c ? ' selected' : ''}>${h(c.name)}</option>`).join('')}</select></label></div><p id="qn" class="meta" role="status" style="margin-bottom:14px"></p><ul class="rows" id="ql"></ul></section>`];
  },
  chapters() {
    const li = a => `<ul class="cl">${a.map(c => { const n = S.profiles.filter(p => p.chapter === c.name && p.status === 'approved').length; return `<li><a href="#members/${c.position}">${pin(c.position, 1)}<div><b>${h(c.school || c.name)}</b><span>${c.school ? h(c.name) + '<br>' : ''}${h(c.city)}, ${h(c.region)}${n ? `<br>${n} in the portal` : ''}</span></div></a></li>`; }).join('')}</ul>`, G = S.chapters.filter(c => c.region === 'Georgia'), I = S.chapters.filter(c => ['India', 'Pakistan'].includes(c.region)), R = S.chapters.filter(c => !G.includes(c) && !I.includes(c));
    return ['Chapters', top9('Chapters', 'Pick a chapter to see who’s in it.') + `<section class="w sec">${map('us')}<div class="two" style="margin-top:56px;align-items:center"><h2>Around Atlanta</h2>${map('ga')}</div></section><section class="tint"><div class="w sec two"><div><h2>In Georgia</h2>${li(G)}</div><div><h2>Across the country</h2>${li(R)}</div><div><h2>India and Pakistan</h2>${li(I)}</div></div></section>`];
  },
  handbook(id) {
    const B = [...S.handbook].sort((a, b) => a.position - b.position || a.id - b.id);
    if (id) {
      const i = B.findIndex(b => id === 'hours' ? /jibble/i.test(b.title) : b.id === +id), b = B[i], n = B[i + 1]; if (!b) return V.lost();
      return [b.title, `<section class="gd"><div class="w pagehd"><nav class="cr" aria-label="Breadcrumb"><a href="#handbook">Handbook</a> / <span aria-current="page">${h(b.title)}</span></nav><h1 class="up1" tabindex="-1">${h(b.title)}</h1>${b.audience === 'everyone' ? '' : `<p style="margin-top:18px">${audTag(b.audience).replace('<span class="tag b"', '<span class="tag b" style="margin:0"')}</p>`}${admin() ? `<div class="row" style="margin-top:28px">${btn('editPage', 'Edit this page', '', b.id)}${btn('delPage', 'Delete', 'line', b.id)}</div>` : ''}</div></section><section class="w sec"><div class="rich">${rich(b.body)}</div></section>${n ? `<section class="dk"><div class="w sec"><p class="lead">Next in the handbook</p><h2><a href="#handbook/${n.id}">${h(n.title)}</a></h2></div></section>` : ''}`];
    }
    return ['Handbook', top9('Handbook', 'How Concerto works, from your first week to running a concert.', admin() ? btn('addPage', 'Add a page') : '') + `<section class="w sec">${B.length ? `<ol class="hb">${B.map(b => `<li><a href="#handbook/${b.id}">${h(b.title)}</a>${audTag(b.audience)}</li>`).join('')}</ol>` : none('Nothing here yet.')}</section>
<section class="tint"><div class="w sec two"><div><h2>What to bring</h2><ul class="chk"><li>Your instrument</li><li>Your music, in order</li><li>A stand, if you have one</li><li>Water</li></ul></div><div><h2>What to wear</h2><p class="lead">Concert black: a black shirt with black dress pants or black jeans.</p><h3 style="margin:32px 0 8px">No instrument?</h3><p>Ask us. Sometimes we can help you borrow one.</p></div></div></section>
<section class="sp2 dk"><figure class="ph"><img src="img/trio-winds.jpg" alt="A saxophonist and two clarinetists playing in a row, dressed in black" loading="lazy"></figure><div class="tx" style="padding:64px var(--pad) 64px 56px"><h2>Concert day</h2><dl class="tl"><div><dt>30 minutes before</dt><dd>Arrive. Sign in at the front desk if they ask, then help set up and tune.</dd></div><div><dt>10 minutes before</dt><dd>Residents pick their seats. Keep the aisles clear for walkers and wheelchairs.</dd></div><div><dt>The concert</dt><dd>It runs 30 to 45 minutes. When you aren’t playing, sit quietly and listen.</dd></div><div><dt>After</dt><dd>Stay and talk with the residents. Then help pack up.</dd></div></dl></div></section>
<section class="w sec plan"><h2>Questions</h2><div>${FAQ.join('')}</div></section>`];
  },
  watch() { const A = S.files.filter(f => f.kind === 'Photos').sort((a, b) => (b.concert_id && S.concerts.find(c => c.id === b.concert_id) || { date: '' }).date.localeCompare((a.concert_id && S.concerts.find(c => c.id === a.concert_id) || { date: '' }).date)); return ['Photos and videos', top9('Photos and videos', A.length ? 'A few favorites, then the full set from each concert.' : '') + `<section style="padding:64px 0 48px"><div class="w head"><h2>Photos</h2><div class="row"><button type="button" class="ar" data-slide="-1" aria-label="Back, earlier photos">Back</button><button type="button" class="ar" data-slide="1" aria-label="Next, more photos">Next</button></div></div><div class="sn" tabindex="0" role="region" aria-label="Photos">${PHOTOS.map(([f, a, c, w]) => `<figure><div class="zm"><img src="img/${f}.jpg" alt="${h(a)}" loading="lazy" style="width:${w}px;object-position:50% 30%"></div><figcaption>${h(c)}</figcaption></figure>`).join('')}</div></section><section class="dk"><div class="w sec"><div class="head"><h2>Videos</h2></div><div class="vids">${CLIPS.map(([f, p, c]) => `<figure><video controls playsinline preload="none" src="video/${f}" poster="img/${p}" aria-label="${h(c)}"></video><p>${h(c)}</p></figure>`).join('')}</div></div></section>${A.length ? `<section class="w sec"><div class="head"><h2>Every concert</h2></div><p class="lead" style="margin-bottom:28px">These open in Google Drive. Don’t post a resident’s face unless the community has agreed.</p><ul class="rows">${A.map(fileRow).join('')}</ul></section>` : ''}`]; },
  me() { const P = S.concerts.filter(mine).reverse(), e = S.priv.find(x => x.id === me.id); return ['My profile', top9(nm(me), h(me.instruments || 'Add the instruments you play so people can find you.'), btn('editMe', 'Edit my profile')) + `<section class="w sec"><ul class="chk"><li>Chapter: ${h(me.chapter || 'none')}</li><li>${isLead() ? 'You’re a leader' : me.branch ? `Branch: ${me.branch}` : 'Regular member. Want to join a branch? Ask a leader.'}</li><li>Email: ${h(e && e.email)}. Only you and your leaders can see it.</li></ul><p style="margin:32px 0 20px">To move to another chapter, <a href="mailto:${MAIL}">email us</a>.</p><div class="row">${btn('out', 'Sign out', 'line')}${admin() ? '' : btn('leave', 'Delete my account', 'line')}</div></section><section class="tint"><div class="w sec"><div class="head"><h2>Your concerts</h2></div>${P.length ? list(P) : none('Concerts show up here once a leader adds you to a line-up.')}<p style="margin-top:28px">Your service hours are in Jibble. <a href="#handbook/hours">How to log them</a></p></div></section>`]; },
  lost() { return ['Page not found', top9('We can’t find that page', '<a href="#home">Go to the home page</a>')]; }
};
const gate = (title, body) => `<section class="gate dk"><div class="tx up1"><h1 tabindex="-1">${title}</h1>${body}<p style="font-size:17px">Not a member? Everything public is on <a href="${MAIN}">concertomusic.org</a>. <a href="privacy.html">Privacy</a></p></div><figure class="ph"><img src="img/quartet.jpg" alt="An alto saxophonist and a violinist playing side by side, with more players behind them" class="kb"></figure></section>`;
const G = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.500c0-1.600-.2-3.100-.4-4.500H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.500z"/><path fill="#FBBC05" d="M10.500 28.600A14.500 14.500 0 0 1 9.800 24c0-1.600.3-3.100.8-4.600l-8-6.200A24 24 0 0 0 0 24c0 3.900.9 7.500 2.600 10.800z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';

// ---- drawing ----
let dirty = false;
function paint(focus) {
  TODAY = iso(new Date()); let jump = '';
  const [k, arg] = location.hash.slice(1).split('/'), H = $('header'), M = $('main');
  if (!S || !me || me.status !== 'approved') {
    H.innerHTML = header(false);
    if (!user) M.innerHTML = gate('Members, sign in', `<p>Concert dates, who’s playing, sheet music, photos and the handbook.</p>${api.secure ? `<button type="button" class="goog" data-do="in">${G}Sign in with Google</button>` : `<a class="goog" href="${HOME}">${G}Sign in on the secure page</a>`}<p style="font-size:18px">First time? Sign in, pick your chapter, and a leader will approve you.</p>`);
    else if (me && me.status === 'blocked') M.innerHTML = gate('You don’t have access', `<p>If you think that’s a mistake, <a href="mailto:${MAIL}">email us</a>.</p>${btn('out', 'Sign out', 'line')}${btn('leave', 'Delete my account', 'line')}`);
    else if (me) M.innerHTML = gate(me.chapter ? 'Almost in' : 'Welcome', `<p>${me.chapter ? `A leader from ${h(me.chapter)} needs to approve you. Then you’ll see everything here.` : 'Tell us who you are, so a leader can approve you.'}</p><div class="row">${btn('editMe', me.chapter ? 'Change my details' : 'Add my details', 'gb')}${me.chapter ? btn('again', 'Check again', 'line') : ''}</div><p style="font-size:17px"><button type="button" class="linkb" data-do="leave">Delete my account</button></p>`);
    document.title = 'Concerto members';
  } else {
    H.innerHTML = header(true);
    const [t, body] = (Object.hasOwn(V, k || 'home') ? V[k || 'home'] : V.lost)(arg);
    M.innerHTML = body + `<footer class="dk"><div class="w" style="padding-top:64px;padding-bottom:40px">${allLinks()}<p class="fnote">Concerto is a student-led group, fiscally sponsored by Hack Club, a 501(c)(3) nonprofit (EIN 81-2908499).</p></div></footer>`;
    document.title = t + ' | Concerto members';
    $$('a[href="#' + (k || 'home') + '"]', H).forEach(a => a.setAttribute('aria-current', 'page'));
    if (k === 'music' && arg === 'songs') jump = '#songs';
    if (k === 'concerts') calendar(); if (k === 'members') finder();
    if (focus && !still.matches) $$('[data-n]').forEach(e => { const n = +e.dataset.n, t0 = performance.now(), f = t => { const q = Math.min(1, Math.max(0, (t - t0) / 1100)); e.textContent = Math.round(n * (1 - Math.pow(1 - q, 3))); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  }
  if (focus) { const y = document.documentElement.style; y.scrollBehavior = 'auto'; scrollTo(0, 0); y.scrollBehavior = ''; const e = $('h1'); if (e && S) e.focus({ preventScroll: true }); if (jump) $(jump).scrollIntoView({ behavior: 'instant' }); }
  else $$('.up1,.up2,.kb,.drop').forEach(e => e.classList.remove('up1', 'up2', 'kb', 'drop')); // no replays after a small change
}
function finder() {
  const f = () => { const q = $('#q').value.toLowerCase().trim(), c = $('#qc').value, a = S.profiles.filter(p => p.status === 'approved' && (!c || p.chapter === c) && (p.name + ' ' + p.instruments + ' ' + p.title).toLowerCase().includes(q)); $('#qn').textContent = a.length + (a.length === 1 ? ' member' : ' members'); $('#ql').innerHTML = a.map(memberRow).join(''); };
  $('#q').addEventListener('input', f); $('#qc').addEventListener('change', f); f();
}
function calendar() {
  const A = S.concerts, cal = $('#calendar'), mOf = id => +id.slice(0, 4) * 12 + +id.slice(5, 7) - 1, now = mOf(TODAY);
  const U = A.filter(up), M0 = Math.min(now, ...A.map(c => mOf(c.date))), M1 = Math.max(now, ...A.map(c => mOf(c.date)));
  let sel = (U[0] || A[A.length - 1] || {}).date, m = sel ? mOf(sel) : now;
  const draw = focus => {
    const y = Math.floor(m / 12), mo = m % 12, st = new Date(y, mo, 1).getDay(), n = new Date(y, mo + 1, 0).getDate();
    $('.month', cal).innerHTML = new Date(y, mo, 1).toLocaleDateString('en-US', { month: 'long' }) + ` <span>${y}</span>`;
    let o = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="dow">${d[0]}<span>${d.slice(1)}</span></div>`).join('');
    for (let i = 0; i < Math.ceil((st + n) / 7) * 7; i++) {
      const d = i - st + 1, good = d > 0 && d <= n, id = `${y}-${pad(mo + 1)}-${pad(d)}`, ev = good ? A.filter(c => c.date === id) : [];
      o += '<div>' + (ev.length ? `<button type="button" class="day ${id === sel ? 'on' : up(ev[0]) ? 'up' : 'played'}" data-day="${id}" aria-pressed="${id === sel}" aria-label="${wd(id)}, ${md(id)}, ${h(ev.map(where).join(' and '))}, ${up(ev[0]) ? 'coming up' : 'played'}"><b>${d}</b><i>${ev.map(c => h(where(c))).join('<br>')}</i></button>` : `<span class="num">${good ? d : ''}</span>`) + '</div>';
    }
    $('.cal', cal).innerHTML = o; $('.ear', cal).setAttribute('aria-disabled', m <= M0); $('.lat', cal).setAttribute('aria-disabled', m >= M1);
    const cur = A.filter(c => c.date === sel);
    $('.side', cal).innerHTML = (cur.length ? `<p class="st">${up(cur[0]) ? 'Coming up' : 'Played'}</p><p class="sd">${wd(sel)},<br>${md(sel)}</p>` + cur.map(c => `${c.starts ? `<p class="s1">Players arrive ${arrive(c)}<br>Concert ${time(c)}</p>` : ''}<p class="sv">${h(where(c))}</p>${c.occasion ? `<p>${h(c.occasion)}</p>` : ''}<p><a class="u" href="#concert/${c.id}">See this concert</a></p>`).join('') : '<p class="sv">No concerts yet</p>') + (U.length ? '<div class="jl"><p class="st">All upcoming dates</p>' + U.map(e => `<button type="button" data-day="${e.date}" aria-pressed="${e.date === sel}"><strong>${md(e.date)}</strong><span>${h(where(e))}</span></button>`).join('') + '</div>' : '');
    if (focus) { const f = $(focus + `[data-day="${sel}"]`, cal); if (f) f.focus({ preventScroll: true }); }
  };
  cal.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.day) { sel = b.dataset.day; m = mOf(sel); draw(b.classList.contains('day') ? '.day' : '.jl '); }
    else { const t = m + (b.classList.contains('ear') ? -1 : 1); if (t < M0 || t > M1) return; m = t; const f = A.find(c => mOf(c.date) === m); if (f) sel = f.date; draw(); }
  });
  draw();
}

// ---- forms ----
function form(title, fields, save, okText = 'Save') {
  const d = $('dialog');
  d.innerHTML = `<form method="dialog" novalidate><h2 id="dt">${title}</h2>${fields.map(f => { const a = `name="${f.n}"${f.req ? ' required' : ''}${f.max ? ` maxlength="${f.max}"` : ''}`, v = f.v ?? ''; return `<label class="fld${f.t === 'check' ? ' ck' : ''}"><span>${f.l}</span>${f.t === 'area' ? `<textarea ${a}>${h(v)}</textarea>` : f.t === 'pick' ? `<select ${a}>${f.o.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${h(k)}"${String(k) === String(v) ? ' selected' : ''}>${h(t)}</option>`; }).join('')}</select>` : f.t === 'check' ? `<input type="checkbox" ${a}${v ? ' checked' : ''}>` : `<input type="${f.t || 'text'}" ${a} value="${h(v)}"${f.x || ''}>`}${f.s ? `<small>${f.s}</small>` : ''}</label>`; }).join('')}<p class="err" role="alert"></p><div class="row"><button type="submit" class="btn">${okText}</button><button type="button" class="btn line" data-close>Cancel</button></div></form>`;
  const F = $('form', d), err = $('.err', d), go = $('[type=submit]', d);
  F.addEventListener('submit', async e => {
    e.preventDefault();
    const o = {}; fields.forEach(f => { const el = F.elements[f.n]; o[f.n] = f.t === 'check' ? el.checked : f.t === 'file' ? [...el.files] : el.value.trim(); });
    const miss = fields.find(f => f.req && !o[f.n]); if (miss) { err.textContent = `Please fill in “${miss.l}”.`; F.elements[miss.n].focus(); return; }
    go.disabled = true; err.textContent = '';
    try { const t = await save(o); d.close(); await refresh(); say(typeof t === 'string' ? t : 'Saved'); } catch (x) { err.textContent = x.message; go.disabled = false; }
  });
  $('[data-close]', d).addEventListener('click', () => d.close());
  d.setAttribute('aria-labelledby', 'dt'); d.showModal(); const first = $('input,textarea,select', F); if (first) first.focus();
}
const sure = (title, okText, f) => form(title, [], f, okText);
const myChapters = () => S.chapters.map(c => c.name).filter(leads);
const concertForm = c => form(c.id ? 'Edit concert' : 'Add a concert', [{ n: 'date', l: 'Date', t: 'date', v: c.date, req: 1 }, { n: 'starts', l: 'Concert starts', t: 'time', v: (c.starts || '').slice(0, 5), s: 'Players are told to arrive 30 minutes earlier.' }, { n: 'ends', l: 'Concert ends', t: 'time', v: (c.ends || '').slice(0, 5) }, { n: 'place', l: 'Community', v: c.place, max: 120 }, { n: 'address', l: 'Address', v: c.address, max: 200 }, { n: 'occasion', l: 'Occasion', v: c.occasion, max: 120, s: 'Such as Holiday concert' }, { n: 'notes', l: 'Notes for players', t: 'area', v: c.notes, max: 3000, s: 'Every member can read this. Leave out staff contacts.' }, { n: 'chapter', l: 'Chapter', t: 'pick', o: myChapters(), v: c.chapter || me.chapter }], async o => {
  if (o.ends && (!o.starts || o.ends <= o.starts)) throw new Error('The end time has to be after the start time.');
  o.starts = o.starts || null; o.ends = o.ends || null; await (c.id ? api.upd('concerts', { id: c.id }, o) : api.ins('concerts', o));
});
const newsForm = n => form(n.id ? 'Edit announcement' : 'Post an announcement', [{ n: 'title', l: 'Title', v: n.title, req: 1, max: 140 }, { n: 'body', l: 'Message', t: 'area', v: n.body, max: 5000 }, { n: 'chapter', l: 'Which chapter', t: 'pick', o: (admin() ? [['', 'Every chapter']] : []).concat(myChapters()), v: n.chapter || '' }, { n: 'audience', l: 'Who can see it', t: 'pick', o: AUD, v: n.audience || 'everyone' }, { n: 'pinned', l: 'Keep it at the top', t: 'check', v: n.pinned }], async o => { o.chapter = o.chapter || null; await (n.id ? api.upd('announcements', { id: n.id }, o) : api.ins('announcements', o)); }, n.id ? 'Save' : 'Post');
const pieceForm = (p, cid) => form(p.id ? 'Edit piece' : 'Add a piece', [{ n: 'title', l: 'Title', v: p.title, req: 1, max: 160 }, { n: 'composer', l: 'Composer', v: p.composer, max: 120 }, { n: 'players', l: 'Who plays it', v: p.players, max: 300 }, { n: 'position', l: 'Place in the program', t: 'number', v: p.position || S.program.filter(x => x.concert_id === cid).length + 1, x: ' min="1" max="99"' }], async o => { o.position = Math.max(1, parseInt(o.position) || 1); await (p.id ? api.upd('program_items', { id: p.id }, o) : api.ins('program_items', { ...o, concert_id: cid })); });

const pageForm = p => form(p.id ? 'Edit page' : 'Add a page', [{ n: 'title', l: 'Title', v: p.title, req: 1, max: 120 }, { n: 'body', l: 'Text', t: 'area', v: p.body, max: 12000, s: 'Start a line with ### for a heading, - for a bullet or 1. for a step. Put ** around words to make them bold.' }, { n: 'position', l: 'Place in the handbook', t: 'number', v: p.position || S.handbook.length + 1, x: ' min="1" max="99"' }, { n: 'audience', l: 'Who can see it', t: 'pick', o: AUD, v: p.audience || 'everyone' }], async o => { o.position = Math.max(1, parseInt(o.position) || 1); await (p.id ? api.upd('handbook', { id: p.id }, o) : api.ins('handbook', o)); });

const PICKB = [['', 'Regular member']].concat(BR.map(b => [b, b + ' branch']));
const WHY = { 'Not confirmed': 'Marked not confirmed', 'Doesn’t say “concert”': 'The notes don’t say “concert”' };
const trackerBox = () => {
  const t = (RAW.sync || [])[0], skip = t ? t.result.skipped.filter(x => x.date >= TODAY) : [], gone = S.off.filter(c => leads(c.chapter));
  if (!t && !gone.length) return '';
  return `<section class="tint"><div class="w sec"><div class="head"><h2>From the Everything Tracker</h2></div>${t ? `<p style="margin-bottom:22px">Concert dates come from the Event Tracker tab. Last synced ${new Date(t.last_at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.</p>` : ''}${gone.length ? `<h3 style="margin:28px 0 12px">No longer in the tracker</h3><p>Members can’t see these. Their line-ups and programs are saved.</p><ul class="rows">${gone.map(c => `<li><div><b>${md(c.date)}, ${h(where(c))}</b>${c.occasion ? `<br><span class="meta">${h(c.occasion)}</span>` : ''}</div><div class="row">${small('putBack', 'Put back', c.id, 'Put back ' + md(c.date))}${small('delConcert', 'Delete', c.id, 'Delete ' + md(c.date))}</div></li>`).join('')}</ul>` : ''}${skip.length ? `<h3 style="margin:28px 0 12px">Left out for now</h3><ul class="rows">${skip.map(x => `<li><div><b>${md(x.date)}, ${h(x.place)}</b><br><span class="meta">${h(WHY[x.why] || x.why)}</span></div></li>`).join('')}</ul>` : ''}</div></section>`;
};
const PICKL = [['@leader', 'Leadership, for their own chapter'], ['@admin', 'Leadership, for everything (admin)']];
const taskForm = t => form(t.id ? 'Edit task' : 'Add a task', [{ n: 'title', l: 'What needs doing', v: t.title, req: 1, max: 160 }, { n: 'details', l: 'Details', t: 'area', v: t.details, max: 2000 }, { n: 'branch', l: 'Branch', t: 'pick', o: BR, v: t.branch || '' }, { n: 'chapter', l: 'Chapter', t: 'pick', o: myChapters(), v: t.chapter || me.chapter }, { n: 'due', l: 'Due', t: 'date', v: t.due }, { n: 'assignee', l: 'Who’s doing it', t: 'pick', o: [['', 'Anyone in the branch']].concat(S.profiles.filter(p => p.status === 'approved' && (p.branch || p.role !== 'member')).map(p => [p.id, p.name + (p.branch ? ', ' + p.branch : '')])), v: t.assignee || '' }], async o => {
  o.due = o.due || null; o.assignee = o.assignee || null; const p = by(o.assignee);
  if (p && p.role !== 'admin' && (p.chapter !== o.chapter || (p.role === 'member' && p.branch !== o.branch))) throw new Error(`${p.name} can’t see tasks for the ${o.branch} branch of ${o.chapter}.`);
  await (t.id ? api.upd('tasks', { id: t.id }, o) : api.ins('tasks', o));
}, t.id ? 'Save' : 'Add');

const DO = {
  async in(b) { b.disabled = true; try { await api.signIn(); } catch (e) { b.disabled = false; throw e; } },
  async out() { await api.signOut(); S = RAW = me = user = null, view = ''; location.hash = ''; paint(true); },
  async again() { await refresh(); if (me && me.status === 'pending') say('Not approved yet'); },
  addPlayer(b) { const id = +b.dataset.id, c = S.concerts.find(x => x.id === id), inn = S.lineup.filter(s => s.concert_id === id).map(s => s.member_id), A = S.profiles.filter(p => p.status === 'approved' && !inn.includes(p.id)).sort((x, y) => (y.chapter === c.chapter) - (x.chapter === c.chapter) || x.name.localeCompare(y.name)); if (!A.length) return say('Everyone in the portal is already in this line-up'); form('Add a player', [{ n: 'member_id', l: 'Member', t: 'pick', req: 1, o: [['', 'Pick one']].concat(A.map(p => [p.id, p.name + (p.instruments ? ', ' + p.instruments : '')])) }, { n: 'playing', l: 'What they’re playing', max: 200, s: 'Leave it blank to show their usual instrument.' }], o => api.ins('lineup', { ...o, concert_id: id }), 'Add'); },
  editPlayer(b) { const [m, c] = b.dataset.id.split(' '), s = S.lineup.find(x => x.member_id === m && x.concert_id === +c); form('What is ' + nm(by(m)) + ' playing?', [{ n: 'playing', l: 'Instrument and piece', v: s.playing, max: 200 }], o => api.upd('lineup', { concert_id: +c, member_id: m }, o)); },
  delPlayer(b) { const [m, c] = b.dataset.id.split(' '); sure(`Take ${nm(by(m))} out of this line-up?`, 'Remove', async () => { await api.del('lineup', { concert_id: +c, member_id: m }); return 'Removed'; }); },
  addPage() { pageForm({}); }, editPage(b) { pageForm(S.handbook.find(x => x.id === +b.dataset.id)); },
  delPage(b) { sure('Delete this handbook page?', 'Delete', async () => { await api.del('handbook', { id: +b.dataset.id }); location.hash = 'handbook'; return 'Deleted'; }); },
  editMe() { const ask = me.status === 'pending'; form(ask ? 'About you' : 'Edit my profile', [{ n: 'name', l: 'Name', v: me.name, req: 1, max: 80 }, { n: 'instruments', l: 'What you play', v: me.instruments, max: 160 }].concat(ask ? [{ n: 'chapter', l: 'Chapter', t: 'pick', req: 1, o: [['', 'Pick one']].concat(S.chapters.map(c => [c.name, c.name + (c.school ? ', ' + c.school : '')])), v: me.chapter || '' }] : []), o => api.upd('profiles', { id: me.id }, o)); },
  editMember(b) { const p = by(b.dataset.id), self = p.id === me.id; form('Edit member', [{ n: 'name', l: 'Name', v: p.name, req: 1, max: 80 }, { n: 'instruments', l: 'Instruments', v: p.instruments, max: 160 }, { n: 'chapter', l: 'Chapter', t: 'pick', o: [['', 'None']].concat(S.chapters.map(c => c.name)), v: p.chapter || '' }, { n: 'branch', l: 'Branch', t: 'pick', o: PICKB, v: p.branch || '' }, { n: 'title', l: 'Title', v: p.title, max: 60, s: 'Such as Event coordinator' }].concat(self ? [] : [{ n: 'role', l: 'Leadership', t: 'pick', o: [['member', 'Not a leader'], ['leader', PICKL[0][1]], ['admin', PICKL[1][1]]], v: p.role }]), o => { o.chapter = o.chapter || null; o.branch = o.branch || null; if (o.role === 'leader' && !o.chapter) throw new Error('A chapter leader needs a chapter.'); return api.upd('profiles', { id: p.id }, o); }); },
  approve(b) { const p = by(b.dataset.id); form(`Approve ${nm(p)}?`, [{ n: 'branch', l: 'Which portal they get', t: 'pick', o: admin() ? PICKB.concat(PICKL) : PICKB, v: admin() && p.role !== 'member' ? '@' + p.role : p.branch || '', s: 'You can change this later.' }], async o => {
    const lead = o.branch[0] === '@' ? o.branch.slice(1) : '';
    if (lead === 'leader' && !p.chapter) throw new Error('A chapter leader needs a chapter. They can add it under “Add my details”.');
    await api.upd('profiles', { id: p.id }, { status: 'approved', branch: lead ? p.branch : o.branch || null, ...(admin() ? { role: lead || 'member' } : {}) }); return 'Approved';
  }, 'Approve'); },
  setBranch(b) { const p = by(b.dataset.id); form(`${nm(p)}’s branch`, [{ n: 'branch', l: 'Which portal they get', t: 'pick', o: PICKB, v: p.branch || '' }], o => api.upd('profiles', { id: p.id }, { branch: o.branch || null })); },
  view(b) { view = b.dataset.id; shape(); if (location.hash === '#home' || !location.hash) paint(true); else location.hash = 'home'; },
  addTask(b) { taskForm({ branch: b.dataset.id }); }, editTask(b) { taskForm(S.tasks.find(t => t.id === +b.dataset.id)); },
  delTask(b) { sure('Delete this task?', 'Delete', async () => { await api.del('tasks', { id: +b.dataset.id }); return 'Deleted'; }); },
  async takeTask(b) { await api.upd('tasks', { id: +b.dataset.id }, { assignee: me.id }); await refresh(); say('It’s yours'); },
  async dropTask(b) { await api.upd('tasks', { id: +b.dataset.id }, { assignee: null }); await refresh(); say('Given back'); },
  async doneTask(b) { const t = S.tasks.find(x => x.id === +b.dataset.id); await api.upd('tasks', { id: t.id }, { done: !t.done }); await refresh(); say(t.done ? 'Opened again' : 'Done. Remember to log your hours in Jibble.'); },
  block(b) { const p = by(b.dataset.id); sure(`Remove access for ${nm(p)}?`, 'Remove', async () => { await api.upd('profiles', { id: p.id }, { status: 'blocked' }); return 'Removed'; }); },
  addConcert() { concertForm({}); }, editConcert(b) { concertForm(S.concerts.find(c => c.id === +b.dataset.id)); },
  putBack(b) { sure('Put this concert back for everyone?', 'Put back', async () => { await api.upd('concerts', { id: +b.dataset.id }, { off: false }); return 'It’s back'; }); },
  delConcert(b) { sure('Delete this concert, its program and its line-up?', 'Delete', async () => { await api.del('concerts', { id: +b.dataset.id }); location.hash = 'concerts'; return 'Deleted'; }); },
  addNews() { newsForm({}); }, editNews(b) { newsForm(S.news.find(n => n.id === +b.dataset.id)); },
  delNews(b) { sure('Delete this announcement?', 'Delete', async () => { await api.del('announcements', { id: +b.dataset.id }); return 'Deleted'; }); },
  addPiece(b) { pieceForm({}, +b.dataset.id); }, editPiece(b) { const p = S.program.find(x => x.id === +b.dataset.id); pieceForm(p, p.concert_id); },
  delPiece(b) { sure('Delete this piece?', 'Delete', async () => { await api.del('program_items', { id: +b.dataset.id }); return 'Deleted'; }); },
  addFile(b) { form('Add files', [{ n: 'file', l: 'Files', t: 'file', x: ' multiple accept=".pdf,.jpg,.jpeg,.png,.mp3,.m4a,.mp4"', s: 'PDFs, pictures, audio or MP4 videos, up to 20 MB each. You can choose several.' }, { n: 'url', l: 'Or a link', t: 'url', s: 'Starts with https://' }, { n: 'title', l: 'Title', max: 160, s: 'For files, leave it blank to use the file names.' }, { n: 'kind', l: 'What it is', t: 'pick', o: ['Sheet music', 'Program', 'Recording', 'Photos', 'Document', 'Link'] }, { n: 'concert_id', l: 'Concert', t: 'pick', o: [['', 'Not for one concert']].concat([...S.concerts].reverse().map(c => [c.id, md(c.date) + ', ' + c.date.slice(0, 4) + ', ' + where(c)])), v: b.dataset.id || '' }, { n: 'audience', l: 'Who can see it', t: 'pick', o: AUD, v: 'everyone' }], async o => {
    const A = o.file; delete o.file; o.concert_id = +o.concert_id || null;
    if (!!A.length === !!o.url) throw new Error('Choose files or paste a link, not both.');
    if (o.url) { if (!/^https:\/\//.test(o.url)) throw new Error('The link has to start with https://'); if (!o.title) throw new Error('Give the link a title.'); await api.ins('resources', o); return; }
    const big = A.find(f => f.size > 20971520); if (big) throw new Error(`“${big.name}” is over 20 MB. Put it in Drive and paste the link instead.`);
    let n = 0;
    for (const f of A) {
      let path;
      try { path = await api.upload(f); await api.ins('resources', { ...o, url: null, path, title: (A.length === 1 && o.title || (o.title ? o.title + ': ' : '') + f.name.replace(/\.\w+$/, '')).slice(0, 160) }); n++; }
      catch (e) { if (path) await api.unload(path).catch(() => {}); if (!n) throw e; $('dialog [type=file]').value = ''; await refresh(); throw new Error(`${n} added. “${f.name}” didn’t go through: ${e.message} Choose that one and any after it again.`); }
    }
    return n === 1 ? 'Added' : n + ' files added';
  }, 'Add'); },
  async openFile(b) { const w = open('', '_blank'); try { const u = await api.open(S.files.find(f => f.id === +b.dataset.id).path); if (w) { w.opener = null; w.location = u; } else location.href = u; } catch (e) { if (w) w.close(); throw e; } },
  delFile(b) { const f = S.files.find(x => x.id === +b.dataset.id); sure(`Delete “${h(f.title)}”?`, 'Delete', async () => { if (f.path) await api.unload(f.path); await api.del('resources', { id: f.id }); return 'Deleted'; }); },
  leave() { sure('Delete your account? You’ll also come off every line-up. You can’t undo this.', 'Delete my account', async () => { await api.leave(); await api.signOut(); S = RAW = me = user = null, view = ''; return 'Your account is deleted'; }); }
};

// ---- starting up ----
async function get() { RAW = await api.load(); me = RAW.profiles.find(p => p.id === user.id); if (me) return shape(); await api.signOut(); user = S = RAW = null; }
async function refresh() { if (!user) { S = me = null; return paint(true); } await get(); paint(false); }
document.addEventListener('click', async e => {
  if (e.target.closest('.skip')) { e.preventDefault(); return $('main').focus(); }
  const b = e.target.closest('button'), a = e.target.closest('header a[href^="#"]');
  if (a && $('#menu')) menu(false);
  if (!b) return;
  if (b.classList.contains('mbtn')) return menu($('#menu').hidden);
  if (b.dataset.slide) return $('.sn').scrollBy({ left: b.dataset.slide * $('.sn').clientWidth * .7, behavior: still.matches ? 'auto' : 'smooth' });
  if (b.dataset.do) { try { await DO[b.dataset.do](b); } catch (x) { say(x.message); } }
});
const menu = o => { $('#menu').hidden = !o; const m = $('.mbtn'); m.setAttribute('aria-expanded', o); m.textContent = o ? 'Close' : 'Menu'; };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#menu') && !$('#menu').hidden) { menu(false); $('.mbtn').focus(); } });
document.addEventListener('play', e => $$('video').forEach(v => { if (v !== e.target) v.pause(); }), true);
addEventListener('hashchange', () => { if (!document.startViewTransition || still.matches) return paint(true); const t = document.startViewTransition(() => paint(true)); t.ready.catch(() => {}); t.finished.catch(() => {}); });
(async () => {
  try { user = await api.user(); if (user) await get(); paint(true); const bad = new URLSearchParams(location.search).get('error_description'); if (bad) say('Sign-in didn’t work: ' + bad); }
  catch (e) { $('main').innerHTML = `<div class="wait9"><h1 style="font-size:44px">We couldn’t load the portal</h1><p style="margin:20px 0">${h(e.message)}</p><button type="button" class="btn" data-do="reload">Try again</button></div>`; }
  api.onOut(() => { if (user) { S = RAW = me = user = null, view = ''; paint(true); } });
})();
DO.reload = () => location.reload();
