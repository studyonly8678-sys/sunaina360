/* مختبر الواقع الافتراضي — نموذج ثلاثي الأبعاد لمخارج الحروف */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const B = window.B;
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const $ = s => document.querySelector(s);
const panel = $('#panel');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- المشهد ---------- */
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
const scene = new THREE.Scene();
const bg = new THREE.Color('#061713');
scene.background = bg;
scene.fog = new THREE.Fog('#061713', 14, 30);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 100);
camera.position.set(1.3, -0.2, 11);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.target.set(1.3, -0.5, 0); controls.minDistance = 3; controls.maxDistance = 18;
scene.add(new THREE.HemisphereLight('#fff6e0', '#0d3a30', 1.1));
const dl = new THREE.DirectionalLight('#ffffff', 1.4); dl.position.set(-3, 4, 5); scene.add(dl);

const model = new THREE.Group(); scene.add(model);
/* تحويل إحداثيات الرسم المسطح (٣٦٠×٣٣٠) إلى المشهد */
const P = (x, y, z = 0) => new THREE.Vector3((180 - x) / 55, (190 - y) / 55, z);
const tube = (pts, r, color, opts = {}) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => P(p[0], p[1], p[2] || 0)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, r, 12, false), new THREE.MeshStandardMaterial({ color, roughness: .5, metalness: .1, transparent: !!opts.op, opacity: opts.op || 1 }));
  model.add(m); return m;
};
/* الرأس (هيكل شفاف) */
tube([[18, 150], [16, 110], [30, 78], [70, 62], [160, 58], [250, 62], [300, 80], [314, 120], [314, 200], [312, 320]], .035, '#7fb8a8', { op: .35 });
/* سقف الأنف والحنك */
tube([[24, 140], [60, 128], [100, 132], [200, 128], [240, 128], [262, 150]], .03, '#7fb8a8', { op: .5 });
const palate = tube([[78, 152], [100, 142], [130, 134], [170, 133], [200, 136], [240, 140], [256, 158], [262, 178], [256, 192]], .07, '#d9b25c');
/* الجدار الخلفي للحلق والقصبة */
tube([[290, 150], [292, 220], [290, 300], [288, 360]], .04, '#7fb8a8', { op: .5 });
tube([[272, 300], [272, 360]], .03, '#7fb8a8', { op: .4 });
/* اللسان: شكل مجسم */
{
  const s = new THREE.Shape();
  const pts = [[60, 206], [80, 190], [110, 176], [150, 172], [190, 176], [228, 186], [252, 206], [264, 236], [268, 300], [240, 300], [200, 250], [120, 230], [70, 222]];
  pts.forEach((p, i) => { const v = P(p[0], p[1]); i ? s.lineTo(v.x, v.y) : s.moveTo(v.x, v.y); });
  const g = new THREE.ExtrudeGeometry(s, { depth: .9, bevelEnabled: true, bevelSize: .08, bevelThickness: .12, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -.45);
  const tongue = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c06a76', roughness: .45 }));
  tongue.name = 'tongue'; model.add(tongue);
}
/* الشفتان والأسنان */
const lipM = new THREE.MeshStandardMaterial({ color: '#b8545f', roughness: .4 });
[[30, 186], [30, 210]].forEach(([x, y]) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.1, .7, 6, 12), lipM); m.rotation.x = Math.PI / 2; m.position.copy(P(x, y)); model.add(m); });
const toothM = new THREE.MeshStandardMaterial({ color: '#f5f1e6', roughness: .3 });
[[54, 176, -.4], [58, 214, .4]].forEach(([x, y, rz]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.13, .32, .7), toothM); m.position.copy(P(x, y)); m.rotation.z = rz; model.add(m); });
/* الرئتان */
const lungM = new THREE.MeshStandardMaterial({ color: '#3fb594', transparent: true, opacity: .18 });
[[255, 395, .5], [255, 395, -.5]].forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.55, 24, 16), lungM); m.scale.set(.8, 1.2, .7); m.position.copy(P(x, y, z)); model.add(m); });
/* الوتران الصوتيان: حلقة تهتز في الجهر */
const cords = new THREE.Mesh(new THREE.TorusGeometry(.16, .025, 8, 24), new THREE.MeshStandardMaterial({ color: '#e0bd6a', emissive: '#000' }));
cords.rotation.x = Math.PI / 2; cords.position.copy(P(281, 320)); model.add(cords);

