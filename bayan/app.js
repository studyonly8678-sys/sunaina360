/* منصة بيان — منطق التطبيق */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, n) => shuf(a).slice(0, n);
const strip = h => String(h).replace(/<[^>]+>/g, '');
const ay = s => '<span class="ay">' + esc(s).replace(/\[\[(.+?)\]\]/g, '<mark class="h">$1</mark>') + '</span>';
const plainAy = s => String(s).replace(/\[\[|\]\]/g, '');
const L = id => B.lessons.find(l => l.id === +id);
const U = id => B.units.find(u => u.id === +id);
const app = $('#app');

/* ---------- الحالة والحفظ ---------- */
const KEY = 'bayan-v1';
let S = { v: 1, t: 0, les: {}, mis: {}, exams: [], diag: null, last: 1, known: {}, days: [], ans: 0, right: 0 };
try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); if (r && r.v === 1) S = Object.assign(S, r); } catch (e) {}
let db = null, uid = null, saveTimer = null;
const save = () => {
  S.t = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { if (db && uid) db.doc('data/users/' + uid + '/bayan').set({ s: JSON.stringify(S), t: S.t }).catch(() => {}); }, 1500);
};
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const touchDay = () => { const t = today(); if (!S.days.includes(t)) { S.days.push(t); if (S.days.length > 60) S.days.shift(); } };
(async () => {
  try {
    const c = window.claude; if (!c?.use) return;
    const [d, u] = await Promise.all([c.use('db'), c.use('user')]);
    if (!d || !u) return;
    uid = await u.id(); db = d;
    const snap = await db.doc('data/users/' + uid + '/bayan').get();
    if (snap.exists) {
      const r = snap.data();
      if (r && r.t > S.t) { S = Object.assign(S, JSON.parse(r.s)); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} route(); }
    }
  } catch (e) {}
})();

/* ---------- بنك الأسئلة ---------- */
const POOL = [];
B.lessons.forEach(l => {
  l.quiz.forEach((q, i) => POOL.push({ id: 'L' + l.id + '-' + i, les: l.id, q: q.q, o: q.o, why: q.why }));
  (l.examples || []).forEach((e, i) => {
    const rules = [...new Set(l.examples.map(x => x.r))].filter(r => r !== e.r);
    if (rules.length >= 2) POOL.push({ id: 'E' + l.id + '-' + i, les: l.id, q: 'ما الحكم في الموضع الملوّن؟', ay: e.q, o: [e.r, ...pick(rules, 3)], why: e.w + ' (ص ' + l.p + ').' });
  });
  if (l.act && l.act.k === 'classify') l.act.items.forEach((it, i) => {
    const b = l.act.buckets;
    POOL.push({ id: 'C' + l.id + '-' + i, les: l.id, q: l.act.prompt + ': «' + it[0] + '»', o: [b[it[1]], ...b.filter((_, j) => j !== it[1])], why: 'الجواب: ' + b[it[1]] + ' — راجع الدرس ص ' + l.p + '.' });
  });
});
const mkName = id => B.makharij.find(m => m.id === id).n;
B.letters.forEach(x => {
  const lesson = ['jawf', 'h1', 'h2', 'h3'].includes(x.m) ? 5 : 6;
  const others = B.makharij.filter(m => m.id !== x.m && m.id !== 'kh' && m.id !== 'jawf');
  POOL.push({ id: 'M-' + x.c, les: lesson, q: 'من أين يخرج حرف ' + x.n + ' (' + x.c + ')؟', o: [mkName(x.m), ...pick(others, 3).map(m => m.n)], why: x.n + ' يخرج من: ' + mkName(x.m) + '.' });
  const opp = { 'الهمس': 'الجهر', 'الجهر': 'الهمس', 'الشدة': 'الرخاوة', 'الرخاوة': 'الشدة', 'التوسط': 'الشدة', 'الاستعلاء': 'الاستفال', 'الاستفال': 'الاستعلاء', 'الإطباق': 'الانفتاح', 'الانفتاح': 'الإطباق', 'الإذلاق': 'الإصمات', 'الإصمات': 'الإذلاق' };
  const base = x.s.slice(0, 5); const right = base[Math.floor(Math.random() * 5)];
  const wrong = [...new Set(base.map(s => opp[s]).filter(s => s && !x.s.includes(s)))];
  if (wrong.length >= 3) POOL.push({ id: 'S-' + x.c, les: 8, q: 'أي الصفات التالية من صفات حرف ' + x.n + ' (' + x.c + ')؟', o: [right, ...pick(wrong, 3)], why: 'صفات ' + x.n + ': ' + x.s.join('، ') + '.' });
});
const Q = id => POOL.find(q => q.id === id);

/* ---------- التنقل ---------- */
const NAV = [['home', 'الرئيسية'], ['path', 'مسار التعلم'], ['teacher', 'معلّم البيان'], ['vr', 'الواقع الافتراضي'], ['challenge', 'تحدي السرعة'], ['library', 'المكتبة'], ['makharij', 'مختبر المخارج'], ['lab', 'المختبر الصوتي'], ['bank', 'بنك الأسئلة'], ['cards', 'البطاقات'], ['exams', 'اختباراتي'], ['mistakes', 'سجل الأخطاء'], ['progress', 'التقدم'], ['glossary', 'القاموس'], ['coverage', 'مصفوفة التغطية']];
$('#nav').innerHTML = NAV.map(([h, t]) => '<a href="' + (h === 'vr' ? 'lab3d.html' : '#' + h) + '" data-h="' + h + '">' + t + '</a>').join('');
const UIMG = u => '<img class="uimg" src="img/u' + u + '.jpg" alt="" loading="lazy" onerror="this.remove()">';
const RANKS = [[0, 'مبتدئ'], [300, 'متعلّم'], [1200, 'متمرّس'], [2500, 'متقن'], [4000, 'خبير الأحكام']];
const xp = () => S.right * 10 + B.lessons.filter(l => S.les[l.id]?.m).length * 100 + S.exams.length * 50 + (S.best || 0) * 5;
const rank = () => { const x = xp(); let r = RANKS[0], n = null; RANKS.forEach((k, i) => { if (x >= k[0]) { r = k; n = RANKS[i + 1] || null; } }); return { x, r: r[1], next: n }; };
const streak = () => { let n = 0; const d = new Date(); for (;;) { const k = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); if (S.days.includes(k)) { n++; d.setDate(d.getDate() - 1); } else break; } return n; };
function badges() { const m = B.lessons.filter(l => S.les[l.id]?.m).length; return [['أول خطوة', 'أتقنت أول درس', m >= 1], ['على الطريق', 'أتقنت ٥ دروس', m >= 5], ['نصف الكتاب', 'أتقنت ١٥ درسًا', m >= 15], ['الكتاب كاملًا', 'أتقنت ٣٠ درسًا', m >= 30], ['مئة إجابة', 'أجبت عن ١٠٠ سؤال', S.ans >= 100], ['دقيق', 'دقة ٩٠٪ بعد ٥٠ إجابة', S.ans >= 50 && S.right / S.ans >= .9], ['المثابر', 'ثلاثة أيام متتالية', streak() >= 3], ['سريع البديهة', '١٥ نقطة في تحدي السرعة', (S.best || 0) >= 15], ['خبير المخارج', 'أتقنت وحدة المخارج', [5, 6, 7].every(i => S.les[i]?.m)], ['الممتحَن', 'أدّيت الاختبار النهائي', S.exams.some(e => e.n === 'النهائي')]]; }
$('#themeBtn').onclick = () => { const r = document.documentElement; const dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('bayan-theme', r.dataset.theme); } catch (e) {} };
try { const th = localStorage.getItem('bayan-theme'); if (th) document.documentElement.dataset.theme = th; } catch (e) {}
$('#srchBtn').onclick = () => { location.hash = 'search'; };

const mastered = id => S.les[id]?.m;
const unlocked = id => id === 1 || mastered(id - 1) || mastered(id) || S.les[id]?.open;
const pctDone = () => Math.round(B.lessons.filter(l => mastered(l.id)).length / B.lessons.length * 100);

function route() {
  const h = (location.hash || '#home').slice(1);
  const [v, a, b] = h.split('-');
  $$('#nav a').forEach(x => x.classList.toggle('on', x.dataset.h === v || (v === 'lesson' && x.dataset.h === 'path')));
  const views = { home: vHome, path: vPath, lesson: () => vLesson(+a, +b || 0), teacher: vTeacher, library: () => vLibrary(+a || 1), makharij: vMakharij, lab: vLab, bank: vBank, cards: vCards, exams: vExams, mistakes: vMistakes, progress: vProgress, glossary: vGlossary, search: vSearch, coverage: vCoverage, challenge: vChallenge };
  (views[v] || vHome)();
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);

/* ---------- الرئيسية ---------- */
function rose(p) {
  const R = 118, C = 2 * Math.PI * R;
  let star = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 62 : 96; star += (i ? 'L' : 'M') + (160 + r * Math.cos(a)).toFixed(1) + ' ' + (160 + r * Math.sin(a)).toFixed(1); }
  return '<svg class="rose" viewBox="0 0 320 320" role="img" aria-label="نسبة الإتقان ' + p + '%">' +
    '<g fill="none" stroke="#f1d58e" stroke-width="1.5" opacity=".55"><rect x="78" y="78" width="164" height="164"/><rect x="78" y="78" width="164" height="164" transform="rotate(45 160 160)"/><circle cx="160" cy="160" r="140"/></g>' +
    '<path d="' + star + 'Z" fill="#0d5c4a" stroke="#f1d58e" stroke-width="2"/>' +
    '<circle cx="160" cy="160" r="' + R + '" fill="none" stroke="#ffffff22" stroke-width="10"/>' +
    '<circle cx="160" cy="160" r="' + R + '" fill="none" stroke="#f1d58e" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + (C * p / 100).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 160 160)"/>' +
    '<text x="160" y="158" text-anchor="middle" fill="#fff" font-family="Amiri" font-size="54" font-weight="700">' + ar(p) + '٪</text>' +
    '<text x="160" y="192" text-anchor="middle" fill="#f1d58e" font-family="IBM Plex Sans Arabic" font-size="15">من أبواب الكتاب أتقنتها</text></svg>';
}
function vHome() {
  const p = pctDone(), next = B.lessons.find(l => !mastered(l.id)) || L(30);
  const acc = S.ans ? Math.round(S.right / S.ans * 100) : 0;
  app.innerHTML = '<section class="hero"><div><span class="tag">مبنية على كتاب «ملخص عمدة البيان في تجويد القرآن»</span><h1>بيان — رحلتي في علم التجويد</h1>' +
    '<p>ثلاثون درسًا تغطي أبواب الكتاب كلها، من مبادئ العلم إلى القراء السبعة. لكل درس تهيئة وشرح وأمثلة ملوّنة ونشاط وتدريب واختبار، ومعلّم يحاورك بالصوت والكتابة.</p>' +
    '<div class="row"><a class="btn au" href="#lesson-' + next.id + '">' + (Object.keys(S.les).length ? 'أكمل من حيث توقفت: ' + esc(next.t) : 'ابدأ الدرس الأول') + '</a>' +
    (S.diag ? '' : '<a class="btn g" style="color:#f1d58e;border-color:#f1d58e" href="#exams">ابدأ بالاختبار التشخيصي</a>') + '</div></div>' + rose(p) + '</section>' +
    rankCard(true) + rec() +
    '<div class="stats"><div class="stat"><b>' + ar(B.lessons.filter(l => mastered(l.id)).length) + '/' + ar(30) + '</b>درسًا متقنًا</div><div class="stat"><b>' + ar(acc) + '٪</b>دقة إجاباتك</div><div class="stat"><b>' + ar(Object.keys(S.mis).length) + '</b>سؤالًا للمراجعة</div><div class="stat"><b>' + ar(S.days.length) + '</b>يوم دراسة</div></div>' +
    '<div class="grid">' + [['teacher', 'معلّم البيان', 'حاوره بالكتابة أو بالميكروفون، واطلب شرحًا أبسط أو مثالًا أو اختبارًا شفويًا.'], ['makharij', 'مختبر المخارج', 'رسم تخطيطي للفم والحلق: اضغط على المخرج لترى حروفه، أو اختبر نفسك.'], ['mistakes', 'أحتاج إلى مراجعة', 'أسئلتك الخاطئة تُجمع هنا حتى تجيبها صحيحة مرتين.'], ['exams', 'اختباراتي', 'تشخيصي، واختبار لكل وحدة، واختبار نهائي لكل أبواب الكتاب.'], ['challenge', 'تحدي السرعة', 'ستون ثانية: احكم على العبارات بالصواب أو الخطأ، واكسر رقمك القياسي.']].map(t => '<a class="card tile" href="#' + t[0] + '"><h3>' + t[1] + '</h3><p class="mut sm">' + t[2] + '</p></a>').join('') + '</div>' +
    '<a class="vrband" href="lab3d.html"><img src="img/vr.jpg" alt="" onerror="this.remove()"><div><span class="tag">جديد</span><h2>مختبر الواقع الافتراضي والمعزز</h2><p>نموذج مجسم للفم والحلق: دوّره، واضغط على المخارج السبعة عشر، وشاهد الهواء يجري من الرئتين إلى موضع الحرف، وادخله بنظارة الواقع الافتراضي أو بهاتفك في الواقع المعزز.</p><span class="btn au">ادخل المختبر</span></div></a>' +
    '<h2 style="margin-top:26px">أطلس الوحدات</h2><div class="atlas">' + B.units.map(u => { const ls = B.lessons.filter(l => l.u === u.id), d = ls.filter(l => mastered(l.id)).length; return '<a class="ucard" href="#lesson-' + ls[0].id + '">' + UIMG(u.id) + '<div><b>' + ar(u.id) + '. ' + esc(u.t) + '</b><div class="pbar" style="margin-top:6px"><i style="width:' + (d / ls.length * 100) + '%"></i></div><span class="sm mut">' + ar(d) + ' من ' + ar(ls.length) + ' · ص ' + u.p + '</span></div></a>'; }).join('') + '</div>';
}
function rankCard(full) {
  const k = rank();
  return '<div class="rank card"><div><span class="mut sm">رتبتك</span><h2 style="margin:0">' + k.r + '</h2><span class="mut sm">' + ar(k.x) + ' نقطة' + (k.next ? ' · ' + ar(k.next[0] - k.x) + ' للوصول إلى «' + k.next[1] + '»' : '') + '</span></div><div class="pbar" style="flex:1;min-width:160px"><i style="width:' + (k.next ? Math.min(100, k.x / k.next[0] * 100) : 100) + '%"></i></div><div><b style="font:700 28px Amiri;color:var(--gold)">' + ar(streak()) + '</b> <span class="sm">أيام متتالية</span></div></div>';
}
function rec() {
  const w = {}; Object.keys(S.mis).forEach(k => { const q = Q(k); if (q) w[q.les] = (w[q.les] || 0) + 1; });
  const top = Object.entries(w).sort((a, b) => b[1] - a[1])[0];
  if (!top) return '';
  const l = L(top[0]);
  return '<div class="note" style="margin-top:12px"><b>مراجعة موصى بها لك:</b> أكثر أخطائك في «' + esc(l.t) + '» (' + ar(top[1]) + '). <a href="#lesson-' + l.id + '-1">راجع الشرح</a> ثم <a href="#mistakes">تدرّب على أخطائك</a>.</div>';
}

