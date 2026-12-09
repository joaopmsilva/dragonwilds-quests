// Dragonwilds Quest Guides.
// Index: filters, search, the done checklist, progress on cards, "pick up where you left off".
// Guide pages: tickable steps and items, the follow bar, maps, contents highlight, picture viewer.
// Everything is kept in this browser (localStorage); the page works without it.
(function () {
  'use strict';
  const NEW_DAYS = 45;
  const DONE_KEY = 'dq-done-v1';
  const PROG_KEY = 'dq-progress-v1';
  const load = (k, fallback) => {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fallback : v; } catch (e) { return fallback; }
  };
  // Asks the browser to keep this site's storage for good instead of clearing it
  // when space runs low (Chrome, Edge and Safari decide quietly). Firefox would
  // ask the user in a popup, so it's left out there; it only clears it when the
  // disk is nearly full anyway.
  let kept = false;
  const keep = () => {
    if (kept) return;
    kept = true;
    const s = navigator.storage;
    if (!s || !s.persist || !s.persisted || /Firefox\//.test(navigator.userAgent)) return;
    s.persisted().then(p => p || s.persist()).catch(() => {});
  };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); keep(); } catch (e) { /* private mode */ } };
  const asArray = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
  let done = new Set(asArray(load(DONE_KEY, [])));
  let prog = load(PROG_KEY, {});
  if (!prog || typeof prog !== 'object' || Array.isArray(prog)) prog = {};
  if (done.size || Object.keys(prog).length) keep();
  const saveDone = () => store(DONE_KEY, [...done]);
  const saveProg = () => store(PROG_KEY, prog);
  // Guides that moved to another address keep what was ticked under the old one.
  let moved = {};
  try { moved = JSON.parse(document.getElementById('moved').textContent) || {}; } catch (e) { /* an older page */ }
  const migrate = () => {
    let d = false, p = false;
    Object.keys(moved).forEach(from => {
      const to = moved[from];
      if (done.has(from)) { done.delete(from); done.add(to); d = true; }
      if (prog[from]) {
        const a = prog[to] && typeof prog[to] === 'object' ? prog[to] : {}, b = prog[from];
        prog[to] = { s: [...new Set(asArray(a.s).concat(asArray(b.s)))], i: [...new Set(asArray(a.i).concat(asArray(b.i)))], t: Math.max(+a.t || 0, +b.t || 0) };
        delete prog[from]; p = true;
      }
    });
    if (d) saveDone();
    if (p) saveProg();
  };
  migrate();
  const reload = () => {
    done = new Set(asArray(load(DONE_KEY, [])));
    const p = load(PROG_KEY, {});
    prog = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
    migrate();
  };
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollTo = (el, block) => el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: block || 'start' });
  const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable); };

  // "New" and "Updated" ribbons show for NEW_DAYS after the date.
  const now = Date.now();
  document.querySelectorAll('[data-new]').forEach(el => {
    const days = (now - Date.parse(el.dataset.new + 'T00:00:00Z')) / 864e5;
    el.hidden = !(days >= -1 && days <= NEW_DAYS);
  });

  // The "your own server" strip under the header: closing it hides it on every page.
  const modbarClose = document.getElementById('modbarClose');
  if (modbarClose) modbarClose.addEventListener('click', () => {
    const b = document.getElementById('modbar');
    if (b) b.remove();
    try { localStorage.setItem('dq-modbar-closed-v1', '1'); } catch (e) { /* private mode */ }
  });

  const page = document.body.dataset.slug;
  if (page) guide(page); else index();

  // ================= index =================
  function index() {
    const groupCards = [...document.querySelectorAll('.group .card')];
    const allCards = () => [...document.querySelectorAll('.card')];
    const q = document.getElementById('q');
    const region = document.getElementById('region');
    const hideDone = document.getElementById('hideDone');
    const segs = [...document.querySelectorAll('.seg button')];
    const latest = document.getElementById('latest');
    const cont = document.getElementById('continue');
    const contList = document.getElementById('contCards');
    let kind = 'all';

    const params = new URLSearchParams(location.search);
    const wantRegion = params.get('region');
    if (wantRegion && [...region.options].some(o => o.value === wantRegion)) region.value = wantRegion;
    const h = location.hash.slice(1);
    if (['primary', 'secondary', 'activity'].includes(h)) kind = h;
    segs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === kind)));

    const stepsDone = (slug, total) => {
      const p = prog[slug];
      return p && Array.isArray(p.s) ? Math.min(p.s.length, total) : 0;
    };
    const inProgress = c => !done.has(c.dataset.slug) && stepsDone(c.dataset.slug, +c.dataset.steps || 0) > 0;

    function paintCard(c) {
      const slug = c.dataset.slug, total = +c.dataset.steps || 0;
      const d = done.has(slug);
      c.classList.toggle('is-done', d);
      c.querySelector('.tick').hidden = !d;
      const bar = c.querySelector('.cprog');
      const got = stepsDone(slug, total);
      const show = !d && got > 0 && total > 0;
      bar.hidden = !show;
      if (show) {
        bar.querySelector('i').style.width = Math.round(100 * got / total) + '%';
        bar.title = got + ' of ' + total + ' steps';
      }
      const stat = c.querySelector('.cstat');
      stat.hidden = !show;
      stat.textContent = show ? got + ' of ' + total + ' steps done' : '';
    }
    function marks() {
      // Pick up where you left off: guides with ticked steps, most recent first.
      const seen = new Set();
      const started = groupCards.filter(c => inProgress(c) && !seen.has(c.dataset.slug) && seen.add(c.dataset.slug))
        .sort((a, b) => ((prog[b.dataset.slug] || {}).t || 0) - ((prog[a.dataset.slug] || {}).t || 0))
        .slice(0, 4);
      contList.replaceChildren(...started.map(c => { const k = c.cloneNode(true); k.hidden = false; return k; }));
      cont.dataset.has = started.length ? '1' : '';
      allCards().forEach(paintCard);

      const quests = new Set(groupCards.filter(c => c.dataset.kind !== 'activity').map(c => c.dataset.slug));
      const n = [...quests].filter(s => done.has(s)).length;
      document.getElementById('progress').hidden = n === 0;
      document.getElementById('bar').style.width = (100 * n / quests.size) + '%';
      document.getElementById('ptext').innerHTML = '<b>' + n + '</b> of ' + quests.size + ' quests done';

      // The next main-story quest, once someone has started the story.
      const story = groupCards.filter(c => c.dataset.kind === 'primary');
      const next = story.find(c => !done.has(c.dataset.slug));
      const begun = story.some(c => done.has(c.dataset.slug) || inProgress(c));
      const nu = document.getElementById('nextup');
      nu.hidden = !begun;
      if (begun) {
        nu.replaceChildren();
        if (next) {
          nu.append('Next in the story: ');
          const a = document.createElement('a');
          a.href = next.querySelector('a').getAttribute('href');
          a.textContent = next.querySelector('h3').textContent + ' →';
          nu.append(a);
        } else nu.textContent = 'You finished the main story. Well done!';
      }
    }
    function apply() {
      const term = q.value.trim().toLowerCase();
      const r = region.value;
      const filtering = !!(term || r || kind !== 'all' || hideDone.checked);
      if (latest) latest.hidden = filtering;
      cont.hidden = filtering || !cont.dataset.has;
      let shown = 0;
      const seen = new Set();
      groupCards.forEach(c => {
        const ok = (kind === 'all' || c.dataset.kind === kind) &&
          (!r || c.dataset.regions.split('|').includes(r)) &&
          (!hideDone.checked || !done.has(c.dataset.slug)) &&
          (!term || term.split(/\s+/).every(w => c.dataset.search.includes(w)));
        c.hidden = !ok;
        if (ok && !seen.has(c.dataset.slug)) { shown++; seen.add(c.dataset.slug); }
      });
      document.querySelectorAll('.region').forEach(el => { el.hidden = !el.querySelector('.card:not([hidden])'); });
      document.querySelectorAll('.group').forEach(el => { el.hidden = !el.querySelector('.card:not([hidden])'); });
      document.getElementById('count').textContent = filtering ? shown + (shown === 1 ? ' guide' : ' guides') : '';
      document.getElementById('empty').hidden = shown > 0;
    }
    segs.forEach(b => b.addEventListener('click', () => {
      kind = b.dataset.kind;
      segs.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      apply();
    }));
    q.addEventListener('input', apply);
    region.addEventListener('change', apply);
    hideDone.addEventListener('change', apply);
    document.getElementById('clear').addEventListener('click', () => {
      q.value = ''; region.value = ''; hideDone.checked = false; kind = 'all';
      segs.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.kind === 'all')));
      apply();
    });
    // Coming back from a guide (also from the back/forward cache), or ticks made in another tab.
    window.addEventListener('pageshow', () => { reload(); marks(); apply(); });
    window.addEventListener('storage', e => { if (e.key === DONE_KEY || e.key === PROG_KEY || e.key === null) { reload(); marks(); apply(); } });

    // ---- backup and restore: a small file, for after clearing site data or for another device ----
    const saveMsg = document.getElementById('saveMsg');
    const say = t => { saveMsg.textContent = t; saveMsg.hidden = false; };
    document.getElementById('backup').addEventListener('click', () => {
      reload();
      const data = { app: 'dragonwilds-quests', version: 1, saved: new Date().toISOString(), done: [...done], progress: prog };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
      a.download = 'dragonwilds-quests-progress-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      say('Backup downloaded. "Restore a backup" brings it back, here or in another browser.');
    });
    const file = document.getElementById('restoreFile');
    document.getElementById('restore').addEventListener('click', () => file.click());
    file.addEventListener('change', () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      if (f.size > 1e6) { say("That file is too big to be a quest guide backup."); return; }
      f.text().then(text => {
        let data = null;
        try { data = JSON.parse(text); } catch (e) { /* not JSON */ }
        if (!data || data.app !== 'dragonwilds-quests') { say("That file isn't a quest guide backup."); return; }
        // Added to what's here, never replacing it: ticks from both are kept.
        reload();
        let quests = 0, guides = 0;
        asArray(data.done).forEach(s => { if (!done.has(s)) { done.add(s); quests++; } });
        const from = data.progress && typeof data.progress === 'object' && !Array.isArray(data.progress) ? data.progress : {};
        Object.keys(from).forEach(slug => {
          const b = from[slug];
          if (!b || typeof b !== 'object') return;
          const a = prog[slug] && typeof prog[slug] === 'object' ? prog[slug] : {};
          const s = new Set(asArray(a.s)), i = new Set(asArray(a.i));
          const before = s.size + i.size;
          asArray(b.s).forEach(x => s.add(x));
          asArray(b.i).forEach(x => i.add(x));
          if (s.size + i.size === before) return;
          prog[slug] = { s: [...s], i: [...i], t: Math.max(+a.t || 0, +b.t || 0) || Date.now() };
          guides++;
        });
        migrate(); // a backup from before a guide moved
        saveDone(); saveProg();
        marks(); apply();
        say(quests || guides
          ? 'Restored: ' + quests + (quests === 1 ? ' quest' : ' quests') + ' marked done and ticks in ' + guides + (guides === 1 ? ' guide' : ' guides') + '.'
          : 'Nothing new in that backup: this browser already has all of it.');
      }, () => say("Couldn't read that file."));
    });
    window.addEventListener('keydown', e => {
      if (e.key === '/' && !typing()) { e.preventDefault(); q.focus(); }
    });
    marks(); apply();
    if (kind !== 'all' || region.value) document.getElementById('filters').scrollIntoView();
  }

  // ================= guide page =================
  function guide(slug) {
    const steps = [...document.querySelectorAll('.step[data-step]')];
    const needs = [...document.querySelectorAll('.need[data-need]')];
    const stepIds = new Set(steps.map(s => s.dataset.step));
    const needIds = new Set(needs.map(n => n.dataset.need));
    const entry = prog[slug] && typeof prog[slug] === 'object' ? prog[slug] : {};
    // Ticks for lines the wiki has since reworded are dropped.
    const sset = new Set(asArray(entry.s).filter(id => stepIds.has(id)));
    const iset = new Set(asArray(entry.i).filter(id => needIds.has(id)));
    const persist = () => {
      if (!sset.size && !iset.size) delete prog[slug];
      else prog[slug] = { s: [...sset], i: [...iset], t: Date.now() };
      saveProg();
    };

    // ---- done button ----
    const doneBtn = document.getElementById('doneBtn');
    const paintDone = () => {
      const d = done.has(slug);
      doneBtn.setAttribute('aria-pressed', String(d));
      doneBtn.querySelector('.lbl').textContent = d ? 'Done' : 'Mark as done';
    };
    // What each guide needs fully done first (from the wiki's Requirements), with titles.
    let graph = {};
    try { graph = JSON.parse(document.getElementById('requires').textContent) || {}; } catch (e) { /* older page */ }
    // Everything this guide needs, and what those need in turn, earliest first.
    const needed = () => {
      const out = [], seen = new Set([slug]);
      const walk = s => ((graph[s] || {}).r || []).forEach(x => { if (!seen.has(x)) { seen.add(x); walk(x); out.push(x); } });
      walk(slug);
      return out;
    };
    const names = list => {
      const t = list.map(s => (graph[s] || {}).t || s);
      return t.length < 2 ? t.join('') : t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1];
    };
    // Marks this guide done along with the ones it needs that weren't yet, and returns those.
    const markDone = () => {
      const also = needed().filter(s => !done.has(s));
      done.add(slug);
      also.forEach(s => done.add(s));
      saveDone(); paintDone();
      return also;
    };
    const unmark = list => { list.forEach(s => done.delete(s)); saveDone(); paintDone(); };
    const alsoMsg = also => 'Also marked ' + names(also) + ' done, as this one needs ' + (also.length === 1 ? 'it' : 'them') + '.';
    doneBtn.addEventListener('click', () => {
      if (done.has(slug)) { unmark([slug]); return; }
      burst(doneBtn);
      const also = markDone();
      if (also.length) toast(alsoMsg(also), 'Undo', () => unmark(also));
    });
    paintDone();

    // ---- toast and confetti ----
    let toastTimer = 0;
    function toast(msg, action, fn) {
      let t = document.getElementById('toast');
      if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
      t.replaceChildren();
      const span = document.createElement('span'); span.textContent = msg; t.append(span);
      if (action) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = action;
        b.addEventListener('click', () => { fn(); t.classList.remove('show'); });
        t.append(b);
      }
      t.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove('show'), 7000);
    }
    function burst(from) {
      if (reduceMotion) return;
      const c = document.createElement('canvas');
      c.className = 'confetti';
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = innerWidth * dpr; c.height = innerHeight * dpr;
      document.body.append(c);
      const x = c.getContext('2d');
      x.scale(dpr, dpr);
      const r = from ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
      const ox = r.left + r.width / 2, oy = r.top + r.height / 2;
      const colors = ['#e9a948', '#d23c2a', '#2e8b57', '#5aa2ff', '#ffdd00', '#b06bff'];
      const ps = Array.from({ length: 140 }, () => {
        const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 8;
        return { x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, s: 4 + Math.random() * 5, r: Math.random() * 6, vr: Math.random() * .3 - .15, c: colors[(Math.random() * colors.length) | 0] };
      });
      const t0 = performance.now();
      (function frame(t) {
        const age = t - t0;
        x.clearRect(0, 0, innerWidth, innerHeight);
        ps.forEach(p => {
          p.vy += .28; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
          x.save(); x.globalAlpha = Math.max(0, 1 - age / 2200); x.translate(p.x, p.y); x.rotate(p.r);
          x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
        });
        if (age < 2200) requestAnimationFrame(frame); else c.remove();
      })(t0);
    }

    // ---- reading progress line ----
    const readbar = document.createElement('div');
    readbar.className = 'readbar';
    readbar.innerHTML = '<i></i>';
    document.body.append(readbar);

    // ---- steps ----
    const startBtn = document.getElementById('startBtn');
    let follow = null;
    steps.forEach((el, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'stepchk';
      b.innerHTML = '<span>' + (k + 1) + '</span>';
      b.title = 'Tick this step. Shift-click ticks every step up to here.';
      el.insertBefore(b, el.firstChild);
      if (el.tagName === 'LI') el.parentElement.classList.add('has-steps');
      b.addEventListener('click', e => {
        const wasAll = sset.size === steps.length;
        const on = !sset.has(el.dataset.step);
        if (on && e.shiftKey) steps.slice(0, k + 1).forEach(s => sset.add(s.dataset.step));
        else if (on) sset.add(el.dataset.step);
        else sset.delete(el.dataset.step);
        persist();
        paintSteps();
        if (!wasAll && sset.size === steps.length) finished(b);
      });
    });
    const nextStep = () => steps.find(s => !sset.has(s.dataset.step));
    function paintSteps() {
      const next = nextStep();
      steps.forEach((el, k) => {
        const on = sset.has(el.dataset.step);
        el.classList.toggle('checked', on);
        el.classList.toggle('next', el === next);
        const b = el.querySelector(':scope > .stepchk');
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', 'Step ' + (k + 1) + (on ? ', done. Untick' : ': tick when done'));
      });
      if (startBtn) {
        const lbl = startBtn.querySelector('.lbl');
        if (!sset.size) lbl.textContent = 'Start the walkthrough';
        else if (next) lbl.textContent = 'Continue from step ' + (steps.indexOf(next) + 1);
        else lbl.textContent = 'All ' + steps.length + ' steps done';
      }
      if (follow) follow.paint();
    }
    function finished(from) {
      burst(from);
      if (!done.has(slug)) {
        const also = markDone();
        toast('Quest complete! Marked as done.' + (also.length ? ' ' + alsoMsg(also) : ''), 'Undo', () => unmark([slug, ...also]));
      } else toast('Every step done. Nice work!');
    }
    function goNext() {
      const n = nextStep();
      if (!n) { scrollTo(document.getElementById('top')); return; }
      scrollTo(n, 'center');
      n.classList.remove('flash');
      void n.offsetWidth;
      n.classList.add('flash');
    }
    if (startBtn) startBtn.addEventListener('click', e => {
      if (!sset.size) return; // first time: the link goes to the walkthrough heading
      e.preventDefault();
      goNext();
    });

    // ---- items to bring ----
    const mirror = new Map(); // item id -> its line in the bag panel
    let needCount = null;
    if (needs.length) {
      const row = needs[0].closest('.qd-row');
      const key = row && row.querySelector('.qd-k');
      if (key) {
        needCount = document.createElement('span');
        needCount.className = 'needcount';
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'copylist';
        copy.textContent = 'Copy list';
        copy.addEventListener('click', () => {
          const lines = needs.map(li => { const k = li.cloneNode(true); k.querySelectorAll('button').forEach(b => b.remove()); return '- ' + k.textContent.replace(/\s+/g, ' ').trim(); });
          const txt = document.title.split(' · ')[0] + ', items to bring:\n' + lines.join('\n');
          const ok = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy list'; }, 1600); };
          if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => {});
        });
        key.append(needCount, copy);
      }
    }
    const toggleNeed = id => { if (iset.has(id)) iset.delete(id); else iset.add(id); persist(); paintNeeds(); };
    needs.forEach(li => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'needchk';
      li.insertBefore(b, li.firstChild);
      li.parentElement.classList.add('has-needs');
      b.addEventListener('click', () => toggleNeed(li.dataset.need));
    });
    function paintNeeds() {
      needs.forEach(li => {
        const on = iset.has(li.dataset.need);
        li.classList.toggle('got', on);
        const b = li.querySelector(':scope > .needchk');
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? 'Got it. Untick' : 'Tick when you have it');
        const m = mirror.get(li.dataset.need);
        if (m) { m.classList.toggle('got', on); m.querySelector('button').setAttribute('aria-pressed', String(on)); }
      });
      if (needCount) needCount.textContent = iset.size + ' / ' + needs.length + ' packed';
      if (follow) follow.paint();
    }

    // ---- the follow bar ----
    if (steps.length || needs.length) {
      const bar = document.createElement('div');
      bar.className = 'follow';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Your progress in this guide');
      bar.innerHTML =
        (steps.length ? '<div class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15.5"/><circle class="fg" cx="18" cy="18" r="15.5"/></svg><span class="pct"></span></div>' +
          '<div class="ftext"><b class="fstep"></b><small class="fsect"></small></div>' +
          '<button type="button" class="fbtn primary fgo">Continue</button>' : '<div class="ftext"><b>Items to bring</b><small class="fsect"></small></div>') +
        (needs.length ? '<button type="button" class="fbtn fbag" aria-expanded="false"><img src="../img/icons/chest.png" alt="" width="48" height="48"> <span class="fbagn"></span></button>' : '') +
        '<button type="button" class="fbtn icon ftop" aria-label="Back to top">↑</button>' +
        (needs.length ? '<div class="bag" hidden><p>Items to bring</p><ul></ul></div>' : '');
      document.body.append(bar);
      const C = 2 * Math.PI * 15.5;
      const fg = bar.querySelector('.fg');
      if (fg) { fg.style.strokeDasharray = C; fg.style.strokeDashoffset = C; }
      const bag = bar.querySelector('.bag');
      const bagBtn = bar.querySelector('.fbag');
      if (bag) {
        const ul = bag.querySelector('ul');
        needs.forEach(li => {
          const item = document.createElement('li');
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'needchk';
          b.addEventListener('click', () => toggleNeed(li.dataset.need));
          const label = li.cloneNode(true);
          label.querySelectorAll('button').forEach(x => x.remove());
          label.querySelectorAll('img').forEach(x => x.remove());
          const span = document.createElement('span');
          span.textContent = label.textContent.replace(/\s+/g, ' ').trim();
          b.setAttribute('aria-label', span.textContent);
          item.append(b, span);
          ul.append(item);
          mirror.set(li.dataset.need, item);
        });
        const openBag = open => { bag.hidden = !open; bagBtn.setAttribute('aria-expanded', String(open)); };
        bagBtn.addEventListener('click', () => openBag(bag.hidden));
        document.addEventListener('click', e => { if (!bag.hidden && !bar.contains(e.target)) openBag(false); });
        window.addEventListener('keydown', e => { if (e.key === 'Escape') openBag(false); });
      }
      const go = bar.querySelector('.fgo');
      if (go) go.addEventListener('click', goNext);
      bar.querySelector('.ftop').addEventListener('click', () => scrollTo(document.getElementById('top')));
      follow = {
        paint() {
          if (steps.length) {
            const n = sset.size, next = nextStep();
            bar.querySelector('.pct').textContent = n;
            fg.style.strokeDashoffset = C * (1 - n / steps.length);
            bar.querySelector('.fstep').textContent = next ? 'Step ' + (steps.indexOf(next) + 1) + ' of ' + steps.length : 'All ' + steps.length + ' steps done';
            go.textContent = !n ? 'Start' : next ? 'Continue' : 'Top';
            bar.classList.toggle('complete', !next);
          }
          if (bagBtn) bar.querySelector('.fbagn').textContent = iset.size + '/' + needs.length;
        },
        sect(t) { const s = bar.querySelector('.fsect'); if (s.textContent !== t) s.textContent = t; },
      };
      // Shown once the header is scrolled away.
      const hero = document.querySelector('.ghero');
      if ('IntersectionObserver' in window && hero) {
        new IntersectionObserver(es => es.forEach(e => bar.classList.toggle('show', !e.isIntersecting))).observe(hero);
      } else bar.classList.add('show');
      document.body.classList.add('has-follow');
    }

    // Where am I: the section under the top of the screen (for the follow bar and the
    // contents list), and how far down the page.
    const heads = [...document.querySelectorAll('.content section > h2, .content section > h3, .content section > h4')];
    const idOf = a => { try { return decodeURIComponent(a.hash.slice(1)); } catch (e) { return ''; } };
    const tocLinks = [...document.querySelectorAll('.toc a')].map(a => ({ a, el: document.getElementById(idOf(a)), sub: !!a.closest('ol ol') })).filter(x => x.el);
    let ticking = false;
    function onScroll() {
      ticking = false;
      const max = document.documentElement.scrollHeight - innerHeight;
      readbar.firstChild.style.width = (max > 0 ? Math.min(100, 100 * scrollY / max) : 0) + '%';
      if (follow) {
        let cur = '';
        for (const h of heads) { if (h.getBoundingClientRect().top < 140) cur = h.textContent.trim(); else break; }
        follow.sect(cur);
      }
      let top = null, sub = null;
      for (const t of tocLinks) {
        if (t.el.getBoundingClientRect().top >= 160) continue;
        if (t.sub) sub = t; else { top = t; sub = null; }
      }
      if (!top && tocLinks.length) top = tocLinks.find(t => !t.sub);
      tocLinks.forEach(t => t.a.classList.toggle('on', t === top || t === sub));
    }
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('keydown', e => {
      if (typing() || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'n' || e.key === 'N') && steps.length) { e.preventDefault(); goNext(); }
    });
    paintSteps(); paintNeeds(); onScroll();

    // ---- folded sections open when linked to ----
    function openHash() {
      let id = '';
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
      const el = id && document.getElementById(id);
      const d = el && (el.tagName === 'DETAILS' ? el : el.closest('details'));
      if (d && !d.open) { d.open = true; el.scrollIntoView(); }
    }
    window.addEventListener('hashchange', openHash);
    openHash();

    // ---- picture viewer ----
    const box = document.getElementById('lightbox');
    const boxImg = box.querySelector('img');
    document.addEventListener('click', e => {
      const a = e.target.closest('a.zoom');
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      boxImg.src = a.href;
      boxImg.alt = (a.querySelector('img') || {}).alt || '';
      box.hidden = false;
      box.querySelector('button').focus();
    });
    const close = () => { box.hidden = true; boxImg.removeAttribute('src'); };
    box.addEventListener('click', close);
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });

    // ---- maps: the wiki's world map (tiles from the penguin map) ----
    const TILES = 'https://joaopmsilva.github.io/dragonwilds-penguins/tiles/{z}/{x}_{y}.png';
    const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min';
    const mult = 6144 / 420000 / 16, offX = 11075, offY = 117685;
    let kit = null;
    function newMap(el, opts) {
      if (!kit) {
        const crs = L.extend({}, L.CRS.Simple, {
          projection: L.Projection.LonLat,
          transformation: new L.Transformation(mult, mult * offX, mult, mult * offY),
        });
        kit = { crs, bounds: L.latLngBounds([[-offY, -offX], [420000 - offY, 420000 - offX]]) };
      }
      const map = L.map(el, Object.assign({ crs: kit.crs, maxBounds: kit.bounds.pad(0.1), minZoom: 0, maxZoom: 6, zoomSnap: 1, attributionControl: false }, opts));
      L.tileLayer(TILES, { minNativeZoom: 0, maxNativeZoom: 4, maxZoom: 6, bounds: kit.bounds, noWrap: true }).addTo(map);
      return map;
    }
    const pinIcon = () => L.divIcon({ className: '', html: '<div class="qpin"></div>', iconSize: [18, 18], iconAnchor: [9, 9], popupAnchor: [0, -8] });
    const fit = (map, pts) => {
      if (pts.length === 1) map.setView(pts[0], 3);
      else map.fitBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 4 });
    };
    // Pages without a map of their own load Leaflet the first time a pin is opened.
    let leafletP = null;
    const leaflet = () => leafletP || (leafletP = window.L ? Promise.resolve() : new Promise((res, rej) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = LEAFLET + '.css';
      document.head.append(css);
      const s = document.createElement('script');
      s.src = LEAFLET + '.js';
      s.onload = () => res();
      s.onerror = () => { leafletP = null; css.remove(); s.remove(); rej(new Error('Leaflet')); };
      document.head.append(s);
    }));

    // ---- where things are: the pin after a link to an NPC, monster or place opens a map ----
    let where = [];
    try { where = JSON.parse((document.getElementById('where') || {}).textContent || '[]') || []; } catch (e) { /* an older page */ }
    if (where.length) {
      let wbox = null, wmap = null, opener = null;
      const shut = () => {
        if (!wbox || wbox.hidden) return;
        wbox.hidden = true;
        if (wmap) { wmap.remove(); wmap = null; }
        if (opener) opener.focus();
      };
      const box = () => {
        if (wbox) return wbox;
        wbox = document.createElement('div');
        wbox.className = 'wherebox';
        wbox.hidden = true;
        wbox.innerHTML = '<div class="wb" role="dialog" aria-modal="true" aria-labelledby="wbT">' +
          '<div class="wb-head"><div><b id="wbT"></b><small class="wb-sub"></small></div><button type="button" class="wb-x" aria-label="Close">×</button></div>' +
          '<div class="wb-map"></div><p class="wb-foot"></p></div>';
        document.body.append(wbox);
        wbox.addEventListener('click', e => { if (e.target === wbox || e.target.closest('.wb-x')) shut(); });
        window.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
        return wbox;
      };
      const wikiLink = t => {
        const a = document.createElement('a');
        a.href = 'https://dragonwilds.runescape.wiki/w/' + encodeURIComponent(t.replace(/ /g, '_'));
        a.target = '_blank'; a.rel = 'noopener';
        a.textContent = t;
        return a;
      };
      function show(p, from) {
        opener = from;
        const b = box();
        b.querySelector('#wbT').textContent = p.t;
        const n = p.m.length;
        b.querySelector('.wb-sub').textContent = p.in ? 'In ' + p.in : n > 1 ? n + ' places' : '';
        const foot = b.querySelector('.wb-foot');
        foot.replaceChildren();
        const how = p.game === 1 ? 'where the game\'s own map names it.' : p.game === 2 ? 'where it is in the game\'s files.' : 'where the wiki\'s map has it.';
        if (p.in) foot.append('The wiki says ' + p.t + ' is in ' + p.in + '. The pin shows ' + p.in + ', ' + how + ' ');
        else if (p.game) foot.append('The pin shows ' + how.charAt(0).toUpperCase() + how.slice(1) + ' ');
        else foot.append('From the map on the wiki\'s ');
        if (p.in || p.game) foot.append('More on the wiki: ', wikiLink(p.t), '.');
        else foot.append(wikiLink(p.t), ' page.');
        b.hidden = false;
        b.querySelector('.wb-x').focus();
        const el = b.querySelector('.wb-map');
        el.replaceChildren();
        leaflet().then(() => {
          if (b.hidden) return;
          if (wmap) wmap.remove();
          wmap = newMap(el, {});
          // A few pins are labelled on the map, so you can tell which is which at a glance.
          const few = p.m.length <= 8;
          const pts = p.m.map(m => {
            const ll = L.latLng(m[1], m[0]);
            const mk = L.marker(ll, { icon: pinIcon(), title: m[2] || p.in || p.t }).addTo(wmap);
            const label = few && [m[2], m[3], p.in].find(s => s && s.length <= 40);
            if (label) mk.bindTooltip(label, { permanent: true, direction: 'right', offset: [10, 0], className: 'wb-label' });
            const pop = document.createElement('div');
            const t = document.createElement('span');
            t.className = 'pop-t';
            t.textContent = m[2] || p.in || p.t;
            pop.append(t);
            if (m[3]) pop.append(m[3]);
            mk.bindPopup(pop, { maxWidth: 260 });
            return ll;
          });
          fit(wmap, pts);
        }, () => { el.textContent = 'The map couldn\'t load. Check your connection and try again.'; });
      }
      document.addEventListener('click', e => {
        const btn = e.target.closest('button.where');
        if (!btn) return;
        const p = where[+btn.dataset.w];
        if (p) show(p, btn);
      });
    }

    // ---- the map beside the guide (wide screens): the places in the part you're reading ----
    const side = document.querySelector('.sidemap');
    const wide = window.matchMedia('(min-width: 1280px)');
    if (side && where.length) {
      const COLORS = ['#e07b24', '#2f7fd8', '#2e9b62', '#c8457a', '#8a5cd0', '#1f9aa8'];
      const ONE = COLORS[0];
      const wrap = side.closest('.gwrap');
      const label = side.querySelector('.sm-where');
      const names = side.querySelector('.sm-names');
      const foot = side.querySelector('.sm-foot');
      const el = side.querySelector('.sm-map');
      const modeBtns = [...side.querySelectorAll('.sm-mode button')];
      const BLOCK = 'li, p, tr, .qd-row, dd, dt, figcaption, h3, h4';
      const stepList = [...document.querySelectorAll('.step[data-step]')];
      // What to call a part of the guide: its section, and its step or detail.
      const nameOf = at => {
        const parts = [];
        const sec = at.closest('section, details');
        const h = sec && sec.querySelector('h2');
        if (h) parts.push(h.textContent.trim());
        const step = at.closest('.step[data-step]');
        const row = at.closest('.qd-row');
        if (step) parts.push('Step ' + (stepList.indexOf(step) + 1));
        else if (row) parts.push((row.querySelector('.qd-k').firstChild || {}).textContent || '');
        return parts.filter(Boolean).join(' · ') || 'Introduction';
      };
      // Each paragraph, step or line with names on the map, in page order.
      const blocks = [], byEl = new Map();
      const itemOf = w => +w.querySelector('button.where').dataset.w;
      document.querySelectorAll('.content .wpin').forEach(w => {
        const b = w.querySelector('button.where');
        if (!b || !where[+b.dataset.w]) return;
        const at = w.closest(BLOCK) || w.parentElement;
        let blk = byEl.get(at);
        if (!blk) { blk = { el: at, items: [], spans: [], name: nameOf(at) }; byEl.set(at, blk); blocks.push(blk); }
        if (!blk.items.includes(itemOf(w))) blk.items.push(itemOf(w));
        blk.spans.push(w);
      });
      // The whole guide: its people and places (things with a few spots, not every rat).
      const allItems = (() => {
        const few = where.map((_, i) => i).filter(i => where[i].m.length <= 6);
        return few.length ? few : where.map((_, i) => i);
      })();

      let map = null, layer = null, shown = '';
      let mode = 'step', current = null, upcoming = false;
      let focus = null, focusFromChip = false, restore = 0, hoverBlk = null;

      // The part being read: of those on screen, the one nearest a line a third of the way
      // down; with none on screen, the next one below (or the last one above).
      function pick() {
        const line = Math.min(innerHeight * 0.35, 280);
        let best = null, bestD = Infinity, above = null, below = null;
        for (const b of blocks) {
          const r = b.el.getBoundingClientRect();
          if (!r.height) continue; // in a folded section
          if (r.bottom <= 0) { above = b; continue; }
          if (r.top >= innerHeight) { below = below || b; continue; }
          const d = r.top > line ? r.top - line : r.bottom < line ? line - r.bottom : 0;
          if (d < bestD) { best = b; bestD = d; }
        }
        upcoming = !best && !!below;
        return best || below || above;
      }

      const pinIcon = (c, big) => big
        ? L.divIcon({ className: '', html: '<svg class="smpin" width="26" height="34" viewBox="0 0 26 34" aria-hidden="true"><path d="M13 1.5C6.6 1.5 1.5 6.6 1.5 13c0 8.3 11.5 19.5 11.5 19.5S24.5 21.3 24.5 13C24.5 6.6 19.4 1.5 13 1.5z" fill="' + c + '" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13" r="4.3" fill="#fff"/></svg>', iconSize: [26, 34], iconAnchor: [13, 33], tooltipAnchor: [10, -20], popupAnchor: [0, -30] })
        : L.divIcon({ className: '', html: '<div class="smdot" style="background:' + c + '"></div>', iconSize: [12, 12], iconAnchor: [6, 6], tooltipAnchor: [6, 0], popupAnchor: [0, -6] });

      function chip(i, c, dim) {
        const p = where[i];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sm-chip' + (dim ? ' dim' : '') + (focus === i ? ' on' : '');
        b.style.setProperty('--c', c);
        b.setAttribute('aria-pressed', String(focus === i));
        b.title = focus === i ? 'Show them all again' : 'Show only ' + p.t;
        b.innerHTML = '<i></i><span></span>' + (p.m.length > 1 ? '<small></small>' : '');
        b.children[1].textContent = p.t;
        if (p.m.length > 1) b.children[2].textContent = p.m.length;
        b.addEventListener('click', () => {
          clearTimeout(restore);
          if (focus === i) { focus = null; focusFromChip = false; } else { focus = i; focusFromChip = true; }
          render();
        });
        return b;
      }

      function render() {
        // What to show: the part being read (or the whole guide), and one thing in it when a
        // name is hovered or picked.
        // (While a name is hovered, its own part.)
        const ctx = mode === 'step' ? hoverBlk || current : null;
        const base = mode === 'all' ? allItems : ctx ? ctx.items : [];
        // A colour each; one whose spots all lie under another's pins takes that pin's colour.
        const colors = new Map(), at = new Map();
        let next = 0;
        base.forEach(i => {
          const ids = where[i].m.map(m => m[0] + ',' + m[1]);
          const c = mode === 'all' ? ONE : ids.every(id => at.has(id)) ? at.get(ids[0]) : COLORS[next++ % COLORS.length];
          colors.set(i, c);
          ids.forEach(id => { if (!at.has(id)) at.set(id, c); });
        });
        const colorOf = i => colors.get(i) || COLORS[0];
        const items = focus != null ? [focus] : base;
        const key = [mode, focus, ctx ? blocks.indexOf(ctx) : -1, upcoming && !hoverBlk].join('|');
        if (key === shown) return;
        shown = key;

        // Above the map: which part this is, and the names in it.
        label.textContent = mode === 'all' ? 'The whole guide' : ctx ? (upcoming && !hoverBlk ? 'Coming up · ' : '') + ctx.name : '';
        const listed = focus != null && !base.includes(focus) ? [focus] : base;
        names.replaceChildren(...listed.map(i => chip(i, colorOf(i), focus != null && focus !== i)));

        // In the guide: the part on the map, and its names in their pins' colours.
        document.querySelectorAll('.map-on').forEach(e => e.classList.remove('map-on'));
        document.querySelectorAll('.wpin.mapped').forEach(w => { w.classList.remove('mapped'); w.style.removeProperty('--c'); });
        if (ctx) {
          ctx.el.classList.add('map-on');
          ctx.spans.forEach(w => {
            const i = itemOf(w);
            if (items.includes(i)) { w.classList.add('mapped'); w.style.setProperty('--c', colorOf(i)); }
          });
        }
        document.querySelectorAll('.content .wpin:hover').forEach(w => { w.classList.add('mapped'); w.style.setProperty('--c', colorOf(itemOf(w))); });

        // Below the map: which pins only mark the area (the wiki gives a place, not a spot),
        // or how to use it.
        const rough = mode === 'step' ? items.map(i => where[i]).filter(p => p.in) : [];
        foot.textContent = rough.length
          ? rough.map(p => p.t + ' is somewhere in ' + p.in + ' (the wiki doesn\'t say where exactly).').join(' ')
          : mode === 'all' ? 'The people and places in this guide. Pick a name to see only that one.'
            : 'Hover over a name in the guide to see only that one.';

        if (!map) return;
        layer.clearLayers();
        const spots = new Map();
        items.forEach(i => {
          const p = where[i];
          p.m.forEach(m => {
            const id = m[0] + ',' + m[1];
            let s = spots.get(id);
            if (!s) { s = { m, c: colorOf(i), labels: [], pops: [] }; spots.set(id, s); }
            const sub = [m[2], m[3]].find(x => x && x.length <= 40);
            const lab = p.m.length === 1 ? (p.in ? p.t + ', in ' + p.in : p.t) : (items.length > 1 ? p.t + (sub ? ' · ' + sub : '') : sub || p.t);
            if (!s.labels.includes(lab)) s.labels.push(lab);
            if (m[3]) s.pops.push([m[2] || p.t, m[3]]);
          });
        });
        const total = spots.size, big = total <= 40, permanent = total <= (mode === 'all' ? 12 : 8);
        const pts = [];
        // "Ceridwen, in Fynedfa" says all that "Fynedfa" would.
        spots.forEach(s => { s.text = s.labels.filter(l => !s.labels.some(o => o !== l && o.endsWith(', in ' + l))).join(' / '); });
        // A label that would be on several pins ("Fairy Ring" six times) tells them apart from
        // nothing, so those show on hover only.
        const seen = new Map();
        spots.forEach(s => seen.set(s.text, (seen.get(s.text) || 0) + 1));
        spots.forEach(s => {
          const ll = L.latLng(s.m[1], s.m[0]);
          pts.push(ll);
          const mk = L.marker(ll, { icon: pinIcon(s.c, big), keyboard: false });
          mk.bindTooltip(s.text, { permanent: permanent && seen.get(s.text) === 1, direction: 'right', className: 'wb-label' });
          if (s.pops.length) {
            const pop = document.createElement('div');
            s.pops.forEach(([t, d]) => { const h = document.createElement('span'); h.className = 'pop-t'; h.textContent = t; pop.append(h, d); });
            mk.bindPopup(pop, { maxWidth: 260 });
          }
          layer.addLayer(mk);
        });
        if (!pts.length) return;
        const animate = !reduceMotion;
        // Zoomed out enough to see the way there.
        if (pts.length === 1) map.setView(pts[0], 2, { animate });
        else map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 3, animate });
      }

      function update() {
        if (mode !== 'step') return;
        const b = pick();
        if (b && b !== current) {
          current = b;
          if (focusFromChip) { focus = null; focusFromChip = false; }
        }
        render();
      }
      // Hovering over (or tabbing to) a name shows only that one for a moment.
      const hoverIn = e => {
        const w = e.target.closest && e.target.closest('.content .wpin');
        if (!w || !map) return;
        clearTimeout(restore);
        focus = itemOf(w);
        focusFromChip = false;
        hoverBlk = byEl.get(w.closest(BLOCK) || w.parentElement) || null;
        render();
        w.classList.add('mapped');
      };
      const hoverOut = e => {
        if (!e.target.closest || !e.target.closest('.content .wpin') || focusFromChip) return;
        clearTimeout(restore);
        restore = setTimeout(() => { focus = null; hoverBlk = null; render(); }, 350);
      };
      modeBtns.forEach(b => b.addEventListener('click', () => {
        mode = b.dataset.mode;
        modeBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        focus = null; focusFromChip = false; hoverBlk = null;
        if (mode === 'step') update(); else render();
      }));

      let wired = false;
      function start() {
        if (map || !wide.matches) return;
        leaflet().then(() => {
          if (map) return;
          el.replaceChildren();
          map = newMap(el, { scrollWheelZoom: false, zoomControl: false });
          L.control.zoom({ position: 'bottomright' }).addTo(map);
          layer = L.layerGroup().addTo(map);
          el.addEventListener('click', () => map.scrollWheelZoom.enable(), { once: true });
          shown = ''; current = null;
          update();
          if (wired) return;
          wired = true;
          let ticking = false;
          window.addEventListener('scroll', () => {
            if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); }
          }, { passive: true });
          window.addEventListener('resize', () => { if (map) map.invalidateSize(); update(); });
          document.addEventListener('mouseover', hoverIn);
          document.addEventListener('mouseout', hoverOut);
          document.addEventListener('focusin', hoverIn);
          document.addEventListener('focusout', hoverOut);
          document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { current = null; update(); }));
        }, () => { wrap.classList.add('map-failed'); });
      }
      start();
      if (wide.addEventListener) wide.addEventListener('change', () => { start(); if (map) setTimeout(() => map.invalidateSize(), 50); });
    }

    // ---- the guide's own maps, built when scrolled to ----
    const maps = [...document.querySelectorAll('.qmap')];
    if (!maps.length || !window.L) return;
    function build(el) {
      if (el.dataset.ready || !el.offsetWidth) return;
      el.dataset.ready = '1';
      let data;
      try { data = JSON.parse(el.dataset.map); } catch (e) { return; }
      const map = newMap(el, { scrollWheelZoom: false });
      const pts = [];
      data.markers.forEach(m => {
        const ll = L.latLng(m.y, m.x);
        pts.push(ll);
        const icon = m.icon
          ? L.icon({ iconUrl: '../' + m.icon, iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -14], className: 'qicon' })
          : pinIcon();
        const html = (m.t ? '<span class="pop-t">' + m.t + '</span>' : '') + (m.d || '');
        const mk = L.marker(ll, { icon, title: (m.t || '').replace(/<[^>]+>/g, '') }).addTo(map);
        if (html) mk.bindPopup(html, { maxWidth: 280 });
      });
      fit(map, pts);
      el.addEventListener('click', () => map.scrollWheelZoom.enable(), { once: true });
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.target.offsetWidth) { build(e.target); io.unobserve(e.target); } }), { rootMargin: '300px' });
      maps.forEach(m => io.observe(m));
    } else maps.forEach(build);
    // A map inside a folded section is built when it opens.
    document.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => {
      if (d.open) d.querySelectorAll('.qmap').forEach(build);
    }));
  }
})();