/* ---------- لوحات نصية (تعمل داخل الواقع الافتراضي أيضًا) ---------- */
function textCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function numSprite(n) {
  const c = textCanvas(128, 128), x = c.getContext('2d');
  x.fillStyle = '#e0bd6a'; x.beginPath(); x.arc(64, 64, 58, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#082f25'; x.font = 'bold 66px Amiri, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ar(n), 64, 70);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sp.scale.set(.26, .26, 1); sp.renderOrder = 5; return sp;
}
const board = (() => {
  const c = textCanvas(1024, 520), tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.32), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.position.set(0, 3.7, -.2); m.scale.setScalar(1.4); m.visible = false; model.add(m);
  const draw = (title, lines) => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 520);
    x.fillStyle = 'rgba(8,47,37,.94)'; x.strokeStyle = '#e0bd6a'; x.lineWidth = 6;
    x.beginPath(); x.roundRect(6, 6, 1012, 508, 36); x.fill(); x.stroke();
    x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#e0bd6a'; x.font = 'bold 58px Amiri, serif'; x.fillText(title, 980, 90);
    x.fillStyle = '#f3ecda'; x.font = '40px "IBM Plex Sans Arabic", sans-serif';
    let y = 170; lines.forEach(t => { const words = t.split(' '); let line = ''; words.forEach(w => { const tryL = line ? line + ' ' + w : w; if (x.measureText(tryL).width > 930) { x.fillText(line, 980, y); y += 58; line = w; } else line = tryL; }); x.fillText(line, 980, y); y += 64; });
    tex.needsUpdate = true; m.visible = true;
  };
  return { m, draw };
})();

/* ---------- نقاط المخارج ---------- */
const HS = { s2: [24, 198], s1: [48, 214], l10: [62, 180], l9: [66, 198], l8: [86, 160], l6: [104, 154], l7: [122, 160], l5: [138, 168], l4: [160, 176, .38], l3: [184, 146], l2: [222, 150], l1: [246, 166], h3: [290, 205], h2: [290, 245], h1: [290, 285], jawf: [175, 205], kh: [130, 108] };
const order = Object.keys(HS);
const spots = [];
const glowM = new THREE.MeshStandardMaterial({ color: '#e0bd6a', emissive: '#5a4310', transparent: true, opacity: .55 });
order.forEach((id, i) => {
  const [x, y, z] = HS[id];
  const g = new THREE.Group(); g.position.copy(P(x, y, z || .78));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), glowM.clone()); g.add(halo);
  const sp = numSprite(i + 1); g.add(sp);
  g.userData = { id, halo }; halo.userData.spot = g; sp.userData.spot = g;
  model.add(g); spots.push(g);
});
const pickables = spots.flatMap(s => s.children);
const mk = id => B.makharij.find(m => m.id === id);

/* ---------- جريان الهواء ---------- */
const N = 160;
const pg = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
const air = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#f6dc96', size: .07, transparent: true, opacity: .9, depthWrite: false }));
model.add(air);
let flow = null; const seeds = [...Array(N)].map(() => [Math.random(), (Math.random() - .5) * .35, (Math.random() - .5) * .35]);
function setFlow(id, style = {}) {
  const [x, y] = HS[id];
  const path = [[278, 400], [280, 330], [286, 260], [270, 200]];
  if (id.startsWith('h')) path.splice(3, 1, [x - 6, y]);
  else if (id === 'kh') path.push([250, 150], [180, 112], [100, 112], [40, 132], [5, 135]);
  else { path.push([x + 8, y - 4]); if (!['s1', 's2'].includes(id)) path.push([40, 198]); path.push([0, 198]); }
  flow = { curve: new THREE.CatmullRomCurve3(path.map(p => P(p[0], p[1], .1))), stopAt: path.findIndex(p => p[0] === x + 8) / (path.length - 1), style };
}
setFlow('jawf');