/* ---------- المسار ---------- */
function vPath() {
  let h = '<h1>مسار التعلم</h1><p class="mut">يُفتح الدرس التالي حين تتقن الدرس الحالي (٨٠٪ فأكثر في التقويم). ويمكنك قراءة أي درس في المكتبة متى شئت.</p>';
  B.units.forEach(u => {
    const ls = B.lessons.filter(l => l.u === u.id), d = ls.filter(l => mastered(l.id)).length;
    h += '<div class="unit">' + UIMG(u.id) + '<h2>' + ar(u.id) + '. ' + u.t + '</h2><span class="mut sm">ص ' + u.p + ' · ' + ar(d) + ' من ' + ar(ls.length) + '</span></div><div class="grid">';
    ls.forEach(l => {
      const ok = mastered(l.id), op = unlocked(l.id), sc = S.les[l.id]?.best;
      h += '<a class="lsn ' + (ok ? 'ok' : op ? '' : 'lock') + '" href="#lesson-' + l.id + '"><span class="n">' + (ok ? '✓' : ar(l.id)) + '</span><span><b>' + esc(l.t) + '</b><br><span class="mut sm">ص ' + l.p + (sc != null ? ' · أفضل نتيجة ' + ar(sc) + '٪' : '') + (op ? '' : ' · مقفل') + '</span></span></a>';
    });
    h += '</div>';
  });
  app.innerHTML = h;
}

/* ---------- الدرس ---------- */
const STAGES = ['التهيئة', 'الشرح', 'الشرح البصري', 'الأمثلة', 'النشاط', 'التدريب الموجّه', 'التقويم', 'البطاقات'];
function vLesson(id, st) {
  const l = L(id); if (!l) return vPath();
  if (!unlocked(id)) {
    app.innerHTML = '<div class="card"><h2>' + esc(l.t) + '</h2><p>هذا الدرس مقفل حتى تتقن الدرس السابق «' + esc(L(id - 1).t) + '».</p><div class="row"><a class="btn" href="#lesson-' + (id - 1) + '">اذهب إلى الدرس السابق</a><button class="btn g" id="force">افتحه على أي حال</button><a class="btn g" href="#library-' + id + '">اقرأه في المكتبة</a></div></div>';
    $('#force').onclick = () => { S.les[id] = Object.assign(S.les[id] || {}, { open: 1 }); save(); route(); };
    return;
  }
  S.last = id; S.les[id] = Object.assign(S.les[id] || {}, { open: 1, seen: Math.max(S.les[id]?.seen || 0, st) }); touchDay(); save();
  const seen = S.les[id].seen;
  app.innerHTML = '<div class="row sm mut"><a href="#path">مسار التعلم</a> › الوحدة ' + ar(l.u) + ': ' + U(l.u).t + '</div>' +
    '<div class="lban">' + UIMG(l.u) + '<h1>' + esc(l.t) + '</h1></div><div class="row">' + ([5, 6, 7, 8, 9].includes(id) ? '<a class="btn au" href="lab3d.html">افتحه في الواقع الافتراضي</a>' : '') + '<span class="tag">الصفحات ' + l.p + ' من الكتاب</span>' + (mastered(id) ? '<span class="tag" style="background:var(--okbg);color:var(--ok)">متقن ✓</span>' : '') + '<a class="btn g" href="#teacher" id="askT">اسأل معلّم البيان عن هذا الدرس</a></div>' +
    '<div class="steps scroll">' + STAGES.map((s, i) => '<button data-s="' + i + '" class="' + (i === st ? 'on' : i <= seen ? 'dn' : '') + '">' + ar(i + 1) + '. ' + s + '</button>').join('') + '</div><section id="stage"></section>' +
    '<div class="row" style="margin-top:22px;justify-content:space-between">' + (st > 0 ? '<a class="btn g" href="#lesson-' + id + '-' + (st - 1) + '">→ السابق</a>' : '<span></span>') + (st < 7 ? '<a class="btn" href="#lesson-' + id + '-' + (st + 1) + '">التالي: ' + STAGES[st + 1] + ' ←</a>' : (mastered(id) && id < 30 ? '<a class="btn au" href="#lesson-' + (id + 1) + '">الدرس التالي ←</a>' : '')) + '</div>';
  $$('.steps button').forEach(b => b.onclick = () => { location.hash = 'lesson-' + id + '-' + b.dataset.s; });
  $('#askT').onclick = () => { T.lesson = id; };
  const box = $('#stage');
  [stHook, stExplain, stVisual, stExamples, stActivity, stGuide, stQuiz, stCards][st](box, l);
}
function stHook(box, l) {
  box.innerHTML = '<div class="card" style="max-width:820px"><h3>سؤال للتفكير</h3><p style="font-size:19px">' + esc(l.hook) + '</p>' +
    '<p class="mut">ماذا تعرف عن «' + esc(l.t) + '»؟</p><div class="row"><button class="btn g" data-k="0">لا أعرف شيئًا بعد</button><button class="btn g" data-k="1">أعرف بعض الشيء</button><button class="btn g" data-k="2">أعرفه وأريد المراجعة</button></div><div id="hk" style="margin-top:12px"></div></div>';
  $$('[data-k]', box).forEach(b => b.onclick = () => {
    const k = +b.dataset.k;
    $('#hk').innerHTML = '<div class="note">' + ['ممتاز، سنبدأ من الأساس خطوة بخطوة. انتقل إلى الشرح.', 'جميل، سيثبّت الشرح ما تعرفه ويكمل ما ينقصه.', 'يمكنك القفز إلى التقويم مباشرة، فإن أتقنته انتقلت إلى الدرس التالي.'][k] + '</div>' + (k === 2 ? '<p><a class="btn" href="#lesson-' + l.id + '-6">اذهب إلى التقويم</a></p>' : '');
  });
}
function stExplain(box, l) {
  box.innerHTML = '<div class="card ex" style="max-width:860px">' + l.ex.map(p => '<p>' + p.replace(/﴿([^﴾]+)﴾/g, '<span class="ay">﴿$1﴾</span>') + '</p>').join('') + '</div>' +
    '<div class="row" style="margin-top:12px"><button class="btn g" id="simp">اشرحه لي بطريقة أسهل</button><button class="btn g" id="spk" hidden>استمع إلى الشرح</button></div>';
  $('#simp').onclick = () => { T.lesson = l.id; T.pending = 'اشرح لي درس «' + l.t + '» بطريقة أسهل وعلى مراحل قصيرة، ثم اسألني سؤالًا واحدًا للتأكد من فهمي.'; location.hash = 'teacher'; };
  ttsReady(t => { const b = $('#spk'); if (!b) return; b.hidden = false; b.onclick = () => speak(l.ex.map(strip).join('\n')); });
}
function stExamples(box, l) {
  const ex = l.examples;
  if (!ex) {
    const it = l.act.k === 'classify' ? l.act.items.map(i => [i[0], l.act.buckets[i[1]]]) : l.act.pairs;
    box.innerHTML = '<p class="mut">أمثلة هذا الباب من الكتاب:</p><div class="exm">' + it.map(i => '<div class="card"><div class="ay">' + esc(i[0]) + '</div><div class="tag">' + esc(i[1]) + '</div></div>').join('') + '</div>';
    return;
  }
  box.innerHTML = '<p class="mut">اللون البرتقالي يدل على موضع الحكم. اضغط على المثال لترى السبب.</p><div class="exm">' + ex.map((e, i) => '<button class="card" style="text-align:start" data-i="' + i + '"><div>' + ay(e.q) + '</div><div class="tag">' + esc(e.r) + '</div><div class="sm mut why" hidden>' + esc(e.w) + '</div></button>').join('') + '</div>';
  $$('[data-i]', box).forEach(b => b.onclick = () => { $('.why', b).hidden = !$('.why', b).hidden; });
}
function stActivity(box, l) { (l.act.k === 'match' ? matchW : classifyW)(box, l.act); }
function stGuide(box, l) { guideW(box, l.guide); }
function stQuiz(box, l) {
  const qs = shuf([...POOL.filter(q => q.les === l.id && q.id.startsWith('L')), ...pick(POOL.filter(q => q.les === l.id && !q.id.startsWith('L')), 3)]).slice(0, 9);
  box.innerHTML = '<p class="mut">أجب عن ' + ar(qs.length) + ' أسئلة. الإتقان يبدأ من ٨٠٪، وكل سؤال تخطئ فيه يُحفظ في «سجل الأخطاء».</p><div id="qz"></div>';
  quizW($('#qz'), qs, sc => {
    const r = S.les[l.id]; r.best = Math.max(r.best || 0, sc);
    const was = r.m; if (sc >= 80) r.m = 1; save();
    return sc >= 80 ? '<div class="note"><b>أحسنت، أتقنت هذا الدرس.</b> ' + (l.id < 30 ? '<a class="btn au" href="#lesson-' + (l.id + 1) + '">انتقل إلى الدرس التالي</a>' : 'أتممت أبواب الكتاب كلها! جرّب الاختبار النهائي.') + '</div>' : '<div class="note">لم تصل إلى ٨٠٪ بعد' + (was ? ' (والدرس متقن من قبل)' : '') + '. راجع الشرح أو اطلب من المعلّم شرحًا أبسط، ثم أعد التقويم.</div>';
  });
}
function stCards(box, l) { cardsW(box, l.cards.map(c => ({ f: c[0], b: c[1], id: 'K' + l.id + c[0] }))); }