/* ---------- واجهة ---------- */
let mode = 'explore', active = null, quizL = null, score = [0, 0];
function select(id) {
  active = id;
  spots.forEach(s => { const on = s.userData.id === id; s.userData.halo.material.opacity = on ? .95 : .4; s.scale.setScalar(on ? 1.35 : 1); });
  setFlow(id);
  const m = mk(id), n = order.indexOf(id) + 1;
  if (mode === 'quiz') return answer(id);
  panel.innerHTML = '<h2>' + ar(n) + '. ' + esc(m.n) + '</h2><p class="mut">' + esc(m.g) + '</p><p style="font:700 30px Amiri">' + esc(m.l) + '</p>' + (m.d ? '<p>' + esc(m.d) + '</p>' : '') + '<p class="mut">تابع النقاط الذهبية: الهواء يخرج من الرئتين ويمرّ بالحلق حتى يصل إلى هذا المخرج.</p>';
  board.draw(ar(n) + '. ' + m.n, ['الحروف: ' + m.l, m.d || m.g]);
}
function newQ() {
  quizL = B.letters[Math.floor(Math.random() * B.letters.length)];
  panel.innerHTML = '<h2>اختبرني</h2><p>اضغط على مخرج حرف:</p><p style="font:700 54px Amiri;color:var(--gold);margin:0">' + quizL.c + '</p><p class="mut">' + quizL.n + ' · النتيجة ' + ar(score[0]) + ' من ' + ar(score[1]) + '</p>';
  board.draw('أين مخرج حرف ' + quizL.c + '؟', ['اضغط على الكرة المرقمة الصحيحة', 'النتيجة: ' + ar(score[0]) + ' من ' + ar(score[1])]);
}
function answer(id) {
  if (!quizL) return newQ();
  score[1]++; const ok = id === quizL.m; if (ok) score[0]++;
  const right = mk(quizL.m);
  spots.forEach(s => { if (s.userData.id === quizL.m) { s.userData.halo.material.opacity = 1; s.scale.setScalar(1.5); } });
  setFlow(quizL.m);
  panel.innerHTML = '<h2 class="' + (ok ? 'ok' : 'bad') + '">' + (ok ? 'صحيح!' : 'ليس هذا') + '</h2><p>' + quizL.n + ' يخرج من: <b>' + esc(right.n) + '</b> (رقم ' + ar(order.indexOf(quizL.m) + 1) + ').</p><button class="b on" id="nq">حرف آخر</button>';
  board.draw(ok ? 'صحيح!' : 'ليس هذا', [quizL.n + ' يخرج من: ' + right.n, 'اضغط على أي كرة للسؤال التالي']);
  quizL = null; $('#nq').onclick = newQ;
}
/* مختبر الصفات: الجهر والهمس والشدة والرخاوة والاستعلاء */
let sif = null;
function sifatUI() {
  panel.innerHTML = '<h2>مختبر الصفات</h2><p>اختر حرفًا لترى أثر صفاته على الهواء والصوت:</p><div>' + B.letters.map(x => '<button class="lt" data-c="' + x.c + '">' + x.c + '</button>').join('') + '</div><div id="sv"></div>';
  panel.querySelectorAll('.lt').forEach(b => b.onclick = () => {
    panel.querySelectorAll('.lt').forEach(x => x.classList.toggle('on', x === b));
    const x = B.letters.find(l => l.c === b.dataset.c); sif = x;
    const has = s => x.s.includes(s);
    select2(x.m);
    const rows = [['جريان النفس', has('الهمس') ? 90 : 25, has('الهمس') ? 'همس: النفس يجري' : 'جهر: النفس يحتبس'], ['جريان الصوت', has('الرخاوة') ? 90 : has('التوسط') ? 55 : 12, has('الرخاوة') ? 'رخاوة' : has('التوسط') ? 'توسط' : 'شدة: الصوت ينحبس'], ['ارتفاع اللسان', has('الاستعلاء') ? 95 : 20, has('الاستعلاء') ? 'استعلاء: يرتفع أقصاه' : 'استفال']];
    $('#sv').innerHTML = '<h2 style="margin-top:10px">' + x.n + '</h2>' + rows.map(r => '<div class="meter"><span>' + r[0] + '</span><span><i style="width:' + r[1] + '%"></i>' + r[2] + '</span></div>').join('') + '<p class="mut">صفاته: ' + x.s.join('، ') + '</p><p class="mut">في النموذج: كثافة الهواء تمثل الهمس، واهتزاز الحلقة الذهبية أسفل الحلق يمثل الجهر، وتوقف الهواء عند المخرج يمثل الشدة، وارتفاع أقصى اللسان يمثل الاستعلاء.</p>';
    board.draw(x.n + ' (' + x.c + ')', x.s.slice(0, 7).map((s, i) => (i ? '' : 'الصفات: ') + s).join('، ').match(/.{1,60}(\s|$)/g) || []);
  });
}
function select2(id) { const keep = mode; active = id; spots.forEach(s => { const on = s.userData.id === id; s.userData.halo.material.opacity = on ? .95 : .4; s.scale.setScalar(on ? 1.35 : 1); }); setFlow(id); mode = keep; }
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
  mode = b.dataset.mode; sif = null;
  document.querySelectorAll('[data-mode]').forEach(x => x.classList.toggle('on', x === b));
  if (mode === 'quiz') { score = [0, 0]; newQ(); } else if (mode === 'sifat') sifatUI(); else select('l1');
});