/* ---------- مكونات تفاعلية ---------- */
function record(q, ok) {
  S.ans++; if (ok) S.right++;
  const m = S.mis[q.id];
  if (!ok) S.mis[q.id] = { n: (m?.n || 0) + 1, ok: 0 };
  else if (m) { m.ok++; if (m.ok >= 2) delete S.mis[q.id]; }
  touchDay(); save();
}
function quizW(box, qs, done) {
  let i = 0, score = 0; const wrong = [];
  const show = () => {
    if (i >= qs.length) {
      const pc = Math.round(score / qs.length * 100);
      box.innerHTML = '<div class="card qbox"><h3>النتيجة: ' + ar(score) + ' من ' + ar(qs.length) + ' (' + ar(pc) + '٪)</h3><div class="pbar"><i style="width:' + pc + '%"></i></div>' + (done ? '<div style="margin-top:12px">' + (done(pc, wrong) || '') + '</div>' : '') +
        (wrong.length ? '<h3 style="margin-top:16px">مراجعة الأخطاء</h3>' + wrong.map(q => '<div class="fb bad" style="margin:8px 0"><b>' + esc(q.q) + '</b>' + (q.ay ? '<div>' + ay(q.ay) + '</div>' : '') + '<div>الصواب: ' + esc(q.o[0]) + '</div><div class="sm">' + esc(q.why) + '</div></div>').join('') : '') +
        '<div class="row" style="margin-top:12px"><button class="btn g" id="again">أعد المحاولة</button></div></div>';
      $('#again', box).onclick = () => quizW(box, shuf(qs), done);
      return;
    }
    const q = qs[i], opts = shuf(q.o.map((t, k) => ({ t, k })));
    box.innerHTML = '<div class="card qbox"><div class="row mut sm" style="justify-content:space-between"><span>السؤال ' + ar(i + 1) + ' من ' + ar(qs.length) + '</span><span>' + (L(q.les) ? esc(L(q.les).t) : '') + '</span></div><div class="pbar" style="margin:6px 0 12px"><i style="width:' + (i / qs.length * 100) + '%"></i></div>' +
      '<h3>' + esc(q.q) + '</h3>' + (q.ay ? '<div style="font-size:1.25em">' + ay(q.ay) + '</div>' : '') + opts.map(o => '<button class="opt" data-k="' + o.k + '">' + esc(o.t) + '</button>').join('') + '<div id="fbk"></div></div>';
    $$('.opt', box).forEach(b => b.onclick = () => {
      const ok = b.dataset.k === '0'; if (ok) score++; else wrong.push(q);
      record(q, ok);
      $$('.opt', box).forEach(x => { x.disabled = true; if (x.dataset.k === '0') x.classList.add('ok'); });
      if (!ok) b.classList.add('bad');
      $('#fbk', box).innerHTML = '<div class="fb ' + (ok ? 'ok' : 'bad') + '"><b>' + (ok ? 'إجابة صحيحة.' : 'ليست صحيحة. الصواب: ' + esc(q.o[0])) + '</b><div>' + esc(q.why) + '</div></div><div class="row" style="margin-top:10px"><button class="btn" id="nx">' + (i + 1 < qs.length ? 'السؤال التالي' : 'عرض النتيجة') + '</button></div>';
      $('#nx', box).onclick = () => { i++; show(); };
      $('#nx', box).focus();
    });
  };
  show();
}
function classifyW(box, a) {
  const items = shuf(a.items.map((it, i) => ({ t: it[0], b: it[1], i, at: -1 })));
  let sel = null;
  const draw = (checked) => {
    const chip = it => '<button class="chip' + (sel === it.i ? ' sel' : '') + (checked ? (it.at === it.b ? ' ok' : ' bad') : '') + '" draggable="true" data-i="' + it.i + '">' + esc(it.t) + '</button>';
    box.innerHTML = '<div class="card"><h3>' + esc(a.prompt) + '</h3><p class="mut sm">اضغط على البطاقة ثم على المجموعة المناسبة، أو اسحبها إليها.</p><div class="chips" data-b="-1">' + items.filter(x => x.at < 0).map(chip).join('') + '</div>' +
      '<div class="buckets">' + a.buckets.map((b, k) => '<div class="bk" data-b="' + k + '"><h4>' + esc(b) + '</h4><div class="chips">' + items.filter(x => x.at === k).map(chip).join('') + '</div></div>').join('') + '</div>' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="chk"' + (items.some(x => x.at < 0) ? ' disabled' : '') + '>تحقّق</button><button class="btn g" id="rst">إعادة</button><span id="res"></span></div></div>';
    $$('.chip', box).forEach(c => {
      c.onclick = e => { e.stopPropagation(); if (checked) return; sel = sel === +c.dataset.i ? null : +c.dataset.i; draw(); };
      c.ondragstart = e => { e.dataTransfer.setData('text', c.dataset.i); };
    });
    $$('[data-b]', box).forEach(z => {
      z.onclick = () => { if (sel == null || checked) return; items.find(x => x.i === sel).at = +z.dataset.b; sel = null; draw(); };
      z.ondragover = e => { e.preventDefault(); z.classList.add('over'); };
      z.ondragleave = () => z.classList.remove('over');
      z.ondrop = e => { e.preventDefault(); const it = items.find(x => x.i === +e.dataTransfer.getData('text')); if (it && !checked) { it.at = +z.dataset.b; draw(); } };
    });
    $('#chk', box).onclick = () => { draw(true); const n = items.filter(x => x.at === x.b).length; $('#res', box).innerHTML = '<b>' + ar(n) + ' من ' + ar(items.length) + ' صحيحة.</b>' + (n === items.length ? ' ممتاز!' : ' البطاقات الحمراء في غير مكانها.'); touchDay(); save(); };
    $('#rst', box).onclick = () => { items.forEach(x => x.at = -1); sel = null; draw(); };
  };
  draw();
}
function matchW(box, a) {
  const left = a.pairs.map((p, i) => ({ t: p[0], i })), right = shuf(a.pairs.map((p, i) => ({ t: p[1], i })));
  const done = new Set(); let selL = null, tries = 0;
  const draw = (flash) => {
    box.innerHTML = '<div class="card"><h3>' + esc(a.prompt) + '</h3><p class="mut sm">اضغط على عنصر من العمود الأول ثم على ما يطابقه.</p><div class="match"><div>' + left.map(x => '<button class="chip' + (done.has(x.i) ? ' ok' : selL === x.i ? ' sel' : '') + '" data-l="' + x.i + '"' + (done.has(x.i) ? ' disabled' : '') + '>' + esc(x.t) + '</button>').join('') + '</div><div>' + right.map(x => '<button class="chip' + (done.has(x.i) ? ' ok' : flash === x.i ? ' bad' : '') + '" data-r="' + x.i + '"' + (done.has(x.i) ? ' disabled' : '') + '>' + esc(x.t) + '</button>').join('') + '</div></div>' +
      '<p id="mres">' + (done.size === left.length ? '<b>أحسنت! أكملت المطابقة في ' + ar(tries) + ' محاولة.</b> <button class="btn g" id="mrst">إعادة</button>' : '') + '</p></div>';
    $$('[data-l]', box).forEach(b => b.onclick = () => { selL = +b.dataset.l; draw(); });
    $$('[data-r]', box).forEach(b => b.onclick = () => { if (selL == null) return; tries++; const r = +b.dataset.r; if (r === selL) { done.add(r); selL = null; draw(); if (done.size === left.length) { touchDay(); save(); } } else draw(r); });
    const m = $('#mrst', box); if (m) m.onclick = () => matchW(box, a);
  };
  draw();
}
function guideW(box, g) {
  let i = 0;
  const draw = () => {
    if (i >= g.steps.length) { box.innerHTML = '<div class="card qbox"><h3>أتممت التدريب الموجّه</h3><p>هذه الطريقة نفسها تصلح لكل مثال: انظر، حدّد، ثم احكم.</p><button class="btn g" id="gr">أعد التدريب</button></div>'; $('#gr', box).onclick = () => guideW(box, g); return; }
    const s = g.steps[i], opts = shuf(s.o.map((t, k) => ({ t, k })));
    box.innerHTML = '<div class="card qbox"><p class="tag">' + esc(g.prompt) + '</p><div class="dots">' + g.steps.map((_, k) => '<i class="' + (k <= i ? 'on' : '') + '"></i>').join('') + '</div><h3>الخطوة ' + ar(i + 1) + ': ' + esc(s.q) + '</h3>' + opts.map(o => '<button class="opt" data-k="' + o.k + '">' + esc(o.t) + '</button>').join('') + '<div id="gh"></div></div>';
    $$('.opt', box).forEach(b => b.onclick = () => {
      if (+b.dataset.k === s.a) { b.classList.add('ok'); $$('.opt', box).forEach(x => x.disabled = true); $('#gh', box).innerHTML = '<div class="fb ok">صحيح. ' + esc(s.h) + '</div><button class="btn" id="gn" style="margin-top:10px">الخطوة التالية</button>'; $('#gn', box).onclick = () => { i++; draw(); }; }
      else { b.classList.add('bad'); b.disabled = true; $('#gh', box).innerHTML = '<div class="fb bad">تلميح: ' + esc(s.h) + ' حاول مرة أخرى.</div>'; }
    });
  };
  draw();
}
function cardsW(box, cards, opts = {}) {
  let i = 0; if (!cards.length) { box.innerHTML = '<div class="empty">لا توجد بطاقات هنا.</div>'; return; }
  const draw = () => {
    const c = cards[i], k = S.known[c.id];
    box.innerHTML = '<div class="fl" id="fl"><div class="fli" tabindex="0" role="button" aria-label="اقلب البطاقة"><div class="fs f">' + esc(c.f) + '</div><div class="fs b">' + esc(c.b) + '</div></div></div>' +
      '<p class="mut sm" style="text-align:center">اضغط على البطاقة لقلبها · ' + ar(i + 1) + ' من ' + ar(cards.length) + (c.les ? ' · ' + esc(L(c.les).t) : '') + (k === 1 ? ' · أعرفها ✓' : k === 0 ? ' · للمراجعة' : '') + '</p>' +
      '<div class="row" style="justify-content:center"><button class="btn g" id="pv">→ السابقة</button><button class="btn g" id="kn0">أحتاج إلى مراجعتها</button><button class="btn" id="kn1">أعرفها</button><button class="btn g" id="nx">التالية ←</button></div>';
    const fl = $('#fl', box), flip = () => fl.classList.toggle('on');
    $('.fli', box).onclick = flip; $('.fli', box).onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } };
    $('#pv', box).onclick = () => { i = (i - 1 + cards.length) % cards.length; draw(); };
    $('#nx', box).onclick = () => { i = (i + 1) % cards.length; draw(); };
    $('#kn1', box).onclick = () => { S.known[c.id] = 1; save(); i = (i + 1) % cards.length; draw(); };
    $('#kn0', box).onclick = () => { S.known[c.id] = 0; save(); i = (i + 1) % cards.length; draw(); };
  };
  draw();
}

/* ---------- المرئيات ---------- */
function stVisual(box, l) {
  const v = l.vis, k = v.k;
  const tbl = (head, rows) => '<div class="scroll"><table class="stack"><thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(c => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
  const V = {
    table: () => tbl(v.head, v.rows),
    speed: () => '<div class="card"><h3>سرعة القراءة في المراتب</h3><div class="bars">' + [['التحقيق', 22, 'أبطأ: للتعليم'], ['الترتيل', 40, 'تأنٍّ وتدبر'], ['التدوير', 65, 'متوسطة'], ['الحدر', 92, 'إسراع مع الأحكام']].map(r => '<div class="r"><span>' + r[0] + '</span><i style="width:' + r[1] + '%">' + r[2] + '</i></div>').join('') + '</div><p class="mut sm">تقريب بصري للترتيب لا للقياس.</p></div>',
    basmala: () => '<div class="grid"><div class="card"><h3>من أول السورة</h3>' + tbl(['الوجه', 'الاسم', 'الحكم'], [['قف قف', 'فصل الكل', 'جائز'], ['قف صل', 'فصل الأول ووصل الثاني', 'جائز'], ['صل قف', 'وصل الأول وفصل الثاني', 'جائز'], ['صل صل', 'وصل الكل', 'جائز']]) + '</div><div class="card"><h3>بين السورتين</h3>' + tbl(['الوجه', 'الحكم'], [['قطع الجميع', 'جائز'], ['وصل الجميع', 'جائز'], ['قطع الأول ووصل الثاني بالثالث', 'جائز'], ['وصل الأول بالثاني وقطع الثالث', 'ممنوع']]) + '</div></div>',
    mouth: () => mouthSVG(v.focus) + '<p class="mut sm">اضغط على رقم المخرج. <a href="#makharij">افتح مختبر المخارج كاملًا</a></p>',
    sifat: () => '<div class="card"><h3>اختر حرفًا لترى صفاته اللازمة</h3><div>' + B.letters.map(x => '<button class="lt" data-c="' + x.c + '">' + x.c + '</button>').join('') + '</div><div id="sf" style="margin-top:12px"></div></div>' + tbl(['الصفة', 'حروفها', 'ضدها', 'حروفه'], [['الهمس', 'فحثه شخص سكت', 'الجهر', 'الباقي (١٩)'], ['الشدة', 'أجد قط بكت', 'الرخاوة', 'الباقي (١٦)'], ['التوسط', 'لن عمر', '—', 'بينية'], ['الاستعلاء', 'خص ضغط قظ', 'الاستفال', 'الباقي (٢٢)'], ['الإطباق', 'ص ض ط ظ', 'الانفتاح', 'الباقي (٢٥)'], ['الإذلاق', 'فر من لب', 'الإصمات', 'الباقي (٢٣)']]),
    noon: () => noonV(v.focus),
    meem: () => '<div class="rule4">' + [['إدغام متماثلين', 'م', 'وَءَامَنَهُم مِّنْ خَوْفٍ'], ['إخفاء شفوي', 'ب', 'تَرْمِيهِم بِحِجَارَةٍ'], ['إظهار شفوي', 'باقي الحروف (عدا الألف)', 'أَلَمْ تَرَ كَيْفَ']].map(r => '<div class="card"><h3>' + r[0] + '</h3><p>بعد الميم الساكنة: <b>' + r[1] + '</b></p><div class="ay">' + r[2] + '</div></div>').join('') + '</div>' + tbl(['مراتب الغنة من الأكمل'], [['١. المشدد'], ['٢. المدغم'], ['٣. المخفي'], ['٤. الساكن المظهر'], ['٥. المتحرك']]),
    lam: () => { const q = 'ء ب غ ح ج ك و خ ف ع ق ي م ه'.split(' '), s = 'ط ث ص ر ت ض ذ ن د س ظ ز ش ل'.split(' '); return '<div class="grid"><div class="card"><h3>قمرية — إظهار</h3><p class="mut sm">ابغ حجك وخف عقيمه</p>' + q.map(c => '<span class="lt">' + c + '</span>').join('') + '</div><div class="card"><h3>شمسية — إدغام</h3><p class="mut sm">طب ثم صل رحما تفز ضف ذا نعم ...</p>' + s.map(c => '<span class="lt">' + c + '</span>').join('') + '</div></div>'; },
    tafkhim: () => '<div class="card"><h3>مراتب التفخيم الخمس</h3><div class="bars">' + [['مفتوح بعده ألف', 100, 'طَائِفَة'], ['مفتوح', 82, 'طَبَعَ'], ['مضموم', 64, 'يُطِيعُ'], ['ساكن', 46, 'يَطْبَعُ'], ['مكسور', 28, 'طِين']].map(r => '<div class="r"><span>' + r[0] + '</span><i style="width:' + r[1] + '%;background:var(--gold);color:#1d1606">' + r[2] + '</i></div>').join('') + '</div></div>',
    ra: () => raV(),
    maddtree: () => '<div class="card tree"><div class="nd t">المد</div><div class="lv"><div class="nd au">أصلي (طبيعي): حركتان</div><div class="nd au">فرعي: سببه همز أو سكون</div></div><div class="lv"><div class="nd">الهمز ← متصل، منفصل، بدل</div><div class="nd">السكون ← عارض، لازم</div></div><div class="lv"><div class="nd">اللازم: كلمي مثقل، كلمي مخفف، حرفي مثقل، حرفي مخفف</div></div></div>',
    madd: () => maddV(),
    lazim: () => '<div class="rule4">' + [['كلمي مثقل', 'دَآبَّةٍ، ٱلضَّآلِّينَ'], ['كلمي مخفف', 'ءَآلْـَٰٔنَ (فقط)'], ['حرفي مثقل', 'اللام في الٓمٓ'], ['حرفي مخفف', 'الميم في الٓمٓ، قٓ']].map(r => '<div class="card"><h3>' + r[0] + '</h3><div class="ay">' + r[1] + '</div><p class="mut sm">٦ حركات</p></div>').join('') + '</div><div class="card"><b>فواتح السور:</b> «كم عسل نقص» تمد ٦ (والعين في مريم والشورى ٤ أو ٦)، و«حي طاهر» مد طبيعي، والألف لا مد فيها.</div>',
    wasl: () => '<div class="card tree"><div class="nd t">همزة الوصل</div><div class="lv"><div class="nd au">الأفعال: الماضي الخماسي والسداسي، والأمر منهما ومن الثلاثي — تكسر أو تضم حسب الثالث</div><div class="nd au">الأسماء: مصدر الخماسي والسداسي، والأسماء العشرة — تكسر</div><div class="nd au">الحروف: «ال» فقط — تفتح</div></div></div>',
    hamzatan: () => '<div class="card tree"><div class="nd t">التقاء الهمزتين من كلمة</div><div class="lv"><div class="nd au">الثانية وصلية</div><div class="nd au">الثانية قطعية</div></div><div class="lv"><div class="nd">مفتوحة: إبدال أو تسهيل<br>ءآلذكرين، ءآلآن، ءآلله</div><div class="nd">مكسورة: حذف (٧ كلمات)</div><div class="nd">متحركة: تحقيق إلا ءأعجمي فتسهيل</div><div class="nd">ساكنة: إبدال حرف مد</div></div></div>',
    sakinan: () => '<div class="rule4">' + [['في كلمة', 'جائز مغتفر', 'قَالَ (وقفًا)، دَآبَّةٍ'], ['كلمتين: الأول مد', 'حذف حرف المد', 'وَقَالُوا ٱلْحَمْدُ'], ['كلمتين: الأول صحيح أو لين', 'الكسر', 'لَمْ يَكُنِ ٱلَّذِينَ'], ['استثناء بالفتح', 'من الجارة، الم الله، قالتا', 'مِنَ ٱللَّهِ'], ['استثناء بالضم', 'ميم الجمع، واو الجمع', 'عَلَيْكُمُ ٱلصِّيَامُ']].map(r => '<div class="card"><h3>' + r[0] + '</h3><p><b>' + r[1] + '</b></p><div class="ay">' + r[2] + '</div></div>').join('') + '</div>',
    kinaya: () => '<div class="rule4">' + [['بين متحركين', 'صلة', 'لَهُۥ كُفُوًا', 'إلا يَرْضَهُ لَكُمْ'], ['بين ساكن ومتحرك', 'لا صلة', 'فِيهِ هُدًى', 'إلا فِيهِۦ مُهَانًا'], ['بين ساكنين', 'لا صلة', 'فِيهِ ٱلْقُرْءَانُ', ''], ['بين متحرك وساكن', 'لا صلة', 'لَهُ ٱلْمُلْكُ', '']].map(r => '<div class="card"><h3>' + r[0] + '</h3><p><b>' + r[1] + '</b></p><div class="ay">' + r[2] + '</div><p class="mut sm">' + r[3] + '</p></div>').join('') + '</div>',
    waqf: () => '<div class="rule4">' + [['باعتبار الواقف', ['اختياري', 'اضطراري', 'انتظاري', 'اختباري']], ['باعتبار المحل', ['تام', 'كافٍ', 'حسن', 'قبيح']], ['باعتبار الكيفية', ['الإسكان: كل الحركات', 'الإشمام: المضموم', 'الروم: المضموم والمكسور']]].map(r => '<div class="card"><h3>' + r[0] + '</h3>' + r[1].map(x => '<div class="nd" style="margin:6px 0">' + x + '</div>').join('') + '</div>').join('') + '</div>',
    qurra: () => '<div class="grid">' + [['نافع', 'المدينة', 'قالون، ورش'], ['ابن كثير', 'مكة', 'البزي، قنبل'], ['أبو عمرو', 'البصرة', 'الدوري، السوسي'], ['ابن عامر', 'الشام', 'هشام، ابن ذكوان'], ['عاصم', 'الكوفة', 'شعبة، حفص'], ['حمزة', 'الكوفة', 'خلف، خلاد'], ['الكسائي', 'الكوفة', 'الليث، الدوري']].map(r => '<div class="card"><h3>' + r[0] + '</h3><span class="tag">' + r[1] + '</span><p>' + r[2] + '</p></div>').join('') + '</div>'
  };
  box.innerHTML = '<div class="vz">' + (V[k] || V.table)() + '</div>';
  if (k === 'sifat') $$('[data-c]', box).forEach(b => b.onclick = () => {
    $$('[data-c]', box).forEach(x => x.classList.toggle('on', x === b));
    const x = B.letters.find(y => y.c === b.dataset.c), st = x.s.filter(s => B.strong.includes(s)).length;
    $('#sf').innerHTML = '<h3>' + x.n + '</h3><div class="chips">' + x.s.map(s => '<span class="chip" style="' + (B.strong.includes(s) ? 'border-color:var(--em)' : '') + '">' + s + '</span>').join('') + '</div><p class="mut sm">عدد صفاته ' + ar(x.s.length) + '، منها ' + ar(st) + ' قوية (بإطار أخضر). المخرج: ' + mkName(x.m) + '.</p>';
  });
  if (k === 'mouth') bindMouth(box);
  if (k === 'noon') bindNoon(box);
  if (k === 'ra') bindRa(box);
  if (k === 'madd') bindMadd(box);
}
const NOON = [['الإظهار', 'ء ه ع ح غ خ', 'أخي هاك علمًا حازه غير خاسر'], ['الإدغام', 'ي و م ن (بغنة) — ل ر (بغير غنة)', 'يرملون'], ['الإقلاب', 'ب', 'قلب النون ميمًا مع الغنة'], ['الإخفاء', 'ص ذ ث ك ج ش ق س د ط ز ف ت ض ظ', 'صف ذا ثنا كم جاد شخص...']];
function noonRule(c) { if ('ءهعحغخ'.includes(c)) return 'إظهار حلقي'; if ('يومن'.includes(c)) return 'إدغام بغنة'; if ('لر'.includes(c)) return 'إدغام بغير غنة'; if (c === 'ب') return 'إقلاب'; return 'إخفاء حقيقي'; }
function noonV(f) {
  return '<div class="rule4">' + NOON.map((r, i) => '<div class="card' + (f.includes(i) ? ' f' : '') + '"><h3>' + r[0] + '</h3><p style="font:700 20px Amiri">' + r[1] + '</p><p class="mut sm">' + r[2] + '</p></div>').join('') + '</div>' +
    '<div class="card"><h3>مختبر النون: اختر الحرف الذي بعد النون الساكنة أو التنوين</h3><div>' + B.letters.map(x => '<button class="lt" data-n="' + x.c + '">' + x.c + '</button>').join('') + '</div><p id="nr" style="font-size:19px;margin-top:8px"></p></div>';
}
function bindNoon(box) { $$('[data-n]', box).forEach(b => b.onclick = () => { $$('[data-n]', box).forEach(x => x.classList.toggle('on', x === b)); $('#nr').innerHTML = 'نون ساكنة + <b>' + b.dataset.n + '</b> ← <b style="color:var(--hl)">' + noonRule(b.dataset.n) + '</b>' + ('يومنلر'.includes(b.dataset.n) ? '<br><span class="mut sm">بشرط أن يكون في كلمتين، وإلا فإظهار مطلق.</span>' : ''); }); }
function raV() {
  return '<div class="card"><h3>أداة تحديد حكم الراء</h3><div class="row"><label>حركة الراء <select id="r1"><option value="f">فتحة</option><option value="d">ضمة</option><option value="k">كسرة</option><option value="s">سكون</option></select></label>' +
    '<label id="r2w" hidden>ما قبلها <select id="r2"><option value="f">فتح</option><option value="d">ضم</option><option value="ka">كسر أصلي متصل</option><option value="ke">كسر عارض</option><option value="ko">كسر في كلمة أخرى</option><option value="y">ياء ساكنة (وقفًا)</option><option value="sk">ساكن قبله كسر (وقفًا)</option><option value="sf">ساكن قبله فتح أو ضم (وقفًا)</option></select></label>' +
    '<label id="r3w" hidden>بعدها في الكلمة <select id="r3"><option value="n">لا حرف استعلاء</option><option value="i">حرف استعلاء غير مكسور</option><option value="ik">حرف استعلاء مكسور</option></select></label></div><p id="rr" style="font-size:20px;margin-top:10px"></p></div>';
}
function bindRa(box) {
  const f = () => {
    const a = $('#r1').value, b = $('#r2').value, c = $('#r3').value;
    $('#r2w').hidden = a !== 's'; $('#r3w').hidden = !(a === 's' && b === 'ka');
    let r;
    if (a === 'f') r = ['تفخيم', 'ٱلصِّرَٰطَ'];
    else if (a === 'd') r = ['تفخيم', 'رُّبَمَا'];
    else if (a === 'k') r = ['ترقيق', 'رِجَالٌ'];
    else r = { f: ['تفخيم', 'وَرْقُ'], d: ['تفخيم', 'ٱلْقُرْءَانُ'], ke: ['تفخيم', 'ٱرْجِعِيٓ'], ko: ['تفخيم', 'رَبِّ ٱرْحَمْهُمَا'], y: ['ترقيق', 'قَدِيرٌ، ٱلْخَيْرُ'], sk: ['ترقيق', 'ٱلذِّكْرُ، ٱلسِّحْرَ'], sf: ['تفخيم', 'ٱلْقَدْرِ، خُسْرٍ'], ka: c === 'n' ? ['ترقيق', 'فِرْعَوْنَ'] : c === 'i' ? ['تفخيم', 'قِرْطَاسٍ، فِرْقَةٍ'] : ['يجوز الوجهان', 'فِرْقٍ'] }[b];
    $('#rr').innerHTML = 'الحكم: <b style="color:var(--hl)">' + r[0] + '</b> — مثاله: <span class="ay">' + esc(r[1]) + '</span>';
  };
  ['#r1', '#r2', '#r3'].forEach(s => $(s, box).onchange = f); f();
}
function maddV() {
  const M = [['طبيعي', [2]], ['متصل', [4, 5]], ['منفصل', [4, 5]], ['بدل', [2]], ['عارض للسكون', [2, 4, 6]], ['لازم', [6]]];
  return '<div class="card"><h3>مقادير المد بالحركات</h3><div class="bars">' + M.map(m => '<div class="r"><span>' + m[0] + '</span><i style="width:' + (Math.max(...m[1]) / 6 * 100) + '%">' + m[1].map(ar).join(' أو ') + '</i></div>').join('') + '</div>' +
    '<h3 style="margin-top:14px">عُدّ الحركات</h3><div class="row">' + [2, 4, 5, 6].map(n => '<button class="btn g" data-m="' + n + '">' + ar(n) + ' حركات</button>').join('') + '</div><div class="dots" id="md">' + '<i></i>'.repeat(6) + '</div><p class="mut sm">كل نقطة حركة، بمقدار قبض الإصبع أو بسطه تقريبًا.</p></div>';
}
function bindMadd(box) {
  let tm; $$('[data-m]', box).forEach(b => b.onclick = () => {
    clearInterval(tm); const n = +b.dataset.m, d = $$('#md i'); d.forEach(x => x.className = ''); let k = 0;
    tm = setInterval(() => { if (k >= n) { clearInterval(tm); return; } d[k++].className = 'on'; }, 550);
  });
}
const HS = { s2: [28, 196], s1: [50, 212], l10: [66, 178], l9: [62, 198], l8: [86, 164], l6: [104, 158], l7: [120, 164], l5: [134, 176], l4: [160, 186], l3: [184, 150], l2: [226, 156], l1: [250, 172], h3: [292, 205], h2: [292, 242], h1: [292, 280], jawf: [180, 205], kh: [130, 108] };
function mouthSVG(focus) {
  const ids = Object.keys(HS);
  return '<div class="card mouth"><svg viewBox="0 52 360 278" role="img" aria-label="رسم تخطيطي لمخارج الحروف"><g fill="none" stroke="var(--mut)" stroke-width="2" stroke-linecap="round">' +
    '<path d="M18 120 Q20 70 70 62 L250 62 Q300 66 312 120 L312 320"/>' + // الرأس والجدار الخلفي
    '<path d="M28 140 Q60 128 100 132 L200 128 Q240 128 262 150"/>' + // سقف الأنف/الحنك
    '<path d="M78 150 Q130 132 200 136 Q240 140 258 160 Q264 178 256 190"/>' + // الحنك الصلب واللين واللهاة
    '<path d="M20 186 Q30 178 44 182 M20 204 Q32 214 48 208"/>' + // الشفتان
    '<path d="M52 170 L60 184 M54 222 L62 206"/>' + // الثنايا
    '<path d="M60 206 Q110 168 170 176 Q232 182 258 214 Q270 250 268 318" stroke="var(--em)" stroke-width="3"/>' + // اللسان
    '<path d="M285 168 L285 318" stroke-dasharray="4 5"/></g>' +
    '<g font-family="IBM Plex Sans Arabic" font-size="11" fill="var(--mut)"><text x="175" y="90" text-anchor="middle">التجويف الأنفي</text><text x="40" y="250" text-anchor="middle">الشفتان</text><text x="140" y="240" text-anchor="middle">اللسان</text><text x="330" y="150" text-anchor="middle">الحلق</text><text x="262" y="128" text-anchor="middle">اللهاة</text><text x="190" y="122" text-anchor="middle">الحنك الأعلى</text></g>' +
    ids.map((id, n) => '<g class="hs' + (focus && !focus.includes(id) ? ' dim' : '') + '" data-z="' + id + '" tabindex="0" role="button" aria-label="' + mkName(id) + '"><circle cx="' + HS[id][0] + '" cy="' + HS[id][1] + '" r="10"/><text x="' + HS[id][0] + '" y="' + (HS[id][1] + 4) + '" text-anchor="middle">' + ar(n + 1) + '</text></g>').join('') +
    '</svg><div id="mz" class="note" style="margin-top:10px">اضغط على أي رقم لترى المخرج وحروفه. هذا رسم تخطيطي تقريبي للتوضيح، وليس رسمًا تشريحيًا دقيقًا.</div></div>';
}
function bindMouth(box, onPick) {
  $$('.hs', box).forEach(g => {
    const f = () => {
      $$('.hs', box).forEach(x => x.classList.toggle('on', x === g));
      if (onPick) return onPick(g.dataset.z, g);
      const m = B.makharij.find(x => x.id === g.dataset.z);
      $('#mz', box).innerHTML = '<b>' + m.g + ' — ' + m.n + '</b><br>الحروف: <span style="font:700 22px Amiri">' + m.l + '</span>' + (m.d ? '<br><span class="sm">' + m.d + '</span>' : '');
    };
    g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter') f(); };
  });
}