/* ---------- الاختيار بالفأرة واللمس ووحدات التحكم ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function hit(r) { const h = r.intersectObjects(pickables, false)[0]; return h ? (h.object.userData.spot || h.object.parent) : null; }
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
  const s = hit(ray); if (s && mode !== 'sifat') select(s.userData.id);
});
const tmp = new THREE.Matrix4();
for (let i = 0; i < 2; i++) {
  const ctl = renderer.xr.getController(i);
  ctl.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -4)]), new THREE.LineBasicMaterial({ color: '#e0bd6a' })));
  ctl.addEventListener('select', () => {
    tmp.identity().extractRotation(ctl.matrixWorld);
    ray.camera = renderer.xr.getCamera(); ray.ray.origin.setFromMatrixPosition(ctl.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(tmp);
    const s = hit(ray);
    if (s) { if (mode === 'sifat') mode = 'explore'; select(s.userData.id); }
  });
  scene.add(ctl);
}

/* ---------- الواقع الافتراضي والمعزز (أزرار عربية) ---------- */
let session = null;
async function startXR(kind) {
  if (session) { session.end(); return; }
  try {
    session = await navigator.xr.requestSession(kind, kind === 'immersive-ar' ? { optionalFeatures: ['local-floor'] } : { optionalFeatures: ['local-floor', 'bounded-floor'] });
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(session);
    if (kind === 'immersive-ar') { scene.background = null; scene.fog = null; model.scale.setScalar(.12); model.position.set(0, 1.2, -.7); }
    else { model.scale.setScalar(.32); model.position.set(0, 1.45, -1.6); }
    board.m.visible = true; if (!active) select('l1');
    session.addEventListener('end', () => { session = null; scene.background = bg; scene.fog = new THREE.Fog('#061713', 14, 30); model.scale.setScalar(1); model.position.set(0, 0, 0); });
  } catch (e) { panel.innerHTML = '<h2>تعذّر بدء الجلسة</h2><p>جهازك أو متصفحك لا يسمح بها الآن. جرّب متصفح نظارة الواقع الافتراضي، أو متصفح كروم على هاتف أندرويد للواقع المعزز.</p>'; session = null; }
}
if (navigator.xr) {
  navigator.xr.isSessionSupported('immersive-vr').then(ok => { const b = $('#vr'); b.hidden = !ok; b.onclick = () => startXR('immersive-vr'); }).catch(() => {});
  navigator.xr.isSessionSupported('immersive-ar').then(ok => { const b = $('#ar'); b.hidden = !ok; b.onclick = () => startXR('immersive-ar'); }).catch(() => {});
}

/* ---------- الحركة ---------- */
const tongue = model.getObjectByName('tongue');
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime(), dt = Math.min(clock.getDelta(), .05);
  const hams = sif ? sif.s.includes('الهمس') : false, jahr = sif ? sif.s.includes('الجهر') : true;
  const shidda = sif ? sif.s.includes('الشدة') : false, istila = sif ? sif.s.includes('الاستعلاء') : false;
  const speed = .22, dens = sif ? (hams ? 1 : .45) : .8;
  for (let i = 0; i < N; i++) {
    const s = seeds[i]; let u = (s[0] + t * speed) % 1;
    if (shidda && flow.stopAt > 0) { const cyc = (t * .5) % 1; if (cyc < .55 && u > flow.stopAt) u = flow.stopAt - .02 * Math.random(); }
    const visible = i / N < dens;
    const p = flow.curve.getPointAt(u);
    pos[i * 3] = p.x + s[1] * .25; pos[i * 3 + 1] = p.y + s[2] * .25; pos[i * 3 + 2] = p.z + s[1] * .5 * (visible ? 1 : 0) + (visible ? 0 : 999);
  }
  pg.attributes.position.needsUpdate = true;
  cords.scale.setScalar(jahr ? 1 + Math.sin(t * 40) * .12 : 1);
  cords.material.emissive.set(jahr ? '#6b4e12' : '#000');
  if (tongue) { const target = istila ? .14 : 0; tongue.position.y += (target - tongue.position.y) * .08; }
  spots.forEach((s, i) => { if (s.userData.id !== active) s.userData.halo.scale.setScalar(1 + Math.sin(t * 2 + i) * .08); });
  if (!renderer.xr.isPresenting) { controls.update(); board.m.lookAt(camera.position); }
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
document.fonts?.ready.then(() => { spots.forEach((s, i) => { const old = s.children[1]; s.remove(old); const n = numSprite(i + 1); n.userData.spot = s; s.add(n); pickables.splice(pickables.indexOf(old), 1, n); }); });