/* ---------- المعلم الذكي ---------- */
const T = { lesson: null, msgs: [], busy: false, tts: false, pending: null, local: false };
let sampleP = null, dictP = null, ttsP = null, TTS = null;
const cap = n => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
function ttsReady(cb) { if (!ttsP) ttsP = cap('tts'); ttsP.then(t => { TTS = t; if (t) cb(t); }); }
function speak(text) { if (!TTS) return; const clean = text.replace(/﴿[^﴾]*﴾/g, ' (انظر المثال المكتوب) ').slice(0, 1900); TTS.speak(clean, { language: 'ar' }).catch(() => {}); }
const INSTR = 'أنت «معلّم البيان»، معلم تجويد متقن يدرّس كتاب «ملخص عمدة البيان في تجويد القرآن» للشيخ محمد سعيد فقير الهروي الحسيني، برواية حفص عن عاصم من طريق الشاطبية. التزم بما يلي:\n١- اعتمد على نص الكتاب المرفق أدناه مرجعًا أساسيًا، واذكر رقم الصفحة عند ذكر حكم. إن سُئلت عن شيء ليس في الكتاب فقل ذلك بوضوح ثم أجب باختصار.\n٢- اكتب بالعربية الفصحى المبسطة فقط، بلا أي كلمة أجنبية.\n٣- لا تأتِ بأمثلة قرآنية من عندك؛ استعمل أمثلة الكتاب المرفقة فقط، وضع كل لفظ قرآني بين ﴿ ﴾.\n٤- كن معلمًا خاصًا: اشرح على مراحل قصيرة، واسأل سؤالًا واحدًا في كل مرة ثم انتظر الجواب، وإذا أجاب المتعلم فصحّح مع ذكر السبب من الكتاب، وشجّع باعتدال.\n٥- في الاختبار الشفوي أو الكتابي: اطرح سؤالًا واحدًا، وقيّم الجواب بمعناه لا بلفظه، ثم اطرح التالي، وبعد خمسة أسئلة أعطِ نتيجة مختصرة ونصيحة.\n٦- لا تدّعِ أنك سمعت تلاوة المتعلم أو قيّمت صوته أو نطقه؛ أنت ترى نصًا مكتوبًا فقط، وإتقان الأداء يحتاج إلى التلقي من شيخ متقن كما يقرر الكتاب.\n٧- اجعل الرد قصيرًا (من ثلاثة إلى ثمانية أسطر) إلا إذا طُلب التفصيل، وبلا جداول ولا عناوين، ويجوز سطر يبدأ بشرطة.';
function lessonCtx(l) { return 'الدرس الحالي: ' + l.t + ' (ص ' + l.p + ')\n' + l.ex.map(strip).join('\n') + (l.examples ? '\nأمثلة الكتاب: ' + l.examples.map(e => plainAy(e.q) + ' ← ' + e.r).join('؛ ') : '') + '\nأسئلة للتقويم من الكتاب: ' + l.quiz.map(q => q.q + ' الجواب: ' + q.o[0]).join(' | '); }
function learnerCtx() { const m = B.lessons.filter(l => mastered(l.id)).map(l => l.id); const w = {}; Object.keys(S.mis).forEach(k => { const q = Q(k); if (q) w[q.les] = (w[q.les] || 0) + 1; }); return 'مستوى المتعلم: أتقن ' + m.length + ' دروس من ٣٠' + (Object.keys(w).length ? '، وأكثر أخطائه في: ' + Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => L(e[0]).t).join('، ') : '') + '.'; }
function vTeacher() {
  if (T.lesson == null) T.lesson = S.last || 1;
  app.innerHTML = '<div class="row" style="justify-content:space-between"><h1 style="margin:0">معلّم البيان</h1><label class="row sm">الدرس <select id="tl">' + B.lessons.map(l => '<option value="' + l.id + '"' + (l.id === T.lesson ? ' selected' : '') + '>' + ar(l.id) + '. ' + esc(l.t) + '</option>').join('') + '</select></label></div>' +
    '<p class="mut sm" id="tstat">جارٍ التحقق من اتصال المعلم الذكي…</p>' +
    '<div class="row" id="qa">' + [['اشرح لي هذا الدرس', 'اشرح لي هذا الدرس من البداية على مراحل قصيرة، ثم اسألني سؤالًا واحدًا.'], ['بطريقة أسهل', 'لم أفهم جيدًا، اشرح بطريقة أسهل مع مثال واحد من الكتاب.'], ['مثال آخر', 'أعطني مثالًا آخر من أمثلة الكتاب لهذا الدرس، واطلب مني تحديد الحكم مع السبب.'], ['اختبرني', 'اختبرني في هذا الدرس: خمسة أسئلة، سؤالًا واحدًا في كل مرة.'], ['اختبار شفوي', 'ابدأ معي اختبارًا شفويًا في هذا الدرس: سأجيبك بالميكروفون. اسألني سؤالًا قصيرًا واحدًا في كل مرة.'], ['هل أنتقل للتالي؟', 'هل أنا مستعد للانتقال إلى الدرس التالي؟ اسألني ثلاثة أسئلة سريعة ثم احكم.']].map(b => '<button class="btn g" data-p="' + esc(b[1]) + '">' + b[0] + '</button>').join('') + '</div>' +
    '<div class="card" style="margin-top:12px"><div class="chat" id="chat" aria-live="polite"></div><div class="compose"><textarea id="tin" placeholder="اكتب سؤالك أو جوابك هنا…"></textarea><div style="display:grid;gap:6px"><button class="btn" id="tsend">إرسال</button><button class="btn g mic" id="tmic" hidden aria-label="تحدّث">الميكروفون</button></div></div>' +
    '<div class="row sm" style="margin-top:8px"><label class="row" id="ttsw" hidden><input type="checkbox" id="tts"' + (T.tts ? ' checked' : '') + '> اقرأ ردود المعلم بصوت</label><button class="btn g" id="tclr" style="min-height:36px;padding:4px 12px">محادثة جديدة</button></div></div>' +
    '<div class="card" style="margin-top:12px"><h3>استعن بشات جي بي تي</h3><p class="sm">يفتح شات جي بي تي في نافذة جديدة ومعه شرح الدرس المختار وتعليمات المعلم، فتكمل الحوار هناك بحسابك.</p><a class="btn g" id="gpt" target="_blank" rel="noopener" href="https://chatgpt.com/">افتح الدرس في شات جي بي تي</a></div>' +
    '<p class="mut sm">الصوت يقرأ الشرح فقط، ولا يقرأ الآيات؛ فتلاوة القرآن تُسمع من قارئ متقن. والمعلم لا يقيّم نطقك أو تلاوتك.</p>';
  const gptLink = () => { const l = L(T.lesson); const q = 'أنت معلم تجويد خاص. علّمني درس «' + l.t + '» من كتاب ملخص عمدة البيان في تجويد القرآن (رواية حفص من الشاطبية، ص ' + l.p + '). اشرح على مراحل قصيرة، واسألني سؤالًا واحدًا في كل مرة، وصحّح إجاباتي، ولا تأتِ بأمثلة قرآنية من عندك. هذا نص الدرس:\n' + l.ex.map(strip).join('\n'); $('#gpt').href = 'https://chatgpt.com/?q=' + encodeURIComponent(q.slice(0, 1800)); };
  $('#tl').onchange = e => { T.lesson = +e.target.value; gptLink(); }; gptLink();
  drawChat();
  if (!sampleP) sampleP = cap('sample');
  sampleP.then(s => {
    T.sample = s; T.local = !s;
    $('#tstat').innerHTML = s ? 'المعلم الذكي متصل، ويجيب من نص الكتاب. أول رسالة قد تطلب منك الموافقة على استخدام Claude.' : '<b>المعلم الذكي غير متاح في هذه النافذة</b> (يعمل حين تُفتح الصفحة داخل Claude وأنت مسجّل الدخول). يعمل الآن «المعلم المحلي»: يختبرك من بنك الأسئلة ويصحح إجاباتك بالشرح، دون محادثة حرة.';
    if (!T.msgs.length) addMsg('t', s ? 'السلام عليكم. أنا معلّم البيان، أرافقك في دراسة الكتاب. اختر الدرس من الأعلى، ثم اسألني أو اضغط أحد الأزرار.' : 'السلام عليكم. اضغط «اختبرني» لأطرح عليك سؤالًا من الدرس المختار.');
    if (T.pending) { const p = T.pending; T.pending = null; send(p); }
  });
  if (!dictP) dictP = cap('dictation');
  dictP.then(d => { if (!d) return; T.dict = d; const b = $('#tmic'); if (!b) return; b.hidden = false; bindMic(b, d); });
  ttsReady(() => { const w = $('#ttsw'); if (w) w.hidden = false; });
  $$('#qa [data-p]').forEach(b => b.onclick = () => send(b.dataset.p));
  $('#tsend').onclick = () => { const v = $('#tin').value.trim(); if (v) { $('#tin').value = ''; send(v); } };
  $('#tin').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#tsend').click(); } };
  $('#tts').onchange = e => { T.tts = e.target.checked; };
  $('#tclr').onclick = () => { T.msgs = []; T.lq = null; drawChat(); addMsg('t', 'بدأنا محادثة جديدة. بماذا نبدأ؟'); };
}
function bindMic(b, d) {
  let on = false;
  d.onFinal(({ text }) => { const t = $('#tin'); if (t) t.value = (t.value ? t.value + ' ' : '') + text; });
  d.onPartial(({ text }) => { const t = $('#tin'); if (t) t.placeholder = text || 'أستمع…'; });
  d.onState(({ state }) => { on = state === 'listening'; const x = $('#tmic'); if (x) { x.classList.toggle('on', on); x.textContent = on ? 'إيقاف' : 'الميكروفون'; } });
  b.onclick = () => { if (on) d.stop().catch(() => {}); else d.start().catch(e => { if (e?.code === 'not_granted') b.hidden = true; }); };
}
function drawChat() { const c = $('#chat'); if (!c) return; c.innerHTML = T.msgs.map(m => '<div class="msg ' + m.r + '">' + esc(m.c) + '</div>').join(''); c.scrollTop = c.scrollHeight; }
function addMsg(r, c) { T.msgs.push({ r, c }); drawChat(); }
async function send(text) {
  if (T.busy) return;
  addMsg('u', text);
  if (T.local || !T.sample) return localTutor(text);
  T.busy = true; $('#tsend').disabled = true;
  const l = L(T.lesson), hist = T.msgs.slice(-14);
  const msgs = hist.map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.c }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  msgs[0] = { role: 'user', content: INSTR + '\n\n' + learnerCtx() + '\n\n--- نص الكتاب ---\n' + lessonCtx(l) + '\n--- نهاية النص ---\n\nفهرس الدروس: ' + B.lessons.map(x => x.id + '. ' + x.t + ' ص' + x.p).join('، ') + '\n\nرسالة المتعلم: ' + msgs[0].content };
  const live = { r: 't', c: '…' }; T.msgs.push(live); drawChat();
  try {
    const r = await T.sample(msgs, { cache: false, onText: ({ text }) => { live.c = text; drawChat(); } });
    live.c = r.text || live.c; drawChat();
    if (T.tts) speak(live.c);
  } catch (e) {
    live.c = e?.code === 'not_granted' ? 'لم تُمنح الموافقة على استخدام Claude، فانتقلت إلى المعلم المحلي.' : e?.code === 'rate_limited' ? 'كثرت الطلبات، انتظر قليلًا ثم أعد المحاولة.' : 'تعذّر الوصول إلى المعلم الآن. حاول بعد قليل.';
    if (e?.code === 'not_granted') T.local = true;
    drawChat();
  }
  T.busy = false; const sb = $('#tsend'); if (sb) sb.disabled = false;
}
function localTutor(text) {
  const qs = POOL.filter(q => q.les === T.lesson);
  if (T.lq) {
    const q = T.lq, n = text.replace(/[^\d١-٤٠-٩]/g, ''); const idx = n ? '١٢٣٤'.indexOf(n) >= 0 ? '١٢٣٤'.indexOf(n) : +n - 1 : T.lqo.findIndex(o => text.includes(o.t));
    const ch = T.lqo[idx]; T.lq = null;
    if (!ch) { addMsg('t', 'اكتب رقم الاختيار (١ أو ٢ أو ٣ أو ٤).'); T.lq = q; return; }
    const ok = ch.k === 0; record(q, ok);
    addMsg('t', (ok ? 'إجابة صحيحة. ' : 'ليست صحيحة؛ الصواب: ' + q.o[0] + '. ') + q.why + '\nاكتب «اختبرني» لسؤال آخر.');
    return;
  }
  if (/اختبر|سؤال|شفوي|مستعد/.test(text)) {
    const q = pick(qs, 1)[0]; T.lq = q; T.lqo = shuf(q.o.map((t, k) => ({ t, k })));
    addMsg('t', q.q + (q.ay ? '\n﴿' + plainAy(q.ay) + '﴾' : '') + '\n' + T.lqo.map((o, i) => ar(i + 1) + '- ' + o.t).join('\n'));
  } else if (/اشرح|أسهل|مثال/.test(text)) {
    const l = L(T.lesson); addMsg('t', strip(l.ex[Math.floor(Math.random() * l.ex.length)]) + (l.examples ? '\nمثال: ﴿' + plainAy(l.examples[0].q) + '﴾ ← ' + l.examples[0].r : '') + '\n(الشرح الكامل في الدرس ص ' + l.p + ')');
  } else addMsg('t', 'في وضع المعلم المحلي أستطيع أن أختبرك أو أعرض فقرة من الشرح. اضغط «اختبرني» أو «اشرح لي هذا الدرس».');
}

/* ---------- المكتبة ---------- */
function vLibrary(id) {
  const l = L(id) || L(1);
  app.innerHTML = '<h1>المكتبة التفاعلية</h1><div class="row"><select id="lib" aria-label="اختر الدرس">' + B.units.map(u => '<optgroup label="' + esc(u.t) + '">' + B.lessons.filter(x => x.u === u.id).map(x => '<option value="' + x.id + '"' + (x.id === l.id ? ' selected' : '') + '>' + ar(x.id) + '. ' + esc(x.t) + '</option>').join('') + '</optgroup>').join('') + '</select><a class="btn" href="#lesson-' + l.id + '">ادرسه تفاعليًا</a></div>' +
    '<article class="card ex" style="margin-top:14px;max-width:860px"><span class="tag">الوحدة ' + ar(l.u) + ' · ص ' + l.p + '</span><h2>' + esc(l.t) + '</h2>' + l.ex.map(p => '<p>' + p.replace(/﴿([^﴾]+)﴾/g, '<span class="ay">﴿$1﴾</span>') + '</p>').join('') +
    (l.examples ? '<h3>أمثلة</h3><div class="exm">' + l.examples.map(e => '<div class="card"><div>' + ay(e.q) + '</div><span class="tag">' + esc(e.r) + '</span></div>').join('') + '</div>' : '') + '</article>' +
    '<div class="row" style="margin-top:14px;justify-content:space-between">' + (l.id > 1 ? '<a class="btn g" href="#library-' + (l.id - 1) + '">→ ' + esc(L(l.id - 1).t) + '</a>' : '<span></span>') + (l.id < 30 ? '<a class="btn g" href="#library-' + (l.id + 1) + '">' + esc(L(l.id + 1).t) + ' ←</a>' : '') + '</div>';
  $('#lib').onchange = e => { location.hash = 'library-' + e.target.value; };
}

/* ---------- مختبر المخارج ---------- */
function vMakharij() {
  app.innerHTML = '<h1>مختبر مخارج الحروف</h1><p class="mut">سبعة عشر مخرجًا في خمسة مواضع (ص ٢٠–٢٣). استكشف، ثم اختبر نفسك.</p><div class="row"><button class="btn" id="mExp">استكشاف</button><button class="btn g" id="mQz">اختبرني: أين مخرج الحرف؟</button></div><div id="mBox" style="margin-top:12px"></div>' +
    '<h2 style="margin-top:24px">جدول المخارج</h2><div class="scroll"><table class="stack"><thead><tr><th>#</th><th>الموضع</th><th>المخرج</th><th>الحروف</th></tr></thead><tbody>' + B.makharij.map((m, i) => '<tr><td>' + ar(i + 1) + '</td><td>' + m.g + '</td><td>' + m.n + '</td><td style="font:700 20px Amiri">' + m.l + '</td></tr>').join('') + '</tbody></table></div>';
  const exp = () => { $('#mBox').innerHTML = mouthSVG(); bindMouth($('#mBox')); };
  const quiz = () => {
    let sc = 0, n = 0;
    const ask = () => {
      const x = pick(B.letters, 1)[0];
      $('#mBox').innerHTML = '<div class="card"><h3>اضغط على مخرج حرف: <span style="font:700 34px Amiri;color:var(--hl)">' + x.c + '</span> (' + x.n + ')</h3><p class="mut sm">النتيجة: ' + ar(sc) + ' من ' + ar(n) + '</p></div>' + mouthSVG();
      bindMouth($('#mBox'), (z, g) => {
        n++; const ok = z === x.m; if (ok) sc++;
        record({ id: 'M-' + x.c, les: ['jawf', 'h1', 'h2', 'h3'].includes(x.m) ? 5 : 6 }, ok);
        $('#mz').innerHTML = (ok ? '<b style="color:var(--ok)">صحيح!</b> ' : '<b style="color:var(--bad)">ليس هذا.</b> ') + x.n + ' يخرج من: ' + mkName(x.m) + '. <button class="btn" id="mn">حرف آخر</button>';
        $('[data-z="' + x.m + '"]').classList.add('on');
        $('#mn').onclick = ask;
      });
    };
    ask();
  };
  $('#mExp').onclick = exp; $('#mQz').onclick = quiz; exp();
}

/* ---------- المختبر الصوتي ---------- */
function vLab() {
  app.innerHTML = '<h1>المختبر الصوتي</h1><div class="note"><b>تنبيه صادق:</b> هذه النافذة لا تسمح بفتح الميكروفون للتسجيل المباشر، ولا يوجد هنا نظام موثوق لتقييم التلاوة؛ لذلك لا نقدّم تقييمًا صوتيًا. والكتاب نفسه يقرر (ص ١٠٠) أنه لا بد من الأخذ من أفواه المشايخ المتقنين، وأن حفظ الأحكام شيء وأداءها شيء آخر.</div>' +
    '<div class="grid" style="margin-top:14px"><div class="card"><h3>١. التلاوة المرجعية</h3><p class="sm mut">أرفق ملفًا صوتيًا لقارئ متقن أو لشيخك (MP3 أو غيره).</p><input type="file" accept="audio/*" id="fa"><audio id="aa" controls style="width:100%;margin-top:8px" hidden></audio></div>' +
    '<div class="card"><h3>٢. تسجيلك</h3><p class="sm mut">سجّل تلاوتك بتطبيق المسجل في هاتفك، ثم أرفق الملف هنا.</p><input type="file" accept="audio/*" id="fb"><audio id="ab" controls style="width:100%;margin-top:8px" hidden></audio></div></div>' +
    '<div class="card" style="margin-top:14px"><h3>٣. المقارنة</h3><div class="row"><button class="btn" id="pab">استمع: المرجع ثم تسجيلك</button><label class="row sm">السرعة <select id="rate"><option value="1">عادية</option><option value="0.85">أبطأ قليلًا</option><option value="0.7">بطيئة</option></select></label></div>' +
    '<h3 style="margin-top:14px">قائمة تحقّق ذاتية</h3><div id="chk">' + ['أخرجت كل حرف من مخرجه', 'أعطيت الغنة مقدار حركتين في النون والميم المشددتين', 'ميّزت الإظهار من الإخفاء', 'ضبطت مقادير المدود', 'فخّمت حروف الاستعلاء ورققت المستفلة', 'أظهرت القلقلة في الساكن', 'وقفت في موضع صحيح'].map((t, i) => '<label class="row" style="margin:4px 0"><input type="checkbox" id="ck' + i + '"> ' + t + '</label>').join('') + '</div></div>' +
    '<div class="card" style="margin-top:14px"><h3>عدّاد الحركات للتدريب على المد</h3><div class="row">' + [2, 4, 5, 6].map(n => '<button class="btn g" data-m="' + n + '">' + ar(n) + '</button>').join('') + '</div><div class="dots" id="md">' + '<i></i>'.repeat(6) + '</div></div>' +
    '<p class="sm mut" style="margin-top:14px">مصادر تلاوة موثوقة للاستماع: <a href="https://quran.com/ar" target="_blank" rel="noopener">quran.com</a> · <a href="https://everyayah.com" target="_blank" rel="noopener">everyayah.com</a></p>';
  const load = (inp, au) => { $(inp).onchange = e => { const f = e.target.files[0]; if (!f) return; const a = $(au); a.src = URL.createObjectURL(f); a.hidden = false; }; };
  load('#fa', '#aa'); load('#fb', '#ab');
  $('#rate').onchange = e => { $('#aa').playbackRate = $('#ab').playbackRate = +e.target.value; };
  $('#pab').onclick = () => { const a = $('#aa'), b = $('#ab'); if (!a.src || !b.src) { $('#pab').textContent = 'أرفق الملفين أولًا'; return; } a.currentTime = 0; a.play().catch(() => {}); a.onended = () => { b.currentTime = 0; b.play().catch(() => {}); a.onended = null; }; };
  bindMadd(app);
}

/* ---------- بنك الأسئلة ---------- */
function vBank() {
  app.innerHTML = '<h1>بنك الأسئلة</h1><p class="mut">' + ar(POOL.length) + ' سؤالًا مأخوذة من أبواب الكتاب، مع شرح سبب كل إجابة.</p><div class="row"><select id="bu"><option value="0">كل الوحدات</option>' + B.units.map(u => '<option value="' + u.id + '">' + ar(u.id) + '. ' + esc(u.t) + '</option>').join('') + '</select><select id="bn"><option>10</option><option>20</option><option>30</option></select><button class="btn" id="bgo">ابدأ التدريب</button></div><div id="bq" style="margin-top:14px"></div>' +
    '<h2 style="margin-top:24px">تصفّح الأسئلة</h2><input type="search" id="bs" placeholder="ابحث في الأسئلة…" style="width:100%;max-width:520px"><div id="bl" style="margin-top:10px"></div>';
  $('#bgo').onclick = () => { const u = +$('#bu').value, n = +$('#bn').value; const p = POOL.filter(q => !u || L(q.les).u === u); quizW($('#bq'), pick(p, n)); };
  const list = () => { const s = $('#bs').value.trim(), u = +$('#bu').value; const r = POOL.filter(q => (!u || L(q.les).u === u) && (!s || (q.q + q.o[0] + (q.ay || '')).includes(s))).slice(0, 60); $('#bl').innerHTML = r.map(q => '<details class="card" style="margin:6px 0;padding:10px 14px"><summary>' + esc(q.q) + (q.ay ? ' ' + ay(q.ay) : '') + '</summary><p><b>الجواب:</b> ' + esc(q.o[0]) + '</p><p class="sm mut">' + esc(q.why) + '</p></details>').join('') || '<div class="empty">لا نتائج.</div>'; };
  $('#bs').oninput = list; $('#bu').onchange = list; list();
}

/* ---------- البطاقات ---------- */
function vCards() {
  const all = B.lessons.flatMap(l => l.cards.map(c => ({ f: c[0], b: c[1], id: 'K' + l.id + c[0], les: l.id })));
  app.innerHTML = '<h1>بطاقات المراجعة</h1><div class="row"><select id="cu"><option value="0">كل الوحدات</option>' + B.units.map(u => '<option value="' + u.id + '">' + esc(u.t) + '</option>').join('') + '</select><label class="row"><input type="checkbox" id="cr"> للمراجعة فقط</label><button class="btn g" id="cs">اخلط</button></div><p class="mut sm" id="cc"></p><div id="cb"></div>';
  let mix = false;
  const draw = () => { const u = +$('#cu').value, r = $('#cr').checked; let c = all.filter(x => (!u || L(x.les).u === u) && (!r || S.known[x.id] === 0)); if (mix) c = shuf(c); $('#cc').textContent = ar(c.length) + ' بطاقة · تعرف منها ' + ar(c.filter(x => S.known[x.id] === 1).length); cardsW($('#cb'), c); };
  $('#cu').onchange = draw; $('#cr').onchange = draw; $('#cs').onclick = () => { mix = true; draw(); }; draw();
}

/* ---------- الاختبارات ---------- */
function vExams() {
  app.innerHTML = '<h1>اختباراتي</h1><div class="grid">' +
    '<div class="card"><h3>الاختبار التشخيصي</h3><p class="sm mut">٢٠ سؤالًا من كل الوحدات، يحدد أين تبدأ.</p><button class="btn" data-x="diag">ابدأ</button></div>' +
    '<div class="card"><h3>اختبار وحدة</h3><select id="xu">' + B.units.map(u => '<option value="' + u.id + '">' + ar(u.id) + '. ' + esc(u.t) + '</option>').join('') + '</select><p class="sm mut">١٢ سؤالًا من الوحدة المختارة.</p><button class="btn" data-x="unit">ابدأ</button></div>' +
    '<div class="card"><h3>الاختبار النهائي</h3><p class="sm mut">٤٠ سؤالًا تغطي أبواب الكتاب كلها.</p><button class="btn au" data-x="final">ابدأ</button></div></div><div id="xb" style="margin-top:16px"></div>' +
    '<h2 style="margin-top:24px">سجل النتائج</h2>' + (S.exams.length ? '<div class="scroll"><table class="stack"><thead><tr><th>الاختبار</th><th>النتيجة</th><th>التاريخ</th></tr></thead><tbody>' + S.exams.slice().reverse().map(e => '<tr><td>' + esc(e.n) + '</td><td>' + ar(e.s) + '٪</td><td>' + esc(e.d) + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">لم تؤدِّ أي اختبار بعد.</div>');
  $$('[data-x]').forEach(b => b.onclick = () => {
    const x = b.dataset.x; let qs, name;
    if (x === 'diag') { qs = B.units.flatMap(u => pick(POOL.filter(q => L(q.les).u === u.id), 2)); qs = shuf(qs).slice(0, 20); name = 'التشخيصي'; }
    else if (x === 'unit') { const u = +$('#xu').value; qs = pick(POOL.filter(q => L(q.les).u === u), 12); name = 'الوحدة ' + ar(u) + ': ' + U(u).t; }
    else { qs = shuf(B.lessons.flatMap(l => pick(POOL.filter(q => q.les === l.id), l.id % 4 === 0 ? 2 : 1))).slice(0, 40); name = 'النهائي'; }
    $('#xb').scrollIntoView();
    quizW($('#xb'), qs, (pc, wrong) => {
      S.exams.push({ n: name, s: pc, d: today() });
      let extra = '';
      if (x === 'diag') {
        const per = {}; qs.forEach(q => { const u = L(q.les).u; per[u] = per[u] || [0, 0]; per[u][1]++; if (!wrong.includes(q)) per[u][0]++; });
        const weak = B.units.find(u => per[u.id] && per[u.id][0] / per[u.id][1] < 0.7) || B.units[0];
        S.diag = { s: pc, u: weak.id };
        extra = '<div class="note">نوصيك بالبدء من <b>الوحدة ' + ar(weak.id) + ': ' + weak.t + '</b>. <a class="btn" href="#lesson-' + B.lessons.find(l => l.u === weak.id).id + '">ابدأ منها</a></div>';
        if (weak.id > 1) B.lessons.filter(l => l.u <= weak.id).forEach(l => { S.les[l.id] = Object.assign(S.les[l.id] || {}, { open: 1 }); });
      }
      save(); return extra;
    });
  });
}

/* ---------- سجل الأخطاء ---------- */
function vMistakes() {
  const ids = Object.keys(S.mis).filter(Q);
  const by = {}; ids.forEach(id => { const q = Q(id); (by[q.les] = by[q.les] || []).push(q); });
  app.innerHTML = '<h1>أحتاج إلى مراجعة</h1><p class="mut">كل سؤال تخطئ فيه يُحفظ هنا، ويخرج من القائمة حين تجيبه صحيحًا مرتين.</p>' +
    (ids.length ? '<div class="row"><button class="btn au" id="mgo">تدرّب على أخطائي (' + ar(ids.length) + ')</button></div><div id="mq" style="margin-top:14px"></div><div class="grid" style="margin-top:14px">' + Object.keys(by).sort((a, b) => by[b].length - by[a].length).map(k => '<div class="card"><h3>' + esc(L(k).t) + '</h3><p class="mut sm">' + ar(by[k].length) + ' أسئلة · ص ' + L(k).p + '</p><div class="row"><a class="btn g" href="#lesson-' + k + '-1">راجع الشرح</a><button class="btn g" data-t="' + k + '">اسأل المعلّم</button></div></div>').join('') + '</div>' : '<div class="empty">لا أخطاء محفوظة. أحسنت!</div>');
  const g = $('#mgo'); if (g) g.onclick = () => quizW($('#mq'), shuf(ids.map(Q)).slice(0, 15), () => '');
  $$('[data-t]').forEach(b => b.onclick = () => { T.lesson = +b.dataset.t; T.pending = 'أخطأت في أسئلة من درس «' + L(b.dataset.t).t + '». اشرح لي النقاط التي يكثر فيها الخطأ ثم اختبرني بسؤال.'; location.hash = 'teacher'; });
}

/* ---------- التقدم ---------- */
function vProgress() {
  const acc = S.ans ? Math.round(S.right / S.ans * 100) : 0;
  app.innerHTML = '<h1>لوحة متابعة التقدم</h1><div class="stats"><div class="stat"><b>' + ar(pctDone()) + '٪</b>نسبة الإتقان</div><div class="stat"><b>' + ar(S.ans) + '</b>إجابة</div><div class="stat"><b>' + ar(acc) + '٪</b>دقة</div><div class="stat"><b>' + ar(S.exams.length) + '</b>اختبار</div></div>' +
    rankCard() +
    '<h2>الأوسمة</h2><div class="badges">' + badges().map(b => '<div class="badge' + (b[2] ? ' on' : '') + '"><svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 3l7 17 18 3-13 12 3 18-15-8-15 8 3-18L5 23l18-3z"/></svg><b>' + b[0] + '</b><span class="sm">' + b[1] + '</span></div>').join('') + '</div>' +
    (pctDone() === 100 ? '<div class="cert" id="cert"><h2>شهادة إتمام</h2><p>أتمّ المتعلم دراسة أبواب كتاب «ملخص عمدة البيان في تجويد القرآن» الثلاثين على منصة «بيان»، وأتقن تقويماتها كلها.</p><p class="sm">' + esc(today()) + '</p><p class="sm">تنبيه: هذه شهادة إتمام للدراسة النظرية، وإتقان الأداء يكون بالتلقي من شيخ متقن.</p><button class="btn au" id="prt">اطبع الشهادة</button></div>' : '<div class="note" style="margin:14px 0">تظهر هنا <b>شهادة الإتمام</b> حين تتقن الدروس الثلاثين.</div>') +
    '<h2>الإتقان حسب الوحدة</h2><div class="card bars">' + B.units.map(u => { const ls = B.lessons.filter(l => l.u === u.id), d = ls.filter(l => mastered(l.id)).length, p = Math.round(d / ls.length * 100); return '<div class="r"><span class="sm">' + esc(u.t) + '</span><div class="pbar" style="height:22px"><i style="width:' + p + '%"></i></div></div>'; }).join('') + '</div>' +
    '<h2 style="margin-top:20px">الدروس</h2><div class="scroll"><table class="stack"><thead><tr><th>الدرس</th><th>الحالة</th><th>أفضل نتيجة</th><th>أخطاء محفوظة</th></tr></thead><tbody>' + B.lessons.map(l => { const n = Object.keys(S.mis).filter(k => Q(k)?.les === l.id).length; return '<tr><td><a href="#lesson-' + l.id + '">' + ar(l.id) + '. ' + esc(l.t) + '</a></td><td>' + (mastered(l.id) ? 'متقن ✓' : S.les[l.id]?.open ? 'قيد التعلم' : 'لم يبدأ') + '</td><td>' + (S.les[l.id]?.best != null ? ar(S.les[l.id].best) + '٪' : '—') + '</td><td>' + (n ? ar(n) : '—') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="row" style="margin-top:18px"><button class="btn g" id="reset">مسح التقدم والبدء من جديد</button><span id="rs"></span></div>';
  const pr = $('#prt'); if (pr) pr.onclick = () => { try { print(); } catch (e) {} };
  $('#reset').onclick = () => { $('#rs').innerHTML = 'هل أنت متأكد؟ <button class="btn" id="rsy">نعم، امسح</button>'; $('#rsy').onclick = () => { S = { v: 1, t: 0, les: {}, mis: {}, exams: [], diag: null, last: 1, known: {}, days: [], ans: 0, right: 0 }; save(); route(); }; };
}

/* ---------- القاموس والبحث ---------- */
function vGlossary() {
  app.innerHTML = '<h1>قاموس مصطلحات التجويد</h1><input type="search" id="gs" placeholder="ابحث عن مصطلح…" style="width:100%;max-width:520px"><div class="grid" id="gl" style="margin-top:14px"></div>';
  const draw = () => { const s = $('#gs').value.trim(); $('#gl').innerHTML = B.glossary.filter(g => !s || g[0].includes(s) || g[1].includes(s)).map(g => '<div class="card"><h3>' + esc(g[0]) + '</h3><p>' + esc(g[1]) + '</p><a class="sm" href="#lesson-' + g[2] + '-1">' + esc(L(g[2]).t) + ' · ص ' + L(g[2]).p + '</a></div>').join('') || '<div class="empty">لا نتائج.</div>'; };
  $('#gs').oninput = draw; draw();
}
function vSearch() {
  app.innerHTML = '<h1>البحث في محتوى الكتاب</h1><input type="search" id="ss" placeholder="مثال: القلقلة، الإخفاء، هاء السكت…" style="width:100%;max-width:620px" autofocus><div id="sr" style="margin-top:14px"></div>';
  const norm = s => s.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا');
  const draw = () => {
    const s = norm($('#ss').value.trim()); if (s.length < 2) { $('#sr').innerHTML = '<p class="mut">اكتب حرفين على الأقل.</p>'; return; }
    const res = [];
    B.lessons.forEach(l => { if (norm(l.t).includes(s)) res.push([l, 'عنوان الدرس', l.t]); l.ex.forEach(p => { const t = strip(p); if (norm(t).includes(s)) res.push([l, 'الشرح', t]); }); });
    B.glossary.forEach(g => { if (norm(g[0] + ' ' + g[1]).includes(s)) res.push([L(g[2]), 'القاموس', g[0] + ': ' + g[1]]); });
    $('#sr').innerHTML = res.length ? '<p class="mut">' + ar(res.length) + ' نتيجة</p>' + res.slice(0, 50).map(r => '<a class="card tile" style="margin:8px 0" href="#library-' + r[0].id + '"><span class="tag">' + r[1] + ' · ' + esc(r[0].t) + ' · ص ' + r[0].p + '</span><p style="margin:6px 0 0">' + esc(r[2].length > 260 ? r[2].slice(0, 260) + '…' : r[2]) + '</p></a>').join('') : '<div class="empty">لا نتائج.</div>';
  };
  $('#ss').oninput = draw; draw();
}

/* ---------- مصفوفة التغطية ---------- */
const BOOK = [['مبادئ علم التجويد', '13', [1]], ['أركان التجويد، مراتب التلاوة', '15', [2]], ['اللحن الجلي والخفي', '16', [3]], ['أحكام الاستعاذة والبسملة', '18', [4]], ['باب مخارج الحروف', '20', [5, 6, 7]], ['باب صفات الحروف', '27', [8, 9]], ['أحكام النون الساكنة والتنوين', '34', [10, 11]], ['أحكام الميم الساكنة', '39', [12]], ['حكم النون والميم المشددتين', '39', [12]], ['لام التعريف ولام الفعل ولام الحرف', '40', [13]], ['المتماثلان والمتجانسان والمتقاربان', '43', [14]], ['الإدغام التام والناقص', '45', [15]], ['باب التفخيم والترقيق', '46', [16, 17]], ['باب المد والقصر', '50', [18, 19, 20]], ['أحكام الهمزة', '57', [21]], ['التقاء الهمزتين من كلمة', '61', [22]], ['باب التقاء الساكنين', '64', [23]], ['باب هاء الكناية', '68', [24]], ['باب الوقف', '70', [25]], ['هاء السكت (والسكتات)', '76–77', [26]], ['باب المقطوع والموصول', '78', [27]], ['باب هاء التأنيث', '88', [28]], ['ما ينبغي مراعاته لحفص من الشاطبية', '94', [29]], ['أسماء القراء السبعة ورواتهم', '101', [30]]];
function vCoverage() {
  app.innerHTML = '<h1>مصفوفة تغطية أبواب الكتاب</h1><p class="mut">كل باب في فهرس الكتاب (ص ١٠٤–١٠٥) وما يقابله من دروس المنصة. المقدمات (كلمة الوزارة، المؤلف في سطور، الإهداء، التقريظ، المقدمة، الخاتمة) لا تحوي أحكامًا فلم تُجعل دروسًا.</p>' +
    '<div class="scroll"><table class="stack"><thead><tr><th>باب الكتاب</th><th>الصفحة</th><th>دروس المنصة</th><th>الأسئلة</th><th>حالتك</th></tr></thead><tbody>' + BOOK.map(b => '<tr><td>' + b[0] + '</td><td>' + ar(b[1]) + '</td><td>' + b[2].map(i => '<a href="#lesson-' + i + '">' + ar(i) + '. ' + esc(L(i).t) + '</a>').join('<br>') + '</td><td>' + ar(POOL.filter(q => b[2].includes(q.les)).length) + '</td><td>' + (b[2].every(mastered) ? 'متقن ✓' : b[2].some(mastered) ? 'جزئي' : '—') + '</td></tr>').join('') + '</tbody></table></div>' +
    '<div class="card" style="margin-top:18px"><h3>ملف التسليم للمراجعة</h3><p class="sm">لنقل المحتوى إلى نموذج آخر (مثل ChatGPT) لمراجعة التصميم التعليمي والأسئلة: انسخ المحتوى كاملًا بصيغة نصية منظمة، ثم الصقه هناك مع طلب المراجعة.</p><div class="row"><button class="btn" id="cp">انسخ المحتوى كاملًا</button><span id="cpr" class="sm"></span></div><textarea id="cpt" hidden style="width:100%;height:160px;margin-top:8px"></textarea></div>';
  $('#cp').onclick = () => {
    const md = '# محتوى منصة بيان — من كتاب ملخص عمدة البيان في تجويد القرآن\nطلب المراجعة: راجع دقة الأحكام والأسئلة والتصميم التعليمي، واقترح تبسيطًا وأنشطة إضافية، دون الخروج عن الكتاب.\n\n' + B.lessons.map(l => '## ' + l.id + '. ' + l.t + ' (ص ' + l.p + ')\n' + l.ex.map(p => '- ' + strip(p)).join('\n') + (l.examples ? '\nأمثلة: ' + l.examples.map(e => plainAy(e.q) + ' ← ' + e.r).join('؛ ') : '') + '\nالأسئلة:\n' + l.quiz.map(q => '- ' + q.q + ' (الصواب: ' + q.o[0] + '؛ الخيارات الأخرى: ' + q.o.slice(1).join('، ') + ')').join('\n')).join('\n\n');
    navigator.clipboard.writeText(md).then(() => { $('#cpr').textContent = 'تم النسخ (' + ar(md.length) + ' حرفًا).'; }).catch(() => { const t = $('#cpt'); t.hidden = false; t.value = md; t.select(); $('#cpr').textContent = 'لم يُسمح بالنسخ التلقائي؛ حدّد النص أدناه وانسخه.'; });
  };
}

/* ---------- تحدي السرعة ---------- */
function vChallenge() {
  app.innerHTML = '<h1>تحدي السرعة</h1><p class="mut">ستون ثانية: تظهر عبارة من أبواب الكتاب، فاحكم عليها بـ«صحيحة» أو «خطأ». كل إجابة صحيحة نقطة، والخاطئة تُنقص ثلاث ثوانٍ.</p><div class="row"><select id="cu2"><option value="0">كل الوحدات</option>' + B.units.map(u => '<option value="' + u.id + '">' + esc(u.t) + '</option>').join('') + '</select><button class="btn au" id="cgo">ابدأ</button><span>رقمك القياسي: <b>' + ar(S.best || 0) + '</b></span></div><div id="cbx" style="margin-top:16px"></div>';
  let tm = null, key = null;
  $('#cgo').onclick = () => {
    clearInterval(tm); if (key) removeEventListener('keydown', key);
    const u = +$('#cu2').value, pool = POOL.filter(q => q.o.length > 1 && (!u || L(q.les).u === u));
    let left = 60, sc = 0, tot = 0, cur = null;
    const next = () => { const q = pick(pool, 1)[0], truth = Math.random() < .5; cur = { q, truth, a: truth ? q.o[0] : q.o[1 + Math.floor(Math.random() * (q.o.length - 1))] }; draw(); };
    const draw = () => {
      $('#cbx').innerHTML = '<div class="card qbox chal"><div class="row" style="justify-content:space-between"><b class="tmr">' + ar(left) + ' ث</b><b>النقاط: ' + ar(sc) + '</b></div><div class="pbar" style="margin:8px 0 14px"><i class="tbar" style="width:' + (left / 60 * 100) + '%"></i></div><h3>' + esc(cur.q.q) + '</h3>' + (cur.q.ay ? '<div>' + ay(cur.q.ay) + '</div>' : '') + '<p style="font-size:20px">الجواب: <b style="color:var(--hl)">' + esc(cur.a) + '</b></p><div class="row"><button class="btn" data-v="1" style="flex:1;justify-content:center">صحيحة</button><button class="btn g" data-v="0" style="flex:1;justify-content:center">خطأ</button></div><p class="sm mut">يمكنك استعمال السهم الأيمن للصحيحة والأيسر للخطأ.</p></div>';
      $$('[data-v]', $('#cbx')).forEach(b => b.onclick = () => ans(b.dataset.v === '1'));
    };
    const ans = v => { if (left <= 0) return; tot++; const ok = v === cur.truth; if (ok) sc++; else left = Math.max(0, left - 3); record(cur.q, ok); next(); };
    key = e => { if (!$('#cbx')) return; if (e.key === 'ArrowRight') ans(true); if (e.key === 'ArrowLeft') ans(false); };
    addEventListener('keydown', key);
    tm = setInterval(() => {
      left--;
      const box = $('#cbx');
      if (!box) { clearInterval(tm); removeEventListener('keydown', key); return; }
      const t = $('.tmr'), b = $('.tbar'); if (t) t.textContent = ar(Math.max(0, left)) + ' ث'; if (b) b.style.width = Math.max(0, left / 60 * 100) + '%';
      if (left <= 0) {
        clearInterval(tm); removeEventListener('keydown', key);
        const best = sc > (S.best || 0); if (best) S.best = sc; save();
        box.innerHTML = '<div class="card qbox"><h2>انتهى الوقت</h2><p style="font-size:22px">النقاط: <b>' + ar(sc) + '</b> من ' + ar(tot) + '</p>' + (best ? '<p class="tag">رقم قياسي جديد!</p>' : '') + '<button class="btn au" id="cag">العب مرة أخرى</button></div>';
        $('#cag').onclick = () => $('#cgo').click();
      }
    }, 1000);
    next();
  };
}

/* ---------- تصدير ---------- */
addEventListener('claude:export', e => { e.detail.setRows?.('#app', B.lessons.map(l => ({ 'الدرس': l.t, 'الصفحات': l.p, 'الحالة': mastered(l.id) ? 'متقن' : '' }))); });

route();
}
