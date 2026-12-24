// Research notes: [title, unused, evidence, limits, source, link]
const WHY = [
  ["Recall instead of rereading", "", "In a word-pair experiment, people who kept being tested remembered about 80% a week later. Those whose learned words were dropped from testing remembered about 36%.", "These were foreign vocabulary words, so don’t expect the same gap for drug mechanisms.", "A paper summarizing Karpicke and Roediger 2008", "https://sites.lifesci.ucla.edu/psych-bjorklab/wp-content/uploads/sites/13/2016/11/soderstorm_kerr.pdf"],
  ["Decide the cue to start", "", "An analysis of 94 independent tests found a medium-to-large effect on reaching goals (d = .65).", "The effect is weaker when you don’t really want the goal.", "Gollwitzer and Sheeran 2006", "https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f"],
  ["Leave one line before you switch", "", "Part of your attention stays on unfinished work. People who wrote a short plan for resuming did better on the next task.", "The experiments used interrupted work tasks.", "Leroy and Glomb 2018", "https://econpapers.repec.org/RePEc:inm:ororsc:v:29:y:2018:i:3:p:380-397"],
  ["Choose your own breaks", "", "Among students, fixed 25-minute blocks built fatigue faster than self-chosen breaks, with no better results.", "It looked at a single 2-hour study session.", "Study comparing three break styles, 2025", "https://pmc.ncbi.nlm.nih.gov/articles/PMC12292963/"],
  ["See your progress", "", "Across 138 experiments, people prompted to check progress more often reached more goals, especially when they recorded it.", "Many of the studies were about health goals.", "Harkin et al. 2016", "https://eprints.whiterose.ac.uk/id/eprint/87431/"],
  ["Move after you memorize", "", "Across 25 studies, exercise after learning helped memory. Exercise right before learning had no clear effect.", "Exercise type and timing varied a lot between studies.", "Meta-analysis of acute exercise and memory, 2019", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6523402"],
  ["Review at growing gaps", "", "In a study of more than 1,300 people, spreading a review out beat repeating it right away, and the best gap grew with how long they had to remember.", "The 1, 3 and 7 day steps here are a simple default, not numbers from the paper.", "Cepeda et al. 2008", "https://doi.org/10.1111/j.1467-9280.2008.02209.x"],
  ["Vivid photos, one red button", "", "In simulated study rooms, blue felt calmest, but reading scores were higher with vivid colors than pale ones.", "Only 24 students took part, and a well-known red and blue effect failed to repeat in a larger study (Steele 2014). No color is proven best for focus. Dimming the photo while you work is a design choice.", "Al-Ayash et al. 2016", "https://doi.org/10.1002/col.21949"],
  ["Green for breaks", "", "After a 40-second look at a flowering green roof, 150 students made fewer attention errors than those who saw bare concrete.", "They looked at a rooftop meadow in a city. This photo is a different scene and hasn’t been tested.", "Lee et al. 2015", "https://findanexpert.unimelb.edu.au/scholarlywork/977781-40-second-green-roof-views-sustain-attention--the-role-of-micro-breaks-in-attention-restoration"]
];

{
const $ = s => document.querySelector(s), M = $("#m"), TITLE = document.title;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const pad = n => String(n).padStart(2, "0");
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
let mode = "", noSave = false, exp = new Set(), S = {}, col = null, ready = false, dirty = {}, timer = {}, busy = {}, failed = false, sel = null, open = null, month = null, openG = null, undo = null, wait = false, down = false;

// ---------- Saving ----------
const clone = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const status = t => { $("#st").textContent = t; };
const saved = () => status(mode === "local" ? "Saved in this browser" : "Saved");
function save(id, ms = 0) {
  dirty[id] = (dirty[id] || 0) + 1; status("Saving"); memo.clear();
  clearTimeout(timer[id]); timer[id] = setTimeout(() => flush(id), ms);
}
async function flush(id) {
  if (!col || busy[id] || !dirty[id]) return;
  busy[id] = true;
  const v = dirty[id];
  try {
    const r = col.doc(id);
    await (S[id] === undefined ? r.delete() : r.set(clone(S[id])));
    if (dirty[id] === v) delete dirty[id];
    failed = false; wrote = true;
  } catch (e) {
    // someone who may look but not save: keep their planner in their own browser
    if (mode === "cloud" && !wrote && !had && e && e.code === "invalid_argument") { busy[id] = false; return toLocal(S); }
    failed = true;
  }
  busy[id] = false;
  if (failed) status("Couldn’t save. Tap to retry");
  else if (dirty[id]) flush(id);
  else if (!Object.keys(dirty).length) saved();
}
$("#st").onclick = () => { if (failed) { status("Saving"); Object.keys(dirty).forEach(flush); } };
addEventListener("visibilitychange", () => { if (document.hidden) Object.keys(dirty).forEach(flush); });
function can() { if (!ready) toast("Still connecting to storage. Try again in a moment"); return ready; }
const LK = "year-planner-v1", LC = LK + "-cloud";
let wrote = false, had = false;
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => localStorage.setItem(k, v) };
function toLocal(keep) {
  mode = "local"; const read = () => { try { return JSON.parse(ls.get(LK)) || {}; } catch (e) { return {}; } };
  const put = f => { const d = read(); f(d); ls.set(LK, JSON.stringify(d)); };
  col = { doc: id => ({ set: async v => put(d => { d[id] = v; }), delete: async () => put(d => { delete d[id]; }) }) };
  S = { ...read(), ...clone(keep || {}) }; memo.clear(); ready = true; noSave = false;
  if (keep) { dirty = {}; Object.keys(S).forEach(k => save(k)); } else saved();
  later();
}
(async () => {
  const on = () => { if (ready) return; ready = true; mode = "cloud"; clearTimeout(slow); try { localStorage.setItem(LC, "1"); } catch (e) {} saved(); noSave = false; later(); };
  const slow = setTimeout(() => { if (!ready) { status("Connecting"); noSave = true; later(); } }, 10000);
  const no = () => { clearTimeout(slow); if (mode === "local") return; ready = false; noSave = true; status("Couldn’t connect. Refresh the page"); later(); };
  const none = () => { clearTimeout(slow); if (ls.get(LC)) no(); else toLocal(); };
  try {
    if (!window.claude?.use) return none();
    const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]);
    const id = db && user && await user.id();
    if (!id) return none();
    col = db.collection("data/users/" + id); mode = "cloud";
    col.onSnapshot(q => {
      if (mode === "local") return;
      const n = {};
      q.docs.forEach(d => { n[d.id] = clone(d.data()); });
      if (q.docs.length) had = true;
      for (const k in dirty) { if (S[k] === undefined) delete n[k]; else n[k] = S[k]; }
      const ch = JSON.stringify(n) !== JSON.stringify(S);
      S = n; memo.clear();
      if (!q.metadata.fromCache) on();
      if (ch) later();
    }, no);
  } catch (e) { no(); }
})();

setTimeout(() => socStart());

// ---------- Installed desktop app only: icon, menu bar time, notifications ----------
let desk = null, trayKey = "", prev = null, asked = false;
function appIcon(px, mono) { // snowy house; mono is the one-colour menu bar version
  const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"), k = px / 256; g.scale(k, k);
  const box = (x, y, w, h, rr, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, rr); g.fill(); };
  if (mono) { g.fillStyle = "#000"; g.beginPath(); g.moveTo(128, 18); g.lineTo(244, 122); g.lineTo(214, 122); g.lineTo(214, 238); g.lineTo(42, 238); g.lineTo(42, 122); g.lineTo(12, 122); g.fill(); g.globalCompositeOperation = "destination-out"; box(100, 140, 56, 98, [28, 28, 0, 0], "#000"); return c.toDataURL("image/png"); }
  g.beginPath(); g.roundRect(12, 12, 232, 232, 52); g.clip();
  const s = g.createLinearGradient(0, 12, 0, 244); s.addColorStop(0, "#a9c9f2"); s.addColorStop(1, "#fbd3cd"); g.fillStyle = s; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#a8324a"; g.fillRect(56, 112, 144, 110);
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(128, 40); g.quadraticCurveTo(138, 40, 146, 50); g.lineTo(218, 118); g.quadraticCurveTo(206, 138, 188, 122); g.quadraticCurveTo(170, 142, 150, 122); g.quadraticCurveTo(128, 142, 106, 122); g.quadraticCurveTo(86, 142, 68, 122); g.quadraticCurveTo(50, 138, 38, 118); g.lineTo(110, 50); g.quadraticCurveTo(118, 40, 128, 40); g.fill();
  box(74, 146, 44, 50, [22, 22, 5, 5], "#ffe08a"); box(138, 146, 44, 50, [22, 22, 5, 5], "#ffe08a");
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, 214); g.quadraticCurveTo(70, 196, 130, 212); g.quadraticCurveTo(200, 226, 256, 206); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
  return c.toDataURL("image/png");
}
(async () => {
  try {
    const d = await claude.use("desktop"); if (!d) return;
    if (d.notification) { desk = d; d.app.dock.setIcon(appIcon(256)).catch(() => {}); return; }
    const b = $("#inst"), show = async st => {
      const s = st || await d.install.state(), op = s === "installed" && d.install.open;
      if (s === "cancelled" || s === "opened") return;
      b.hidden = !(op || s === "available"); b.textContent = op ? "Open app" : "Install as app";
      b.onclick = () => d.install[op ? "open" : "request"]().then(show).catch(() => toast("Couldn’t install right now. Try again in a moment"));
    };
    await show();
  } catch (e) {}
})();
// Ask for permission once, on the first Start
function askDesk() { if (!desk || asked) return; asked = true; desk.permissions.request(["notifications", "menu-bar"]).then(() => { trayKey = ""; }).catch(() => {}); }
async function tell(body) { try { if (desk && await desk.permissions.state("notifications") === "granted") await desk.notification.show({ body }); } catch (e) {} }
async function deskTick(G, T, sp) {
  if (!desk) return;
  const brk = G && G.s === 3, u = day(T).brk, lf = G && G.free ? null : brk ? u ? (u - Date.now()) / 1000 : null : G && G.on ? (+G.t.m || 30) * 60 - sp : null, id = G ? (brk ? "b" : "") + G.t.id : "";
  if (lf !== null && prev && prev.id === id && prev.lf > 0 && lf <= 0) tell(brk ? "Break’s over. Ready for the next task?" : `${G.t.t}: planned time is up.`);
  prev = lf === null ? null : { id, lf };
  const title = G && G.free ? Math.floor(G.free / 60) + "m" : !G ? "" : lf === null ? "" : lf > 0 ? Math.ceil(lf / 60) + "m" : "+" + Math.floor(-lf / 60) + "m", name = G ? brk ? "Break" : G.t.t : "All done today", key = title + name + (G ? G.on : "");
  if (key === trayKey) return;
  const was = trayKey; trayKey = key;
  try {
    if (await desk.permissions.state("menu-bar") !== "granted") { trayKey = was; return; }
    await desk.tray.set({ icon: appIcon(64, true), title, toolTip: name.slice(0, 100), menu: [{ label: name, enabled: false }, ...(G ? [{ label: brk ? "Next task" : G.on ? "Pause" : "Start", click: () => $("#bb").click() }] : []), { type: "separator" }, { label: "Open planner", click: () => desk.window.show() }] });
  } catch (e) {}
}


// ---------- Dates ----------
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const now = () => new Date();
const dateOf = i => new Date(2026, 0, 1 + i); // day 0 is January 1, 2026
const idx = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - dateOf(0)) / 864e5);
const keyOf = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const iOf = k => { const [y, m, d] = k.split("-").map(Number); return idx(new Date(y, m - 1, d)); };
const todayI = () => idx(now());
const did = i => "d-" + keyOf(dateOf(i));
const day = i => S[did(i)] || {};
const lab = i => { const d = dateOf(i); return WD[d.getDay()] + ", " + MO[d.getMonth()].slice(0, 3) + " " + d.getDate() + (d.getFullYear() === now().getFullYear() ? "" : ", " + d.getFullYear()); };
const lastYear = () => now().getFullYear() + (now().getMonth() === 11 ? 1 : 0); // in December, plan through next December
const horizon = () => lastYear() + "-12-31";
const used = () => once("used", () => Object.keys(S).filter(k => /^d-\d/.test(k)).map(k => iOf(k.slice(2))).sort((a, b) => a - b));
const hhmm = ms => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
const at12 = s => { const [h, m] = s.split(":").map(Number); return (h % 12 || 12) + (m ? ":" + pad(m) : "") + (h < 12 ? "am" : "pm"); };
function edit(id, fn, ms) { const o = clone(S[id]) || {}; if (id === "settings" && !o.areas?.length) o.areas = clone(AREA0); fn(o); S[id] = o; save(id, ms); }
function nid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

// ---------- Areas and goals ----------
const KIND = { learn: "Learning", do: "Doing", move: "Exercise" };
const PRE = [["Study", "learn"], ["Work", "do"], ["Exercise", "move"], ["Language", "learn"], ["Reading", "learn"], ["Job search", "do"], ["Project", "do"], ["Home", "do"]];
const AREA0 = [{ id: "study", n: "Study", k: 0, kind: "learn" }, { id: "work", n: "Work", k: 2, kind: "do" }, { id: "exercise", n: "Exercise", k: 3, kind: "move" }];
const areas = () => S.settings?.areas?.length ? S.settings.areas : AREA0;
const NONE = { id: "", n: "Other", k: 7, kind: "do" };
const area = id => areas().find(a => a.id === id) || NONE;
const ac = id => "c-" + area(id).k;
const cc = t => ac(t.c);
const goals = () => once("goals", () => Object.keys(S).filter(k => k.startsWith("g-")).map(k => ({ id: k, ...S[k] })).sort((a, b) => (a.made || 0) - (b.made || 0)));
const TYPE = { none: "Just a routine", number: "A number", hours: "Hours", days: "Days done", steps: "Steps to finish" };
const prog = g => once("p" + g.id, () => {
  if (g.type === "steps") return (g.steps || []).filter(x => x.ok).length;
  return used().reduce((n, i) => { const D = day(i); return n + (g.type === "number" ? +((D.cnt || {})[g.id] || 0) : g.type === "hours" ? (i >= iOf(g.from) && i <= iOf(g.due) ? (secs(i)[g.c] || 0) / 3600 : 0) : (D.done || {})[g.id] ? 1 : 0); }, 0);
});
const goalT = g => g.type === "steps" ? (g.steps || []).length : +g.target || 0;
const unitOf = g => g.type === "hours" ? "hours" : g.type === "days" ? "days" : g.type === "steps" ? "steps" : g.unit || "";
const reached = g => g.type !== "none" && goalT(g) > 0 && prog(g) >= goalT(g);
const falls = (g, i) => { const k = keyOf(dateOf(i)); return (!g.from || k >= g.from) && (!g.due || k <= g.due) && (g.days || []).includes(dateOf(i).getDay()); };
const count = (g, a, b) => { let n = 0; for (let i = a; i <= b; i++) if (falls(g, i)) n++; return n; };
const num = n => Math.round(n * 10) / 10;
// what today needs so the target still fits before the end date
const quota = (g, i) => once("q" + g.id + i, () => { const c = +((day(i).cnt || {})[g.id] || 0), rest = goalT(g) - prog(g) + c; return Math.max(1, Math.ceil(rest / Math.max(1, count(g, i, iOf(g.due))))); });
function pace(g) {
  const T = todayI(), a = iOf(g.from), b = iOf(g.due), t = goalT(g), p = prog(g), dl = b - T;
  if (reached(g)) return ["Reached", 1];
  if (dl < 0) return ["Ended", 0];
  const tail = dl === 0 ? "last day" : dl + " days left";
  if (T < a) return ["Starts " + lab(a), 1];
  if (g.type === "none" || !t || !(g.days || []).length) return [tail, 1];
  const e = t * count(g, a, T - 1) / Math.max(1, count(g, a, b));
  return p + .001 >= Math.floor(e) ? ["On pace, " + tail, 1] : [num(Math.floor(e) - p) + " " + (unitOf(g) || "") + " behind, " + tail, 0];
}

// ---------- Tasks of a day ----------
function tasks(i) {
  const D = day(i), del = D.del || {}, ed = D.ed || {}, done = D.done || {}, seen = new Set(), T = todayI();
  let a = goals().filter(g => falls(g, i) && g.t && (done[g.id] || i < T || !reached(g))).map(g => ({ id: g.id, gid: g.id, g, c: g.c, t: g.t, d: "", m: +g.m || 30, at: g.at || "", go: g.go, min: g.min, minm: +g.minm || 10 }));
  a.forEach(t => seen.add(t.id));
  for (const id in D.snap || {}) if (!seen.has(id) && !String(id).startsWith("u") && (done[id] || (D.spent || {})[id])) a.push({ id, ...D.snap[id], gid: id });
  a = a.filter(t => !del[t.id]).map(t => D.mini && D.mini[t.id] && t.min ? { ...t, m: t.minm, d: "Minimum: " + t.min, mini: 1 } : t);
  a = a.concat((D.add || []).map(t => ({ ...t, own: 1 })));
  a = a.map(t => ({ ...t, ...ed[t.id], ok: !!done[t.id] }));
  const at = t => { const n = (D.ord || []).indexOf(t.id); return n < 0 ? 999 : n; };
  return a.map((t, n) => [t, n]).sort(([x, p], [y, q]) => at(x) - at(y) || ((x.at || "99") < (y.at || "99") ? -1 : (x.at || "99") > (y.at || "99") ? 1 : p - q)).map(x => x[0]);
}
const real = tasks;
const pct = i => { const a = real(i); return a.length ? a.filter(t => t.ok).length / a.length : 0; };

// ---------- One at a time ----------
const subs = (i, t) => t.g && t.g.type === "steps" ? t.g.steps || [] : (day(i).subs || {})[t.id] || [];
function setSubs(i, t, L) { if (t.g && t.g.type === "steps") edit(t.gid, o => { o.steps = L; }); else edit(did(i), o => { o.subs = { ...o.subs, [t.id]: L }; }); }
const CAP = 10800; // a forgotten timer logs at most 3 hours
const spent = (i, id) => { const D = day(i), r = D.run; return ((D.spent || {})[id] || 0) + (r && r.id === id ? Math.min(CAP, Math.max(0, (Date.now() - r.at) / 1000)) : 0); };
const snap = (o, t) => { if (t) o.snap = { ...o.snap, [t.id]: { c: t.c, t: t.t, m: t.m } }; };
const begin = (o, i, t) => { o.run = { id: t.id, at: Date.now() }; snap(o, t); };
const stop = (o, i) => {
  if (!o.run) return; const { id, at } = o.run, b = Math.min(Date.now(), at + CAP * 1000), t = (o.snap || {})[id];
  o.spent = { ...o.spent, [id]: Math.round(spent(i, id)) };
  if (b - at >= 10000) o.log = [...(o.log || []), { id: nid("s"), k: id, c: isFree(id) ? id.slice(5) : t ? t.c : "", t: t ? t.t : "", a: at, b }];
  o.run = null;
};
const queue = i => real(i).filter(t => !t.ok);
// Save the order with k before target (after it if after is set); last if there is no target
function reorder(i, k, target, after) {
  const id = did(i), L = real(i).map(t => t.id).filter(x => x !== k), n = target ? L.indexOf(target) + (after ? 1 : 0) : L.length;
  L.splice(n, 0, k); offer("Order changed", [id]);
  edit(id, o => { o.ord = L; if (!o.run && !(o.stage && o.stage.s === 3)) { const f = L.find(x => !(o.done || {})[x] && !spent(i, x)); o.pick = f === k ? k : null; o.stage = null; } });
}
function current(i) { const D = day(i), q = queue(i); return q.find(t => D.run && t.id === D.run.id) || q.find(t => t.id === D.pick) || q[0]; }
const dur = m => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60); return (h ? h + "h" : "") + (h && m % 60 ? " " : "") + (m % 60 || !h ? m % 60 + "m" : ""); };
const clock = s => { s = Math.floor(s); const h = Math.floor(s / 3600); return (h ? h + ":" : "") + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60); };
const left = i => queue(i).reduce((n, t) => n + Math.max(0, (+t.m || 30) - spent(i, t.id) / 60), 0);
const subList = (i, t) => { const L = subs(i, t), f = L.findIndex(x => !x.ok); return L.length ? `<ul class="sb bigs">${L.map((x, n) => `<li class="${x.ok ? "ok" : n === f ? "nx" : ""}"><button class="sc" role="checkbox" aria-checked="${!!x.ok}" aria-label="${esc(x.t)}" data-a="sub" data-k="${esc(t.id)}" data-n2="${n}"></button><span>${esc(x.t)}</span><button class="mo" data-a="subdel" data-k="${esc(t.id)}" data-n2="${n}" aria-label="Delete ${esc(x.t)}">×</button></li>`).join("")}</ul>` : ""; };

// ---------- Time ----------
const isFree = id => String(id).startsWith("free-");
const freeT = c => area(c).n + " timer";
const secs = i => { // seconds by area
  const D = day(i), out = {}, ids = new Set([...Object.keys(D.spent || {}), ...(D.run ? [D.run.id] : [])]);
  for (const id of ids) { const c = isFree(id) ? id.slice(5) : ((D.snap || {})[id] || { c: "" }).c; out[c] = (out[c] || 0) + spent(i, id); }
  return out;
};
const study = i => { const x = secs(i); let n = 0; for (const c in x) if (area(c).kind !== "move") n += x[c]; return n; };
const goalM = () => +(S.settings && S.settings.goal) || 120;
const streak = T => { let n = 0; for (let i = study(T) >= 600 ? T : T - 1; study(i) >= 600; i--) n++; return n; };
const grass = i => { const m = study(i) / 60, g = goalM(); return m < 1 ? 0 : m < g * .25 ? 1 : m < g * .6 ? 2 : m < g ? 3 : 4; };
const mdText = i => { // daily log for GitHub (notes are left out)
  const x = secs(i), done = real(i).filter(t => t.ok), L = stars(i);
  return `# ${keyOf(dateOf(i))} log\n\n- Focus time: ${dur(study(i) / 60)}\n${Object.keys(x).filter(c => x[c] >= 60).map(c => `- ${area(c).n}: ${dur(x[c] / 60)}\n`).join("")}${done.length ? `\n## Done\n\n${done.map(t => `- [x] ${t.t}`).join("\n")}\n` : ""}${L.length ? `\n## Situation → Action → Result\n\n${starText(i).split("\n").map(s => "- " + s).join("\n")}\n` : ""}`;
};

// ---------- Today: status board and four stages ----------
const STEP = ["Cue", "Focus", "Recall", "Break"];
const WHYLINE = ["People who decide exactly when to start reach their goals more often.", "One thing at a time. Choosing your own breaks was less tiring than fixed ones.", "Recalling without looking lasts longer than rereading.", "Short breaks of up to 10 minutes reduced fatigue."];
const CONF = ["Barely recalled", "Recalled about half", "Recalled well"];
function units(i, t) {
  if (t.g && t.g.type === "number" && goalT(t.g)) { const q = quota(t.g, i), c = +((day(i).cnt || {})[t.id] || 0); return [Math.min(c, q), q]; }
  if (t.g && t.g.type === "steps") return [t.ok ? 1 : 0, 1];
  const L = subs(i, t); return L.length ? [t.ok ? L.length : L.filter(x => x.ok).length, L.length] : [t.ok ? 1 : 0, 1];
}
const part = (i, t) => { if (t.ok) return 1; const u = units(i, t), a = u[0] / u[1]; return Math.min(.95, a || Math.min(.9, spent(i, t.id) / 60 / (+t.m || 30))); };
const ring = (p, inner, sz) => `<svg viewBox="0 0 120 120" class="rg ${sz || ""}" aria-hidden="true"><circle cx="60" cy="60" r="51" fill="none" stroke="var(--t)" stroke-width="15"/><circle class="arc" cx="60" cy="60" r="51" fill="none" stroke="var(--c)" stroke-width="15" stroke-linecap="${p > .01 ? "round" : "butt"}" pathLength="100" stroke-dasharray="${Math.min(100, p * 100)} 200" transform="rotate(-90 60 60)"/></svg>${inner}`;
function stageOf(i) {
  const D = day(i), R = real(i), s = D.stage || {}, fin = s.s === 3 && R.find(t => t.id === s.id && t.ok);
  if (fin && queue(i).length) return { t: fin, s: 3 };
  const t = current(i); if (!t) return null;
  const on = D.run && D.run.id === t.id;
  return { t, on, s: on ? 1 : s.id === t.id ? s.s : 0 };
}
const lastRec = (i, id) => { const x = [...used()].reverse().find(j => j < i && ((day(j).rec || {})[id] || "").trim()); return x === undefined ? "" : day(x).rec[id]; };
const state = (i, t) => t.ok ? "Done" : day(i).run && day(i).run.id === t.id ? "Doing" : spent(i, t.id) || units(i, t)[0] ? "Paused" : "Not started";
const meta = t => (t.at ? at12(t.at) + " · " : "") + dur(+t.m || 30);
function stageCard(i, G) {
  const D = day(i), { t, s, on } = G, sp = spent(i, t.id), res = (D.res || {})[t.id] || "", k = esc(t.id), L = subs(i, t), f = L.findIndex(x => !x.ok), nx = queue(i)[0], rec = (D.rec || {})[t.id] || "", A = area(t.c), N = t.g && t.g.type === "number" && goalT(t.g);
  const steps = `<ol class="stp" style="grid-template-columns:repeat(${A.kind === "learn" ? 4 : 3},minmax(0,1fr))">${STEP.map((x, n) => n === 2 && A.kind !== "learn" ? "" : `<li class="${n < s ? "pa" : n === s ? "cu" : ""}" ${n === s ? 'aria-current="step"' : ""}><i>${n < s ? "✓" : n === 3 && A.kind !== "learn" ? 3 : n + 1}</i><span>${x}</span></li>`).join("")}</ol>`;
  const head = `<p class="tag">${esc(A.n)} · ${meta(t)}${t.mini ? " · minimum" : ""}</p><h2>${esc(t.t || "New task")}</h2>`;
  let b = "";
  if (s === 0) b = `${head}${t.d ? `<p>${esc(t.d)}</p>` : ""}<div class="cue">${res ? `<span>Where you stopped</span><b>${esc(res)}</b>` : `<span>Start like this</span><b>${esc(t.go || "Once only what I need is open and my phone is out of reach, I start")}</b>`}</div>${A.kind === "learn" && t.gid && lastRec(i, t.id) ? `<details><summary>First say what you remember from last time, then check</summary><p style="white-space:pre-wrap">${esc(lastRec(i, t.id))}</p></details>` : ""}${f >= 0 ? `<p>Next step: <b>${esc(L[f].t)}</b></p>` : N ? `<p>Today’s share: <b>${quota(t.g, i)} ${esc(t.g.unit)}</b></p>` : ""}
<button class="b xl" data-a="go" data-k="${k}">${sp ? "Resume" : "Start"}</button><div class="row fb">${t.min ? `<button class="b q2" data-a="mini" data-k="${k}">${t.mini ? "Back to full version" : `Do the minimum (${t.minm}m)`}</button>` : ""}<button class="b q2" data-a="skip" data-k="${k}">Do later</button></div>`;
  if (s === 1) b = `${head}<div class="foc"><div class="big-r">${ring(sp / 60 / (+t.m || 30), `<div><b id="clk">${remain(t, sp)}</b><span id="ov">${remLab(t, sp)} · ${clock(sp)} so far</span></div>`, "lg")}</div><div class="do">
${N ? `<div class="cnt"><b>${+((D.cnt || {})[t.id] || 0)}<small> / ${quota(t.g, i)} ${esc(t.g.unit)} today</small></b><div class="row"><button class="b" data-a="cnt" data-k="${k}" data-n2="1">+1</button><button class="b q2" data-a="cnt" data-k="${k}" data-n2="5">+5</button><button class="b q2" data-a="cnt" data-k="${k}" data-n2="-1" aria-label="Take one off">−1</button></div></div>` : ""}
${f >= 0 ? `<div class="cue"><span>Step ${f + 1} of ${L.length}</span><b>${esc(L[f].t)}</b><button class="b" data-a="sub" data-k="${k}" data-n2="${f}">Step done</button></div>` : N ? "" : `<div class="cue"><span>${L.length ? "All steps done" : "Now"}</span><b>${esc(L.length ? "Finish up below" : t.d || t.t)}</b></div>`}</div></div>
<button class="b xl" data-a="toend" data-k="${k}">${A.kind === "learn" ? "Done, go to recall" : "Done"}</button><div class="row fb"><button class="b q2" data-a="run" data-k="${k}">${on ? "Pause" : "Resume"}</button><button class="b q2" data-a="skip" data-k="${k}">Do later</button></div>
<details ${exp.has("d") ? "open" : ""}><summary data-a="det">All steps and notes</summary>${subList(i, t)}<label class="sr">Add a small step<input id="qs" data-k="${k}" placeholder="Type and press Enter" enterkeyhint="done"></label><label class="sr">One line before you stop<textarea id="res" data-r="${k}" placeholder="Where you got to, and what to do first next time">${esc(res)}</textarea></label></details>}`;
  if (s === 2) b = `${head}<p>Look away and say the main points out loud. How much came back?</p><div class="cf">${CONF.map((x, n) => `<button class="b" data-a="fin" data-k="${k}" data-n2="${n}">${x}</button>`).join("")}</div><p class="soft">This sets your next review.</p><details ${rec ? "open" : ""}><summary>Write it down (optional)</summary><textarea id="rec" aria-label="What you remember" data-c2="${k}">${esc(rec)}</textarea></details><div class="row fb"><button class="b q2" data-a="go" data-k="${k}">Not finished, back to focus</button></div>`;
  if (s === 3) { const lf = D.brk ? Math.max(0, (D.brk - Date.now()) / 1000) : null;
    b = `<p class="tag">Finished</p><h2>${esc(t.t)}</h2><p>Planned ${dur(+t.m || 30)}${sp >= 60 ? `, actual ${dur(sp / 60)}` : ""}</p>${lf !== null ? `<div class="brk"><b id="bk">${lf ? clock(lf) : "Break’s over"}</b></div>` : `<div class="cf"><button class="b q2" data-a="brk" data-n2="5">5-minute break</button><button class="b q2" data-a="brk" data-n2="10">10-minute break</button></div>`}<p>Look at the meadow behind this card for 40 seconds before you do anything else.</p><div class="cue"><span>Next · ${meta(nx)}</span><b>${esc(nx.t)}</b></div><button class="b xl" data-a="next">Next task</button>`; }
  return `<div class="card2 ${cc(t)}">${steps}<div class="cb">${b}<p class="wy">${WHYLINE[s]}</p></div></div>`;
}
// Day wrap-up: situation → action → result. D.star = [{id, a, b, c}]
const SF = [["a", "Situation", "What was the problem or task?"], ["b", "Action", "What did you do?"], ["c", "Result", "What changed because of it?"]];
const filled = x => ["a", "b", "c"].some(f => (x[f] || "").trim());
const stars = i => (day(i).star || []).filter(filled);
const starId = i => "r" + ((day(i).star || []).reduce((m, x) => Math.max(m, +x.id.slice(1) || 0), 0) + 1);
const starText = i => stars(i).map(x => SF.map(f => (x[f[0]] || "").trim() || "(blank)").join(" → ")).join("\n");
function wrap(i) {
  const D = day(i), L = stars(i), rows = [...L, { id: starId(i), blank: 1 }], used = L.map(x => x.a || "").join("\n");
  const chips = real(i).filter(t => (t.ok || spent(i, t.id) > 60) && !used.includes(t.t));
  return `<section class="band" id="wrap-up"><div class="w"><details ${exp.has("s") || i < todayI() || L.length ? "open" : ""}><summary data-a="wrapd">Wrap up the day (optional)</summary>${D.end ? `<p>Day wrapped up. Lines saved: ${L.length}.</p>` : `<p>Write what happened today as situation → action → result, one line each. One line is enough.</p>${chips.length ? `<p class="soft">Tap something you worked on to fill in the situation.</p><div class="row">${chips.map(t => `<button class="b q2" data-a="star" data-k="${esc(t.id)}">${esc(t.t)}</button>`).join("")}</div>` : ""}`}
<div class="sth" aria-hidden="true">${SF.map(f => `<b>${f[1]}</b>`).join("")}</div>${(D.end ? L : rows).map(x => `<div class="str ${x.blank ? "bl" : ""}">${SF.map(f => `<label><span>${f[1]}</span><textarea rows="2" id="st-${x.id}-${f[0]}" data-s="${f[0]}" data-k="${esc(x.id)}" placeholder="${f[2]}" enterkeyhint="${f[0] === "c" ? "done" : "next"}">${esc(x[f[0]])}</textarea></label>`).join("")}${x.blank ? "<i></i>" : `<button class="mo" data-a="stardel" data-k="${esc(x.id)}" aria-label="Delete this line">×</button>`}</div>`).join("")}
<div class="row fb">${D.end ? `<button class="b q2" data-a="end">Reopen</button>` : `<button class="b" data-a="end">Wrap up today</button>`}${L.length ? `<button class="b q2" data-a="copy" data-k="${i}">Copy today’s lines</button>` : ""}</div>${i === todayI() ? `<label class="sr">Notes<textarea id="note" data-n="note">${esc(D.note)}</textarea></label>` : ""}</details></div></section>`;
}

const qadd = `<label class="sr">Add a task<input id="qa" placeholder="Type a task and press Enter" enterkeyhint="done"></label>`;
function vNow() {
  const i = todayI(), D = day(i), R = real(i), G = stageOf(i), n = R.filter(t => t.ok).length, minis = queue(i).filter(x => x.min && !x.mini);
  const cats = [...new Set(R.map(t => area(t.c).id))].map(c => { const T = R.filter(t => area(t.c).id === c), u = T.map(t => units(i, t)), one = T.length === 1 && T[0].g && T[0].g.type === "number" ? " " + (T[0].g.unit || "") : u.some(x => x[1] > 1) ? "" : T.length === 1 ? " task" : " tasks"; return { c, a: u.reduce((x, y) => x + y[0], 0), b: u.reduce((x, y) => x + y[1], 0), u: one }; });
  const say = !R.length ? "What’s first today?" : !G ? "Everything’s done today" : G.s === 3 ? "On a break" : G.on ? "Focusing" : G.s === 2 ? "Wrapping up a task" : spent(i, G.t.id) ? "Paused" : n ? "Ready for the next task" : "Ready to start";
  const seg = R.map(t => { const c = G && G.s !== 3 && G.t.id === t.id; return `<button class="sg ${cc(t)} ${t.ok ? "ok" : ""} ${c ? "cu" : ""}" style="flex:${+t.m || 30} 1 0" data-a="pick" data-k="${esc(t.id)}" ${t.ok ? "disabled" : ""} aria-label="${esc(t.t)}, ${state(i, t)}" title="${esc(t.t)}"><i style="width:${part(i, t) * 100}%"></i></button>`; }).join("");
  const col = (name, L, extra = "") => `<div class="col"><h3>${name} <span>${L.length}</span></h3>${L.map(t => { const o = open === t.id, u = units(i, t), cf = (D.conf || {})[t.id]; return `<div class="kc ${cc(t)} ${t.ok ? "ok" : ""}" data-id="${esc(t.id)}"><button class="ck" role="checkbox" aria-checked="${t.ok}" aria-label="${esc(t.t || "Task")}: mark as done" data-a="tick" data-k="${esc(t.id)}"></button><button class="kt" data-a="${t.ok ? "open" : "pick"}" data-k="${esc(t.id)}"><b>${t.ok || name !== "To do" ? "" : `<em>${L.indexOf(t) + 1}</em>`}${esc(t.t || "New task")}</b><span>${t.ok ? (spent(i, t.id) >= 60 ? `Planned ${dur(+t.m)}, actual ${dur(spent(i, t.id) / 60)}` : meta(t)) + (cf != null ? ` · ${CONF[cf]}` : "") : meta(t) + (u[1] > 1 ? ` · ${u[0]} / ${u[1]}` : "")}</span></button><button class="mo" data-a="open" data-k="${esc(t.id)}" aria-expanded="${o}" aria-label="${esc(t.t || "Task")}: edit">${o ? "Close" : "⋯"}</button>${HD(t)}${t.ok ? "" : `<div class="mb"><i style="width:${part(i, t) * 100}%"></i></div>`}${o ? editor(i, t) : ""}</div>`; }).join("") || `<p class="soft">${name === "Done" ? "Finished tasks land here." : name === "Doing" ? "Press Start and it moves here." : "Nothing left."}</p>`}${extra}</div>`;
  const act = R.filter(t => !t.ok && state(i, t) !== "Not started"), todo = R.filter(t => !t.ok && !act.includes(t));
  return `<section class="hero s now"><div class="w"><p class="big">${lab(i)}</p><h1>${say}</h1><p class="big"><a href="#time" class="hl">Focused today <b id="hs">${dur(study(i) / 60)}</b></a>${streak(i) ? ` · ${streak(i)}-day streak` : ""}</p>${R.length ? `<p class="big">${n} of ${R.length} done${n < R.length ? ` · time left <b id="lf">${dur(left(i))}</b>` : ""}</p>` : ""}
${R.length ? `<div class="trk" role="group" aria-label="Today’s progress">${seg}</div><div class="gs">${cats.map(x => `<div class="${ac(x.c)}"><div class="gr">${ring(x.b ? x.a / x.b : 0, `<b>${x.a}</b>`)}</div><strong>${esc(area(x.c).n)}</strong><span>${x.a} / ${x.b}${esc(x.u)}</span></div>`).join("")}</div>` : ""}
${G ? stageCard(i, G) : R.length ? `<div class="card2 c-7"><div class="cb"><h2>Nice work. That’s everything for today.</h2></div></div>` : `<div class="card2 c-7"><div class="cb">${qadd}<p style="margin-top:18px"><button class="b q2" data-a="newgoal">Repeat it on set days instead</button></p></div></div>`}</div></section>
${R.length ? `<section class="band"><div class="w"><h2>My status</h2><p>Tap a card to switch to it. Drag the dots to reorder.</p><div class="kb">${col("To do", todo, qadd)}${col("Doing", act)}${col("Done", R.filter(t => t.ok))}</div>${minis.length ? `<p style="margin-top:20px"><button class="b" data-a="minall">Short on time? Cut everything left to the minimum</button></p>` : ""}</div></section>${wrap(i)}` : ""}
<section class="band"><div class="w"><details ${exp.has("w") ? "open" : ""}><summary data-a="why">The research behind these steps</summary><p>Each step turns a published finding into something the screen does. No single study tested all four steps together.</p><div class="why">${WHY.map(w => `<div><h3>${w[0]}</h3><p>${w[2]}</p><p class="soft small">Limits: ${w[3]} <a href="${w[5]}">${w[4]}</a></p></div>`).join("")}</div></details></div></section>`;
}
const remain = (t, s) => { const d = (+t.m || 30) * 60 - s; return d >= 0 ? clock(Math.ceil(d)) : "+" + clock(-d); };
const remLab = (t, s) => (+t.m || 30) * 60 - s >= 0 ? "left" : "over";
// Time bar shown on every tab and stage
function bar() {
  const T = todayI(), el = $("#bar"), G = stageOf(T);
  if (ready) for (const x of used()) if (x < T && day(x).run) edit(did(x), o => stop(o, x));
  const F = day(T).run && isFree(day(T).run.id) ? day(T).run : null, ts = $("#ts"), hs = $("#hs"); if (ts) ts.textContent = dur(study(T) / 60); if (hs) hs.textContent = dur(study(T) / 60);
  if (F) {
    const c = F.id.slice(5), s = Math.min(CAP, (Date.now() - F.at) / 1000);
    el.hidden = false; el.className = "on " + ac(c); $("#bt").textContent = freeT(c); $("#br").textContent = clock(s); $("#bl").textContent = "timing"; $("#bb").textContent = "Pause"; $("#bp").style.width = "0"; $("#bn").textContent = "Now " + hhmm(Date.now());
    document.title = clock(s) + " " + freeT(c); deskTick({ t: { id: F.id, t: freeT(c), m: 0 }, s: 1, on: true, free: s }, T, 0); return;
  }
  deskTick(G, T, G ? spent(T, G.t.id) : 0);
  el.hidden = !G; if (!G) { document.title = TITLE; return; }
  const { t, s, on } = G, D = day(T), sp = spent(T, t.id), brk = s === 3, lf = brk && D.brk ? Math.max(0, (D.brk - Date.now()) / 1000) : 0;
  el.className = cc(t) + (on ? " on" : "") + (!brk && sp > t.m * 60 ? " ov" : "");
  $("#bt").textContent = brk ? lf ? "Break" : "Next: " + (queue(T)[0]?.t || "") : t.t;
  $("#br").textContent = brk ? lf ? clock(lf) : "" : remain(t, sp);
  $("#bl").textContent = brk ? lf ? "left" : "" : remLab(t, sp) + (on ? "" : sp ? " · paused" : " · not started");
  $("#bn").textContent = "Now " + pad(now().getHours()) + ":" + pad(now().getMinutes());
  $("#bb").textContent = brk ? "Next" : on ? "Pause" : sp ? "Resume" : "Start";
  $("#bp").style.width = (brk ? 0 : Math.min(100, sp / .6 / (+t.m || 30))) + "%";
  document.title = on ? remain(t, sp) + " " + t.t : TITLE;
}
$("#bb").onclick = () => {
  askDesk();
  if (!can()) return; const T = todayI(); if (day(T).run && isFree(day(T).run.id)) { edit(did(T), o => stop(o, T)); return render(); } const G = stageOf(T); if (!G) return;
  edit(did(T), o => {
    if (G.s === 3) { o.stage = null; o.brk = null; }
    else if (G.on) stop(o, T);
    else { stop(o, T); begin(o, T, G.t); o.pick = G.t.id; o.stage = { id: G.t.id, s: 1 }; o.brk = null; }
  });
  render();
};
$("#bg").onclick = () => { sel = null; if (view() !== "today") location.hash = "today"; else render(); setTimeout(() => $(".card2")?.scrollIntoView({ block: "center" }), 50); };
setInterval(() => {
  bar(); const c = $("#clk"); if (!c) return; const i = todayI(), t = current(i); if (!t) return; const s = spent(i, t.id);
  c.textContent = remain(t, s); $("#ov").textContent = `${remLab(t, s)} · ${clock(s)} so far`;
  c.closest(".big-r")?.querySelector(".arc")?.setAttribute("stroke-dasharray", Math.min(100, s / .6 / (+t.m || 30)) + " 200"); if ($("#lf")) $("#lf").textContent = dur(left(i));
}, 1000);

setInterval(() => { const c = $("#bk"), u = day(todayI()).brk; if (c && u) c.textContent = u > Date.now() ? clock((u - Date.now()) / 1000) : "Break’s over"; }, 1000);

// ---------- Views ----------
const mon = () => month || { y: now().getFullYear(), m: now().getMonth() };
const house = (i, T) => { // one window per day of the month
  const { y, m } = mon(), a = idx(new Date(y, m, 1)), n = new Date(y, m + 1, 0).getDate(), skip = dateOf(a).getDay();
  return `<div class="house"><div class="mn"><button class="b q" data-a="mon" data-n2="-1" aria-label="Previous month">‹</button><strong>${MO[m]} ${y}</strong><button class="b q" data-a="mon" data-n2="1" aria-label="Next month">›</button></div><div class="ring" role="group" aria-label="${MO[m]}; days fill in as you finish tasks">${WD.map(d => `<span>${d}</span>`).join("")}${[...Array(skip)].map(() => "<u></u>").join("")}${[...Array(n).keys()].map(d => { const x = a + d, q = pct(x), c = real(x).length; return `<button data-a="day" data-k="${x}" class="${x === i ? "on" : ""} ${q ? "li" : ""} ${q === 1 ? "full" : ""}" style="--p:${q * 100}%" aria-label="${lab(x)}, ${c} tasks, ${Math.round(q * 100)}% done" ${x === i ? 'aria-current="date"' : ""}>${d + 1}<small>${x === T ? "Today" : c ? "•".repeat(Math.min(4, c)) : ""}</small></button>`; }).join("")}</div></div>`;
};
const HD = t => t.ok ? "" : `<button class="hd" data-h="${esc(t.id)}" aria-label="${esc(t.t || "Task")}: reorder. The up and down arrow keys work too"><svg viewBox="0 0 20 20" aria-hidden="true">${[4, 10, 16].map(y => `<circle cx="7" cy="${y}" r="1.8"/><circle cx="13" cy="${y}" r="1.8"/>`).join("")}</svg></button>`;
const aOpts = c => [...areas(), NONE].map(a => `<option value="${esc(a.id)}" ${a.id === area(c).id ? "selected" : ""}>${esc(a.n)}</option>`).join("");
const editor = (i, t) => { const k = esc(t.id); return `<div class="ed"><label class="f">Task<input id="et" data-e="t" data-k="${k}" value="${esc(t.t)}"></label><label class="f">Details<input id="ed" data-e="d" data-k="${k}" value="${esc(t.d)}"></label><label>Time needed (minutes)<input id="em" type="number" min="5" step="5" data-e="m" data-k="${k}" value="${esc(t.m)}"></label><label>Clock time (optional)<input id="ea" type="time" data-e="at" data-k="${k}" value="${esc(t.at)}"></label>${t.own ? `<label>Area<select id="ec" data-e="c" data-k="${k}">${aOpts(t.c)}</select></label>` : ""}<div class="row f"><button class="b q" data-a="up" data-k="${k}">Move up</button><button class="b q" data-a="down" data-k="${k}">Move down</button><button class="b q" data-a="move" data-k="${k}">Move to next day</button>${t.g ? `<button class="b q" data-a="editgoal" data-k="${k}">Edit goal</button>` : ""}<button class="b q" data-a="del" data-k="${k}">${t.g ? "Skip this day" : "Delete"}</button></div></div>`; };
const dayRow = (i, t) => { const o = open === t.id; return `<div data-id="${esc(t.id)}" class="t ${cc(t)} ${t.ok ? "ok" : ""}"><button class="ck" role="checkbox" aria-checked="${t.ok}" aria-label="${esc(t.t || "Task")}: mark as done" data-a="tick" data-k="${esc(t.id)}"></button><div class="bd"><time>${meta(t)}</time> <span class="tag">${esc(area(t.c).n)}</span><p><b>${esc(t.t || "New task")}</b></p>${t.d ? `<p>${esc(t.d)}</p>` : ""}</div><button class="mo" data-a="open" data-k="${esc(t.id)}" aria-expanded="${o}" aria-label="${esc(t.t || "Task")}: edit">${o ? "Close" : "⋯"}</button>${HD(t)}${o ? editor(i, t) : ""}</div>`; };
function vDay() {
  const T = todayI(), i = sel, R = real(i), n = R.filter(t => t.ok).length;
  return `<section class="hero"><div class="w"><div class="tx"><h1>${lab(i)}</h1><p class="big">${R.length ? `${n} of ${R.length} done · ${dur(R.reduce((s, t) => s + (+t.m || 30), 0))} planned` : "Nothing planned yet"}</p><p><button class="b" data-a="now">Go to today</button></p></div>${house(i, T)}</div></section>
<section class="band"><div class="w"><h2>${i < T ? "What you did" : "Plan this day"}</h2><div style="margin-top:14px">${R.map(t => dayRow(i, t)).join("")}</div>${qadd}<label class="sr">Notes<textarea id="note" data-n="note">${esc(day(i).note)}</textarea></label></div></section>${i < T ? wrap(i) : ""}`;
}
function vCal() {
  const T = todayI(), { y, m } = mon(), a = idx(new Date(y, m, 1)), n = new Date(y, m + 1, 0).getDate(), D = [...Array(n).keys()].map(x => a + x), lit = D.filter(i => pct(i) === 1).length, L = D.filter(i => i >= Math.max(T, a) && real(i).length);
  return `<section class="hero"><div class="w"><div class="tx"><h1>${MO[m]}</h1><p class="big">Days fully done: ${lit}. Tap a day to plan it or look back.</p><p class="big">Your planner runs through December ${lastYear()}.</p>${y === now().getFullYear() && m === now().getMonth() ? "" : `<p><button class="b" data-a="mon" data-n2="0">Back to this month</button></p>`}</div>${house(-1, T)}</div></section>
<section class="band"><div class="w"><h2>Coming up in ${MO[m]}</h2>${L.length ? L.map(i => `<div class="dg"><button data-a="day" data-k="${i}">${dateOf(i).getDate()}<br><span class="small">${i === T ? "Today" : WD[dateOf(i).getDay()]}</span></button><div class="chs">${real(i).map(t => `<span class="${cc(t)} ${t.ok ? "ok" : ""}"><b>${esc(t.t)}</b> ${meta(t)}</span>`).join("")}</div></div>`).join("") : `<p class="soft">Nothing planned from here on. Tap a day above, or set a goal with weekly days.</p>`}</div></section>`;
}
const showsUp = g => { const n = count(g, Math.max(todayI(), iOf(g.from)), iOf(g.due)); return (g.days || []).length ? `Shows up on ${n} day${n === 1 ? "" : "s"} between now and the finish date.` : "Pick at least one day so it appears in your plan."; };
function goalForm(g) {
  const k = esc(g.id), F = (f, l, x = "", c = "") => `<label class="${c}">${l}<input id="${k}-${f}" data-g2="${f}" data-k="${k}" ${x} value="${esc(g[f])}"></label>`;
  const M0 = [15, 30, 45, 60, 90], ms = M0.includes(+g.m) ? M0 : [...M0, +g.m || 30].sort((x, y) => x - y), chip = (act, v, t, on) => `<button type="button" class="dy" data-a="${act}" data-k="${k}" data-n2="${v}" aria-pressed="${on}">${t}</button>`;
  return `<div class="gf"><label class="f">What do you want to do?<input id="${k}-t" data-g2="t" data-k="${k}" value="${esc(g.t)}" placeholder="e.g. Study biology"></label>
<fieldset class="f"><legend>Area</legend><div class="row">${areas().map((x, n) => chip("garea", n, esc(x.n), area(g.c).id === x.id)).join("")}</div></fieldset>
<fieldset class="f"><legend>Days</legend><div class="row">${WD.map((d, x) => chip("gday", x, d, (g.days || []).includes(x))).join("")}</div></fieldset>
<fieldset class="f"><legend>Minutes each time</legend><div class="row">${ms.map(x => chip("gmin", x, x, +g.m === x)).join("")}</div></fieldset>
<details class="f" ${exp.has("g") || g.type === "steps" ? "open" : ""}><summary data-a="gmore">More options</summary><p class="soft" id="shows">${showsUp(g)}</p><div class="gf"><label>How will you measure it?<select id="${k}-type" data-g2="type" data-k="${k}">${Object.keys(TYPE).map(x => `<option value="${x}" ${x === g.type ? "selected" : ""}>${TYPE[x]}</option>`).join("")}</select></label>
${["number", "hours", "days"].includes(g.type) ? F("target", g.type === "number" ? "Target" : g.type === "hours" ? "Target hours" : "Target days", 'type="number" inputmode="decimal" min="1"') : ""}${g.type === "number" ? F("unit", "Of what?", 'placeholder="books, pages, applications"') : ""}
${F("from", "Start", 'type="date"')}${F("due", "Finish by", `type="date"`)}
${F("m", "Other length (minutes)", 'type="number" inputmode="numeric" min="5" step="5"')}${F("at", "Clock time (optional)", 'type="time"')}
<label class="f">Start cue: when this happens, I start<input id="${k}-go" data-g2="go" data-k="${k}" value="${esc(g.go)}" placeholder="e.g. When I finish breakfast, I open the book"></label>
${F("min", "Minimum for a bad day", 'placeholder="e.g. Read 2 pages"')}${F("minm", "Minimum minutes", 'type="number" inputmode="numeric" min="1"')}
${g.type === "steps" ? `<div class="f"><b>Steps</b><ul class="sb">${(g.steps || []).map((x, n) => `<li class="${ac(g.c)} ${x.ok ? "ok" : ""}"><button class="sc" role="checkbox" aria-checked="${!!x.ok}" aria-label="${esc(x.t)}" data-a="gstep" data-k="${k}" data-n2="${n}"></button><span>${esc(x.t)}</span><button class="mo" data-a="gstepdel" data-k="${k}" data-n2="${n}" aria-label="Delete ${esc(x.t)}">×</button></li>`).join("")}</ul><input id="gs-${k}" data-gs="${k}" aria-label="Add a step" placeholder="Add a step and press Enter" enterkeyhint="done"></div>` : ""}</div></details>
<div class="row f"><button class="b" data-a="closegoal" data-k="${k}">Done</button><button class="b q2" data-a="delgoal" data-k="${k}">Delete goal</button></div></div>`;
}
function vGoals() {
  const G = goals(), T = todayI(), live = G.filter(g => iOf(g.due) >= T && !reached(g)), old = G.filter(g => !live.includes(g));
  const card = g => { const t = goalT(g), p = prog(g), pc = pace(g), o = openG === g.id; return `<article class="gc ${ac(g.c)}" id="${esc(g.id)}"><div class="gh"><div><span class="tag">${esc(area(g.c).n)}</span><h3>${esc(g.t || "New goal")}</h3></div><button class="b q2" data-a="${o ? "closegoal" : "editgoal"}" data-k="${esc(g.id)}" aria-expanded="${o}">${o ? "Close" : "Edit"}</button></div>
${o ? goalForm(g) : `${t && g.type !== "none" ? `<div class="gp"><i style="width:${Math.min(100, p / t * 100)}%"></i></div><p class="gn"><b>${num(p)}</b> of ${num(t)} ${esc(unitOf(g))}</p>` : ""}<p class="${pc[1] ? "soft" : "late"}">${esc(pc[0])}${(g.days || []).length ? ` · ${g.days.length === 7 ? "every day" : WD.filter((d, x) => g.days.includes(x)).join(", ")}, ${dur(+g.m || 30)}` : ""}</p>${g.type === "number" ? `<div class="row"><button class="b q2" data-a="cnt" data-k="${esc(g.id)}" data-n2="1">+1 today</button></div>` : ""}`}</article>`; };
  return `<section class="hero s"><div class="w"><div><h1>Goals through December ${lastYear()}</h1><p class="big">${live.length ? `${live.length} in progress${old.length ? `, ${old.filter(reached).length} reached` : ""}.` : "Set a goal, pick the days, and your plan fills itself in."}</p><p><button class="b" data-a="newgoal">Set a goal</button></p></div></div></section>
<section class="band"><div class="w gg2">${live.map(card).join("") || `<p class="soft">No goals yet.</p>`}</div></section>${old.length ? `<section class="band" style="background:var(--wash)"><div class="w"><h2 style="margin-bottom:14px">Reached and ended</h2><div class="gg2">${old.map(card).join("")}</div></div></section>` : ""}
<section class="band"><div class="w"><details ${exp.has("a") ? "open" : ""}><summary data-a="garea2">Edit areas</summary><p>Learning areas get a recall step and reviews. Exercise isn’t counted as focus time.</p>${areas().map(a => `<div class="ar c-${a.k}"><i></i><input aria-label="Area name" id="an-${esc(a.id)}" data-an="${esc(a.id)}" value="${esc(a.n)}"><select aria-label="Kind of area" id="ak-${esc(a.id)}" data-ak="${esc(a.id)}">${Object.keys(KIND).map(x => `<option value="${x}" ${x === a.kind ? "selected" : ""}>${KIND[x]}</option>`).join("")}</select><button class="mo" data-a="delarea" data-k="${esc(a.id)}" aria-label="Delete ${esc(a.n)}">×</button></div>`).join("")}${areas().length < 12 ? `<label class="sr">Add an area<input id="qarea" placeholder="Type a name and press Enter" enterkeyhint="done"></label>` : ""}</details></div></section>`;
}
function vTime() {
  const T = todayI(), D = day(T), wd = dateOf(T).getDay(), W = [...Array(7).keys()].map(x => T - wd + x), st = study(T), g = goalM() * 60, fr = D.run && isFree(D.run.id) ? D.run.id.slice(5) : null, U = [...used().filter(i => i !== T), T];
  const top = Math.max(g, ...W.map(study)), log = [...(D.log || [])].sort((a, b) => (b.a || 0) - (a.a || 0)), tot = {}; U.forEach(i => Object.entries(secs(i)).forEach(([c, s]) => { const id = area(c).id; tot[id] = (tot[id] || 0) + s; }));
  const mx = Math.max(1, ...Object.values(tot)), wsum = W.reduce((n, i) => n + study(i), 0), byA = x => { const o = {}; for (const c in x) { const id = area(c).id; if (area(c).kind !== "move") o[id] = (o[id] || 0) + x[c]; } return o; };
  const f = dateOf(Math.min(U[0], T)), a0 = idx(new Date(f.getFullYear(), f.getMonth(), 1)), g0 = a0 - dateOf(a0).getDay(), g1 = iOf(horizon()), wks = Math.ceil((g1 - g0 + 1) / 7);
  return `<section class="hero s"><div class="w"><div class="th"><div class="c-3 big-r">${ring(st / g, `<div><b id="ts">${dur(st / 60)}</b><span>goal ${dur(goalM())}</span></div>`, "lg")}</div><div><h1>${st >= g ? "Daily goal reached" : "Focused today"}</h1><p class="big">${streak(T)}-day streak · ${dur(wsum / 60)} this week</p><p>Starting a task logs time by itself. No task? Start a timer for an area.</p><div class="row fb">${[...areas(), NONE].map(c => `<button class="b q2 c-${c.k} ${fr === c.id ? "onn" : ""}" data-a="free" data-k="${esc(c.id)}" aria-pressed="${fr === c.id}">${fr === c.id ? "Stop: " : ""}${esc(c.n)}</button>`).join("")}</div></div></div></div></section>
<section class="band"><div class="w"><h2>This week: ${dur(wsum / 60 / (wd + 1))} a day on average</h2><p>The dashed line is your daily goal.</p><div class="wc"><em style="bottom:calc(${g / top} * var(--h) + 30px)"></em>${W.map(i => { const x = byA(secs(i)), s = study(i); return `<div class="${i === T ? "td" : ""}"><span>${s >= 60 ? dur(s / 60) : ""}</span><div style="height:calc(${s / top} * var(--h))">${Object.keys(x).filter(c => x[c] >= 60).map(c => `<i class="${ac(c)}" style="flex:${x[c]}" title="${esc(area(c).n)} ${dur(x[c] / 60)}"></i>`).join("")}</div><b>${i === T ? "Today" : WD[dateOf(i).getDay()]}</b></div>`; }).join("")}</div></div></section>
<section class="band" style="padding-top:0"><div class="w"><h2>Your year in green</h2><p>Each square is a day. Darker means closer to your daily goal.</p><div class="yr" id="yr" tabindex="0" role="img" aria-label="Focus time for each day through December ${lastYear()}"><div class="yg" style="grid-template-columns:repeat(${wks},15px)">${[...Array(wks).keys()].map(w => { const ds = [...Array(7).keys()].map(x => g0 + w * 7 + x), fst = ds.find(i => dateOf(i).getDate() === 1); return `<div><small>${fst !== undefined && fst <= g1 ? MO[dateOf(fst).getMonth()].slice(0, 3) : ""}</small>${ds.map(i => i < a0 || i > g1 ? "<u></u>" : `<i class="g${grass(i)} ${i === T ? "td" : ""}" title="${lab(i)}: ${dur(study(i) / 60)}"></i>`).join("")}</div>`; }).join("")}</div></div><p><button class="b q2" data-a="md">Copy today’s log for GitHub</button></p></div></section>
<section class="band" style="background:var(--wash)"><div class="w ot"><div><h2>Today’s sessions</h2>${log.map(x => `<div class="lgr ${ac(x.c)}"><i></i><div><b>${esc(x.t || freeT(x.c))}</b><span>${x.a ? hhmm(x.a) + "–" + hhmm(x.b) : "Added by hand"}</span></div><strong>${dur((x.s || (x.b - x.a) / 1000) / 60)}</strong><button class="mo" data-a="logdel" data-k="${esc(x.id)}" aria-label="Delete ${esc(x.t || freeT(x.c))} entry">×</button></div>`).join("") || `<p class="soft">Each time you stop the timer, one session appears here.</p>`}</div>
<div><h2>All time by area</h2>${Object.entries(tot).filter(x => x[1] >= 60).sort((a, b) => b[1] - a[1]).map(([c, s]) => `<div class="pr ${ac(c)}"><b>${esc(area(c).n)}</b><div><i style="width:${s / mx * 100}%"></i></div><b>${dur(s / 60)}</b></div>`).join("") || `<p class="soft">Nothing logged yet.</p>`}
<h3 style="margin-top:26px">Add missed time</h3><div class="man"><label>Area<select id="mc">${aOpts("")}</select></label><label>Minutes<input id="mm" type="number" inputmode="numeric" min="1" max="600" placeholder="30"></label><button class="b" data-a="man">Add</button></div><label class="sr">Daily focus goal (hours)<input id="goal" data-g="1" type="number" inputmode="decimal" min="0.25" max="16" step="0.25" value="${goalM() / 60}"></label></div></div></section>
<section class="band"><div class="w"><a class="b q2" href="#log">Open your log and backup</a></div></section>`;
}
function vLog() {
  const U = [...used()].reverse(), win = U.filter(i => real(i).length && pct(i) === 1).length, sd = U.filter(i => stars(i).length), sn = sd.reduce((n, i) => n + stars(i).length, 0), notes = U.filter(i => day(i).note), rec = U.filter(i => Object.values(day(i).rec || {}).some(x => x.trim()));
  return `<section class="hero s"><div class="w"><div><h1>Days fully done: ${win}</h1><p class="big">A day counts when everything planned for it is done.</p></div></div></section>
<section class="band"><div class="w"><h2>Situation → Action → Result (${sn})</h2>${sn ? `<p>Raw material for interview answers, reviews and cover letters.</p>${sd.map(i => `<h3 class="sdh">${lab(i)}</h3>${stars(i).map(x => `<div class="sr3">${SF.map(f => `<p><span>${f[1]}</span>${esc(x[f[0]]) || "<em>Still blank</em>"}</p>`).join("")}</div>`).join("")}`).join("")}<p><button class="b" data-a="copy" data-k="all">Copy all</button></p>` : `<p class="soft">Lines from the day wrap-up collect here by date.</p>`}</div></section>
<section class="band" style="background:var(--wash)"><div class="w ot"><div><h2>What you recalled</h2>${rec.map(i => `<h3 class="sdh">${lab(i)}</h3>${Object.entries(day(i).rec).filter(x => x[1].trim()).map(([k, v]) => `<p style="white-space:pre-wrap"><b>${esc(((day(i).snap || {})[k] || {}).t || "Task")}</b><br>${esc(v)}</p>`).join("")}`).join("") || `<p class="soft">What you write in the Recall step collects here.</p>`}</div><div><h2>Notes</h2>${notes.map(i => `<h3 class="sdh">${lab(i)}</h3><p style="white-space:pre-wrap">${esc(day(i).note)}</p>`).join("") || `<p class="soft">Daily notes collect here.</p>`}</div></div></section>
<section class="band"><div class="w"><h2>Backup</h2><p>${mode === "local" ? "Your planner is saved in this browser only. Clearing browser data erases it, so copy a backup now and then." : "Copy everything as text, or paste a backup to bring it back."}</p><p><button class="b" data-a="dump">Copy a full backup</button></p><label class="sr">Restore from a backup<textarea id="bk2" placeholder="Paste backup text here"></textarea></label><p><button class="b q2" data-a="restore">Restore</button></p></div></section>`;
}
// ---------- Feed: study hours, shared with friends ----------
// One record per person: name, minutes per day, streak, captions and hearts. Never task names or notes.
let soc = null, socMe = null, crew = null, socKey = "", socT = 0, socErr = "", invited = "";
const share = () => (S.settings || {}).share || null;
const claudeSocial = async () => { // inside Claude: a shared collection where each person writes only their own record
  if (!window.claude?.use) return null;
  const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]), id = db && user && await user.id();
  if (!id) return null;
  const c = db.collection("social");
  return { kind: "claude", id, start: (f, no) => c.onSnapshot(q => f(q.docs.map(d => ({ id: d.id, data: d.data() })), !q.metadata.fromCache), no), save: d => d ? c.doc(id).set(d) : c.doc(id).delete() };
};
function myCard(old = {}) {
  const T = todayI(), run = day(T).run, c = run && (isFree(run.id) ? run.id.slice(5) : ((day(T).snap || {})[run.id] || {}).c), live = run && area(c).kind !== "move" ? run.at : 0, days = {}, near = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k.slice(-10) >= keyOf(dateOf(T - 14))));
  for (const i of used()) if (i > T - 371 && i <= T) { const m = Math.round((study(i) - (i === T && live ? (Date.now() - live) / 1000 : 0)) / 60); if (m > 0) days[keyOf(dateOf(i))] = m; }
  return { v: 1, name: share().name, goal: goalM(), streak: streak(T), days, live, cap: near(old.cap), hearts: near(old.hearts), bg: phId() === "own" ? "valley" : phId() };
}
function socSync(change) {
  if (!soc || !socMe || !ready || !share()?.on || !crew) return;
  const old = clone((crew.find(p => p.id === socMe) || {}).data) || {}, d = myCard(old); if (change) change(d);
  const key = JSON.stringify(d); if (key === socKey) return;
  socKey = key; crew = [...crew.filter(p => p.id !== socMe), { id: socMe, data: d }];
  clearTimeout(socT); socT = setTimeout(async () => { try { await soc.save(d); socErr = ""; } catch (e) { socKey = ""; socErr = e?.code === "invalid_argument" ? "You can look around here, but this page doesn’t let you post." : "Your hours couldn’t be shared. They’re still saved in your planner."; } if (view() === "feed") later(); }, change ? 0 : 1500);
}
const mins = (d, k) => (+(d.days || {})[k] || 0) + (d.live && k === keyOf(new Date(d.live)) && Date.now() - d.live < CAP * 1000 ? Math.max(0, (Date.now() - d.live) / 60000) : 0);
const isLive = d => !!d.live && Date.now() - d.live < CAP * 1000;
const greens = d => { const T = todayI(), e = T + 6 - dateOf(T).getDay(), g = +d.goal || 120; return `<div class="fg" role="img" aria-label="The last 20 weeks">${[...Array(140).keys()].map(n => { const i = e - 139 + n, m = i > T ? -1 : mins(d, keyOf(dateOf(i))); return `<i class="${m < 0 ? "no" : "g" + (m < 1 ? 0 : m < g * .25 ? 1 : m < g * .6 ? 2 : m < g ? 3 : 4)}"></i>`; }).join("")}</div>`; };
const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.6 2.5 12.2 2.5 8.7 2.5 6 4.6 4 7.1 4c2 0 3.8 1.1 4.9 3 1.1-1.9 2.9-3 4.9-3 2.5 0 4.6 2 4.6 4.7 0 3.5-2.5 6.9-9.5 11.800z"/></svg>`;
const bgOf = d => PH.find(p => p[0] === d.bg) || PH[0];
function vFeed() {
  const T = todayI(), on = share()?.on, L = (crew || []).filter(p => p.data && p.data.name), me = L.find(p => p.id === socMe), who = p => p.id === socMe ? "You" : String(p.data.name).slice(0, 24);
  const tk = keyOf(dateOf(T)), dl = k => k === tk ? "Today" : k === keyOf(dateOf(T - 1)) ? "Yesterday" : k > tk ? "Today" : lab(iOf(k));
  if (!soc) return `<section class="hero s"><div class="w"><div><h1>Study with friends</h1><p class="big">${socErr || (socMe === null ? "One moment." : "Friends need the online version of this planner. Your own hours are in Time.")}</p></div></div></section>`;
  if (!socMe) return `<section class="hero s"><div class="w"><div class="card2 c-0" style="max-width:640px"><div class="cb"><h2>Study with friends</h2><p>Log in to save your progress to your account and see your friends’ hours, streaks and green squares.</p><button class="b xl" data-a="login">Log in or sign up</button></div></div></div></section>`;
  if (!on) return `<section class="hero s"><div class="w"><div class="card2 c-0" style="max-width:640px"><div class="cb"><h2>Study with friends</h2><p>See each other’s hours, streaks and green squares.</p><label class="sr">Your name<input id="sname" maxlength="24" value="${esc(share()?.name || soc.name)}" autocomplete="nickname" enterkeyhint="go"></label><button class="b xl" data-a="join">Join the feed</button><p class="wy">Friends see your name, study hours, streak, captions and when you’re focusing. They never see your tasks or notes.</p></div></div></div></section>`;
  const cards = L.flatMap(p => [...new Set([...Object.keys(p.data.days || {}), ...(isLive(p.data) ? [keyOf(new Date(p.data.live))] : [])])].filter(k => k > keyOf(dateOf(T - 7)) && mins(p.data, k) >= 1).map(k => ({ p, k }))).sort((x, y) => x.k < y.k ? 1 : x.k > y.k ? -1 : (isLive(y.p.data) - isLive(x.p.data)) || mins(y.p.data, y.k) - mins(x.p.data, x.k)).slice(0, 60);
  const week = d => [...Array(7).keys()].reduce((n, x) => n + mins(d, keyOf(dateOf(T - x))), 0);
  const reel = ({ p, k }) => { const d = p.data, b = bgOf(d), id = p.id + "|" + k, n = L.filter(x => (x.data.hearts || {})[id]).length, mine = !!(me?.data.hearts || {})[id], cap = String((d.cap || {})[k] || "").slice(0, 80), lv = isLive(d) && k === keyOf(new Date(d.live));
    return `<article class="rl" style="background-image:linear-gradient(#0813224d,#08132226 35%,#081322d9),url(photos/${b[0]}.jpg)" data-rl="${esc(id)}"><header><b>${esc(who(p))}</b><span>${dl(k)}</span>${lv ? `<em>Focusing now</em>` : ""}</header><div class="rb"><div><strong>${dur(mins(d, k))}</strong><p>${mins(d, k) >= (+d.goal || 120) ? "Daily goal reached" : `Goal ${dur(+d.goal || 120)}`}${+d.streak > 1 ? ` · ${+d.streak}-day streak` : ""}</p>${p.id === socMe ? k === tk ? `<input class="rc2" id="cap" data-cap="${k}" maxlength="80" value="${esc(cap)}" placeholder="Add a caption" aria-label="Caption">` : cap ? `<p class="cp">${esc(cap)}</p>` : "" : cap ? `<p class="cp">${esc(cap)}</p>` : ""}</div><button class="ht" data-a="heart" data-k="${esc(id)}" aria-pressed="${mine}" aria-label="${mine ? "Take back your heart" : "Send a heart"}, ${n} so far">${HEART}<span>${n || ""}</span></button>${greens(d)}</div></article>`; };
  const inv = soc.invite ? `<button class="b" data-a="invite">Invite friends</button>` : "", hint = invited ? `<p class="iv"><label>Your invite link<input readonly id="ivl" value="${esc(invited)}"></label></p>` : !soc.invite ? `<p class="small">People you share this page with show up here once they join. They need permission to edit or contribute.</p>` : "";
  return `<section class="hero s fd"><div class="w"><div class="fh"><div><h1>Friends</h1><p class="big">${L.filter(p => isLive(p.data)).length ? `${L.filter(p => isLive(p.data)).length} focusing now` : "Your last seven days together"}</p></div>${inv}</div>${socErr ? `<p class="ns" role="alert">${socErr}</p>` : ""}${hint}
<div class="sto" role="list">${[...L].sort((x, y) => (y.id === socMe) - (x.id === socMe) || isLive(y.data) - isLive(x.data) || week(y.data) - week(x.data)).map(p => `<div role="listitem" class="c-0"><div class="gr">${ring(Math.min(1, mins(p.data, tk) / (+p.data.goal || 120)), `<b>${esc(String(p.data.name).trim().slice(0, 1).toUpperCase())}</b>`)}${isLive(p.data) ? `<i class="lv"></i>` : ""}</div><strong>${esc(who(p))}</strong><span>${dur(week(p.data))} in 7d</span></div>`).join("")}</div>
<div class="reels" tabindex="0" aria-label="Study hours, newest first">${cards.map(reel).join("") || `<article class="rl" style="background-image:linear-gradient(#08132266,#081322b3),url(photos/meadow.jpg)"><div class="rb"><div><strong>No hours yet</strong><p>Focus for a minute and your first card appears here.</p><a class="b" href="#today">Start focusing</a></div></div></article>`}</div>
<p class="row"><button class="b q2" data-a="unshare">Stop sharing</button>${soc.leave && L.length > 1 ? `<button class="b q2" data-a="leave">Leave this group</button>` : ""}</p></div></section>`;
}
async function socStart() {
  if (!ready) return setTimeout(socStart, 300);
  try { soc = await (window.plannerSocial ? window.plannerSocial() : claudeSocial()); } catch (e) { soc = null; }
  if (!soc) { socMe = ""; if (view() === "feed") later(); return; }
  socMe = soc.id;
  if (!socMe) { if (view() === "feed") later(); return; }
  soc.start((L, sure) => { crew = L; if (sure || L.some(p => p.id === socMe)) { if (sure) socSync(); } if (view() === "feed") later(); }, () => { socErr = "Friends couldn’t load. Refresh the page to try again."; if (view() === "feed") later(); });
}
const V = { feed: vFeed, today: () => sel === null || sel === todayI() ? vNow() : vDay(), goals: vGoals, calendar: vCal, time: vTime, log: vLog };
const view = () => V[location.hash.slice(1)] ? location.hash.slice(1) : "today";
function render() {
  wait = false; memo.clear();
  const v = view(), f = document.activeElement, fk = f && M.contains(f) && f.dataset.a ? [f.dataset.a, f.dataset.k, f.dataset.n2] : null;
  const G = ready && v === "today" && sel === null ? stageOf(todayI()) : null;
  document.documentElement.dataset.mode = G ? G.s === 3 ? "break" : G.on || G.s === 2 ? "focus" : "plan" : "plan";
  const x = $("#yr")?.scrollLeft, ry = v === "feed" ? $(".reels")?.scrollTop : 0;
  M.innerHTML = (noSave && !ready ? `<p class="ns" role="alert">Changes aren’t being saved right now. Refresh the page and check that you’re signed in.</p>` : "") + (!ready ? `<section class="hero s"><div class="w"><div><h1>Opening your planner</h1><p class="big">Loading your goals.</p></div></div></section>` : V[v]());
  photo(); socSync(); 
  document.querySelectorAll("nav a").forEach(a => a.hash === "#" + (v === "log" ? "time" : v) ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (fk) [...M.querySelectorAll(`[data-a="${fk[0]}"]`)].find(b => b.dataset.k === fk[1] && b.dataset.n2 === fk[2])?.focus({ preventScroll: true });
  if (ry) $(".reels").scrollTop = ry;
  const yr = $("#yr"); if (yr) yr.scrollLeft = x ?? Math.max(0, (yr.querySelector(".td")?.offsetLeft || 0) - yr.clientWidth / 2);
  bar();
}
// ---------- Background photo ----------
// [id, name, credit, licence, link, how dark the shade is, focus point]
const CC = "CC0, public domain", UN = "Unsplash license, free to use", PH = [
  ["valley", "Valley", "Aniket Doele", UN, "https://unsplash.com/photos/M6XC789HLe8", .42, "50% 35%"],
  ["ocean", "Ocean", "Nattu Adnan", UN, "https://unsplash.com/photos/Ai2TRdvI6gM", .45, "50% 20%"],
  ["meadow", "Meadow", "Peter Thomas", UN, "https://unsplash.com/photos/Dxod5pdRtsk", .36, "50% 45%"],
  ["fern", "Fern", "Unsplash", UN, "https://unsplash.com/photos/_1UF_3TlKcQ", .12, "60% 50%"],
  ["ridges", "Ridges", "Unsplash", CC, "https://unsplash.com/photos/yrwpJwDNSHE", .48, "50% 40%"],
  ["pier", "Sunset pier", "Unsplash", CC, "https://unsplash.com/photos/ces8_Bo7bhQ", .32, "50% 45%"],
  ["canyon", "Canyon", "Ashim D’Silva", CC, "https://unsplash.com/photos/WeYamle9fDM", .36, "50% 50%"],
  ["stars", "Starry peak", "Pexels", "Pexels license, free to use", "https://www.pexels.com/photo/photo-of-snow-capped-mountain-during-evening-2440024/", .2, "50% 45%"]];
let phKey = "", phMsg = "";
const phId = () => { const b = (S.settings || {}).bg; return b === "own" && S.bg?.img ? "own" : PH.some(p => p[0] === b) ? b : "valley"; };
function photo() {
  const m = document.documentElement.dataset.mode, id = m === "break" ? "meadow" : phId(), p = PH.find(x => x[0] === id), key = id + m + (id === "own" ? S.bg.at : "");
  if (key === phKey) return; phKey = key;
  const el = $("#ph"), src = p ? `photos/${id}.jpg` : S.bg.img, sh = p ? p[5] : S.bg.sh || .45;
  if (p || /^data:image\/jpeg;base64,[\w+/=]+$/.test(src)) el.style.backgroundImage = `url("${src}")`;
  el.style.backgroundPosition = p ? p[6] : "50% 50%"; el.style.setProperty("--sh", Math.min(.78, m === "focus" ? sh + .26 : sh));
}
function phList() {
  const c = phId();
  $("#phl").innerHTML = PH.map(p => `<figure><button data-ph="${p[0]}" aria-pressed="${c === p[0]}" style="background-image:url(photos/${p[0]}-s.jpg)" aria-label="${p[1]}"></button><figcaption><b>${p[1]}</b><a href="${p[4]}" target="_blank" rel="noopener">${p[2]}</a><br>${p[3]}</figcaption></figure>`).join("") + (S.bg?.img ? `<figure><button data-ph="own" aria-pressed="${c === "own"}" aria-label="Your photo"></button><figcaption><b>Your photo</b></figcaption></figure>` : "");
  const o = $('[data-ph="own"]'); if (o) o.style.backgroundImage = `url("${S.bg.img}")`;
  $("#phm").textContent = phMsg;
}
$("#phb").onclick = () => { if (!can()) return; phMsg = ""; phList(); $("#phd").showModal(); };
$("#phd").onclick = e => {
  if (e.target.id === "phd" || e.target.closest("#phx")) return $("#phd").close();
  const b = e.target.closest("[data-ph]"); if (!b) return;
  const id = b.dataset.ph; edit("settings", o => { o.bg = id; }); phMsg = ""; photo(); phList(); $(`[data-ph="${id}"]`)?.focus();
};
$("#phf").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f || !can()) return;
  phMsg = "Adding your photo"; phList();
  try {
    const u = URL.createObjectURL(f), im = new Image(); im.src = u; await im.decode();
    const cv = document.createElement("canvas"), g = cv.getContext("2d"); let out = "", W = 1800, q = .78;
    // shrink until it fits in one saved document
    do { const k = Math.min(1, W / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); out = cv.toDataURL("image/jpeg", q); if (q > .55) q -= .08; else W *= .85; } while (out.length > 230000 && W > 400);
    cv.width = cv.height = 24; g.drawImage(im, 0, 0, 24, 24); URL.revokeObjectURL(u);
    const d = g.getImageData(0, 0, 24, 24).data; let l = 0; for (let n = 0; n < d.length; n += 4) l += (d[n] * .3 + d[n + 1] * .59 + d[n + 2] * .11) / 576;
    edit("bg", o => { o.img = out; o.sh = Math.round((.15 + l / 255 * .45) * 100) / 100; o.at = Date.now(); }); edit("settings", o => { o.bg = "own"; });
    phMsg = "Your photo is set as the background."; photo();
  } catch (x) { phMsg = "That file couldn’t be opened. Try a JPG or PNG photo."; }
  phList();
};
// Never redraw while typing or pressing
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && document.activeElement.type !== "checkbox";
function later() { if (typing() || down) wait = true; else render(); }
const settle = () => setTimeout(() => { if (wait && !typing() && !down) render(); }, 60);
addEventListener("pointerdown", () => { down = true; }, true);
for (const e of ["pointerup", "pointercancel"]) addEventListener(e, () => { down = false; settle(); }, true);
addEventListener("focusout", settle);
setInterval(() => { if (["today", "time", "feed"].includes(view())) later(); }, 60000);

// ---------- Drag to reorder ----------
let dr = null;
const marks = () => M.querySelectorAll(".bf, .af").forEach(x => x.classList.remove("bf", "af"));
M.addEventListener("pointerdown", e => {
  const h = e.target.closest(".hd"); if (!h || e.button) return;
  e.preventDefault(); h.focus({ preventScroll: true }); if (!can()) return;
  const el = h.closest("[data-id]"); dr = { k: h.dataset.h, el, y: e.pageY, cy: e.clientY, to: null };
  el.classList.add("dg2"); clearInterval(scr); scr = setInterval(edge, 16); try { h.setPointerCapture(e.pointerId); } catch (x) {}
});
addEventListener("pointermove", e => {
  if (!dr) return; dr.cy = e.clientY; place();
});
function place() {
  const Y = dr.cy + scrollY; dr.el.style.transform = `translateY(${Y - dr.y}px)`; marks(); dr.to = null;
  const sib = [...dr.el.parentNode.querySelectorAll(":scope > [data-id]:not(.ok)")].filter(x => x !== dr.el);
  if (Math.abs(Y - dr.y) < 8 || !sib.length) return;
  const n = sib.find(x => { const b = x.getBoundingClientRect(); return dr.cy < b.top + b.height / 2; });
  const x = n || sib.at(-1); x.classList.add(n ? "bf" : "af"); dr.to = { id: x.dataset.id, after: !n };
}
let scr = 0;
const edge = () => { if (!dr) return clearInterval(scr); const v = dr.cy < 90 ? -12 : dr.cy > innerHeight - 90 ? 12 : 0; if (v) { scrollBy(0, v); place(); } };
function drop(ok) { if (!dr) return; const d = dr; dr = null; marks(); d.el.classList.remove("dg2"); d.el.style.transform = ""; if (ok && d.to) reorder(curI(), d.k, d.to.id, d.to.after); down = false; render(); }
addEventListener("pointerup", () => drop(true)); addEventListener("pointercancel", () => drop(false));
addEventListener("keydown", e => {
  if (e.key === "Escape") return drop(false);
  const h = e.target.closest?.(".hd"); if (!h || !/^Arrow(Up|Down)$/.test(e.key)) return;
  e.preventDefault(); if (!can()) return; const i = curI(), up = e.key === "ArrowUp", c = h.closest("[data-id]"), s = [...c.parentNode.querySelectorAll(":scope > [data-id]:not(.ok)")], y = s[s.indexOf(c) + (up ? -1 : 1)];
  if (!y) return; const k = h.dataset.h; reorder(i, k, y.dataset.id, !up); render(); [...M.querySelectorAll(".hd")].find(x => x.dataset.h === k)?.focus();
});


// ---------- Actions ----------
const curI = () => view() === "today" ? sel ?? todayI() : todayI();
const show = () => { $("#undo").hidden = false; clearTimeout(offer.t); };
function toast(t) { undo = null; $("#ut").textContent = t; $("#ub").hidden = true; show(); offer.t = setTimeout(() => { $("#undo").hidden = true; }, 5000); }
function offer(text, ids) { $("#ub").hidden = false; undo = ids.map(k => [k, clone(S[k])]); $("#ut").textContent = text; show(); offer.t = setTimeout(() => { $("#undo").hidden = true; }, 9000); }
$("#ub").onclick = () => { (undo || []).forEach(([k, v]) => { if (v === undefined) delete S[k]; else S[k] = v; save(k); }); $("#undo").hidden = true; render(); };
const goTo = h => { if (view() === h) render(); else location.hash = h; };
const addArea = n => edit("settings", o => { const L = o.areas || []; o.areas = [...L, { id: nid("a"), n, k: [0, 1, 2, 3, 4, 5, 6].find(x => !L.some(a => a.k === x)) ?? L.length % 7, kind: (PRE.find(p => p[0] === n) || [])[1] || "do" }]; });
function newGoal() {
  const id = nid("g-"), T = todayI();
  edit(id, o => Object.assign(o, { t: "", c: areas()[0]?.id || "", type: "none", target: "", unit: "", from: keyOf(dateOf(T)), due: horizon(), days: [1, 2, 3, 4, 5], m: 30, at: "", go: "", min: "", minm: 10, steps: [], made: Date.now() }));
  openG = id; goTo("goals"); setTimeout(() => { const f = document.getElementById(id + "-t"); f?.scrollIntoView({ block: "center" }); f?.focus({ preventScroll: true }); }, 60);
}
M.addEventListener("click", e => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  let { a, k } = b.dataset; const i = curI(), id = did(i), n2 = +b.dataset.n2;
  if (a === "toend" && area((real(i).find(x => x.id === k) || {}).c).kind !== "learn") a = "fin";
  if (a === "day") { sel = +k === todayI() ? null : +k; const d = dateOf(+k); month = { y: d.getFullYear(), m: d.getMonth() }; open = null; if (view() !== "today") location.hash = "today"; else render(); return; }
  if (a === "mon") { const { y, m } = mon(), d = new Date(y, m + n2, 1); month = n2 ? { y: d.getFullYear(), m: d.getMonth() } : null; return render(); }
  if (a === "now") { sel = null; open = null; month = null; return render(); }
  if (a === "open") { open = open === k ? null : k; return render(); }
  if (["det", "why", "gmore", "garea2", "wrapd"].includes(a)) { e.preventDefault(); const x = { det: "d", why: "w", gmore: "g", garea2: "a", wrapd: "s" }[a]; exp.has(x) ? exp.delete(x) : exp.add(x); return render(); }
  if (a === "join") { const n = $("#sname").value.trim().slice(0, 24); if (!n) { $("#sname").focus(); return toast("Add a name your friends will know"); } edit("settings", o => { o.share = { name: n, on: true }; }); socKey = ""; socSync(); return render(); }
  if (a === "login") { soc.login(); return; }
  if (a === "heart") { socSync(d => { if (d.hearts[k]) delete d.hearts[k]; else d.hearts[k] = 1; }); return render(); }
  if (a === "unshare") { edit("settings", o => { o.share = { ...o.share, on: false }; }); clearTimeout(socT); socKey = ""; crew = (crew || []).filter(p => p.id !== socMe); soc.save(null).then(() => toast("Your hours are no longer shared"), () => toast("Couldn’t remove your hours yet. Join again, then try once more")); return render(); }
  if (a === "invite") { soc.invite().then(async u => { invited = u; render(); if (navigator.share && matchMedia("(pointer:coarse)").matches) await navigator.share({ title: "Study with me", url: u }).catch(() => {}); else await navigator.clipboard.writeText(u).then(() => toast("Invite link copied"), () => { $("#ivl")?.select(); }); }, () => toast("Couldn’t make a link. Check your connection and try again")); return; }
  if (a === "leave") { soc.leave().then(() => { crew = crew.filter(p => p.id === socMe); invited = ""; render(); toast("You left the group"); }, () => toast("Couldn’t leave right now. Try again")); return; }
  if (a === "towrap") { exp.add("s"); render(); $("#wrap-up")?.scrollIntoView({ block: "start" }); return; }
  if (a === "md" || a === "dump" || a === "copy") {
    const txt = a === "md" ? mdText(i) : a === "dump" ? JSON.stringify({ ...S, bg: undefined }) : k === "all" ? used().filter(x => stars(x).length).map(x => lab(x) + "\n" + starText(x)).join("\n\n") : starText(+k);
    navigator.clipboard.writeText(txt).then(() => toast("Copied"), () => toast("Couldn’t copy. Try once more")); return;
  }
  if (!can()) return;
  if (a === "restore") {
    let d; try { d = JSON.parse($("#bk2").value); } catch (x) { return toast("That doesn’t look like a backup"); }
    const ids = Object.keys(d || {}).filter(x => /^(d-\d{4}-\d\d-\d\d|g-[\w-]+|settings)$/.test(x) && d[x] && typeof d[x] === "object"); if (!ids.length) return toast("No planner records found in that text");
    offer(`Restored ${ids.length} records`, ids); ids.forEach(x => { S[x] = d[x]; save(x); }); return render();
  }
  if (a === "newgoal") return newGoal();
  if (a === "editgoal") { openG = k; goTo("goals"); setTimeout(() => document.getElementById(k)?.scrollIntoView({ block: "start" }), 60); return; }
  if (a === "closegoal") { const g = S[k]; openG = null; if (g && !g.t.trim() && !(g.steps || []).length) { delete S[k]; save(k); } else if (g && g.due < g.from) { openG = k; toast("The finish date is before the start date"); } return render(); }
  if (a === "delgoal") { offer("Goal deleted. Time already logged stays", [k]); delete S[k]; save(k); openG = null; return render(); }
  if (a === "garea") { edit(k, o => { o.c = areas()[n2].id; }); return render(); }
  if (a === "gmin") { edit(k, o => { o.m = n2; }); return render(); }
  if (a === "gday") { edit(k, o => { o.days = (o.days || []).includes(n2) ? o.days.filter(x => x !== n2) : [...(o.days || []), n2].sort(); }); return render(); }
  if (a === "gstep") { edit(k, o => { o.steps[n2].ok = !o.steps[n2].ok; }); return render(); }
  if (a === "gstepdel") { offer("Step deleted", [k]); edit(k, o => { o.steps.splice(n2, 1); }); return render(); }
  if (a === "delarea") { if (areas().length < 2) return toast("Keep at least one area"); offer("Area deleted. Its goals moved to Other", ["settings"]); edit("settings", o => { o.areas = o.areas.filter(x => x.id !== k); }); return render(); }
  if (a === "cnt") { edit(id, o => { o.cnt = { ...o.cnt, [k]: Math.max(0, +((o.cnt || {})[k] || 0) + n2) }; }); if (n2 > 0) toast(`${num(prog({ id: k, ...S[k] }))} of ${goalT(S[k]) || "?"} ${S[k].unit || ""}`); return render(); }
  const T = real(i).find(x => x.id === k);
  if (a === "sub" || a === "subdel") { const L = clone(subs(i, T)); if (a === "sub") L[n2].ok = !L[n2].ok; else L.splice(n2, 1); setSubs(i, T, L); }
  if (a === "run") edit(id, o => { const was = o.run && o.run.id === k; stop(o, i); if (!was) begin(o, i, T); });
  const top = () => { render(); $(".card2")?.scrollIntoView({ block: "nearest" }); };
  if (a === "go") { askDesk(); edit(id, o => { if (!o.run || o.run.id !== k) stop(o, i); if (!o.run) begin(o, i, T); o.pick = k; o.stage = { id: k, s: 1 }; o.brk = null; }); return top(); }
  if (a === "toend") { edit(id, o => { stop(o, i); o.pick = k; o.stage = { id: k, s: 2 }; }); return top(); }
  if (a === "fin") {
    // the better it came back, the longer the wait: 1, 3 or 7 days, then doubling
    const gap = area(T.c).kind === "learn" && !isNaN(n2) ? n2 === 0 ? 1 : n2 === 1 ? 3 : T.gap ? Math.min(60, T.gap * 2) : 7 : 0, rv = T.rv || T.gid || k, nx = did(i + gap), note = ((day(i).rec || {})[k] || "").trim(), title = T.t.replace(/^Recall again: /, "");
    offer(gap ? `Finished. A 10-minute review is set for ${gap === 1 ? "tomorrow" : lab(i + gap)}` : "Finished", gap ? [id, nx] : [id]);
    edit(id, o => { stop(o, i); snap(o, T); o.done = { ...o.done, [k]: true }; if (!isNaN(n2)) o.conf = { ...o.conf, [k]: n2 }; o.pick = null; o.brk = null; o.stage = { id: k, s: 3 }; });
    if (gap) edit(nx, o => { const L = o.add || [], was = L.find(x => x.rv === rv); if (was) { was.gap = Math.min(was.gap, gap); if (note) was.d += " / " + note; } else o.add = [...L, { id: nid("u"), c: T.c, t: "Recall again: " + title, d: note ? "Say it from memory first, then check. You wrote: " + note : "Say it from memory first, then check", m: 10, rv, gap }]; });
    return top();
  }
  if (a === "next") { edit(id, o => { o.stage = null; o.brk = null; }); return top(); }
  if (a === "brk") { edit(id, o => { o.brk = Date.now() + n2 * 60000; }); return top(); }
  if (a === "skip") { offer("Moved to later", [id]); edit(id, o => { stop(o, i); o.ord = [...real(i).map(x => x.id).filter(x => x !== k), k]; o.pick = null; o.stage = null; }); return top(); }
  if (a === "pick") { edit(id, o => { stop(o, i); o.pick = k; o.stage = null; o.brk = null; }); render(); $(".card2")?.scrollIntoView({ block: "center" }); return; }
  if (a === "mini") edit(id, o => { o.mini = { ...o.mini, [k]: !(o.mini || {})[k] }; });
  if (a === "minall") { offer("Everything left was cut to the minimum", [id]); edit(id, o => { o.mini = { ...o.mini }; queue(i).forEach(x => { if (x.min) o.mini[x.id] = true; }); }); }
  if (a === "up" || a === "down") { const L = real(i), x = L.findIndex(z => z.id === k), y = L[a === "up" ? x - 1 : x + 1]; if (y) reorder(i, k, y.id, a === "down"); }
  if (a === "star") { const n = starId(i); edit(id, o => { o.star = [...(o.star || []).filter(filled), { id: n, a: T.t, b: "", c: "" }]; }); render(); $(`#st-${n}-b`)?.focus(); return; }
  if (a === "stardel") { offer("Line deleted", [id]); edit(id, o => { o.star = o.star.filter(x => x.id !== k); }); }
  if (a === "end") { if (!day(i).end) offer("Day wrapped up", [id]); edit(id, o => { if (!o.end) stop(o, i); o.end = !o.end; }); }
  if (a === "free") { askDesk(); edit(id, o => { const was = o.run && o.run.id === "free-" + k; stop(o, i); if (!was) { o.run = { id: "free-" + k, at: Date.now() }; o.brk = null; } }); }
  if (a === "logdel") { offer("Session deleted", [id]); edit(id, o => { const x = o.log.find(y => y.id === k), s = x.s || (x.b - x.a) / 1000; o.log = o.log.filter(y => y !== x); o.spent = { ...o.spent, [x.k]: Math.max(0, Math.round((o.spent[x.k] || 0) - s)) }; }); }
  if (a === "man") { const c = $("#mc").value, s = Math.min(600, Math.round(+$("#mm").value || 0)) * 60; if (s <= 0) return toast("Enter the number of minutes"); offer("Time added", [id]); edit(id, o => { const f = "free-" + c; o.spent = { ...o.spent, [f]: ((o.spent || {})[f] || 0) + s }; o.log = [...(o.log || []), { id: nid("s"), k: f, c, t: "", s }]; }); }
  if (a === "tick") edit(id, o => { if (o.run && o.run.id === k) stop(o, i); snap(o, T); o.done = { ...o.done, [k]: !(o.done && o.done[k]) }; });
  if (a === "del" || a === "move") {
    const nx = did(i + 1); if (!T) return;
    offer(a === "del" ? T.g ? "Skipped for this day" : "Deleted" : "Moved to the next day", a === "del" ? [id] : [id, nx]);
    edit(id, o => { if (o.run && o.run.id === k) stop(o, i); if (T.own) o.add = o.add.filter(x => x.id !== k); else o.del = { ...o.del, [k]: true }; if (o.done) o.done[k] = false; });
    if (a === "move") edit(nx, o => { o.add = [...(o.add || []), { id: nid("u"), c: T.c, t: T.t, d: T.d || "", m: T.m, at: T.at || "" }]; });
    open = null;
  }
  render();
});
// "Dentist 3pm 45m #Health" becomes a task with a clock time, a length and an area
function parse(v) {
  let t = " " + v + " ", at = "", m = 0, c = ""; const take = (re, f) => { const x = t.match(re); if (x) { f(x); t = t.replace(x[0], " "); } };
  take(/\s#(\S+)/, x => { c = (areas().find(a => a.n.toLowerCase().replace(/\s/g, "").startsWith(x[1].toLowerCase())) || NONE).id; });
  take(/\s(\d{1,2})(?::(\d\d))?\s*(am|pm)(?=\s)/i, x => { if (+x[1] <= 12) at = pad(+x[1] % 12 + (/p/i.test(x[3]) ? 12 : 0)) + ":" + (x[2] || "00"); });
  if (!at) take(/\s(오전|오후)\s*(\d{1,2})시(?:\s*(\d{1,2})분)?(?=\s)/, x => { at = pad(+x[2] % 12 + (x[1] === "오후" ? 12 : 0)) + ":" + pad(+(x[3] || 0)); });
  if (!at) take(/\s([01]?\d|2[0-3]):([0-5]\d)(?=\s)/, x => { at = pad(+x[1]) + ":" + x[2]; });
  take(/\s(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h|시간)(?=\s)/i, x => { m += x[1] * 60; });
  take(/\s(\d+)\s*(?:minutes?|mins?|m|분)(?=\s)/i, x => { m += +x[1]; });
  t = t.replace(/\s+/g, " ").trim();
  if (!c) c = (areas().find(a => t.toLowerCase().includes(a.n.toLowerCase())) || NONE).id;
  return { t: t || v, at, m: Math.round(m) || 30, c };
}
M.addEventListener("keydown", e => {
  const s = e.target.dataset?.s;
  if (s && e.key === "Enter" && !e.shiftKey) { // Enter moves on; from Result it starts a new line
    if (e.isComposing || e.keyCode === 229) return;
    e.preventDefault(); const k = e.target.dataset.k;
    if (s !== "c") return $(`#st-${k}-${s === "a" ? "b" : "c"}`).focus();
    if (!stars(curI()).some(x => x.id === k)) return;
    e.target.blur(); render(); $(".str.bl textarea")?.focus(); return;
  }
  const x = e.target, gs = x.dataset?.gs; if (e.key !== "Enter" || e.isComposing || !(gs || ["qa", "qs", "qarea", "sname", "cap"].includes(x.id))) return;
  if (x.id === "sname") { e.preventDefault(); $("[data-a=join]").click(); return; }
  if (x.id === "cap") { x.blur(); return; }
  e.preventDefault(); if (!can()) return; const v = x.value.trim(), i = curI(), id = x.id; if (!v) return;
  if (gs) edit(gs, o => { o.steps = [...(o.steps || []), { t: v }]; });
  else if (id === "qarea") addArea(v);
  else if (id === "qs") { const t = real(i).find(z => z.id === x.dataset.k); setSubs(i, t, [...clone(subs(i, t)), { t: v }]); }
  else { const p = parse(v), n = nid("u"), L = real(i).map(t => t.id); edit(did(i), o => { o.add = [...(o.add || []), { id: n, d: "", ...p }]; if (o.ord) o.ord = [...L, n]; }); }
  x.blur(); render(); document.getElementById(id)?.focus({ preventScroll: true });
});
M.addEventListener("input", e => {
  const x = e.target, { e: ek, k, n, r, c2, s: sf, g, g2, an } = x.dataset, i = curI(), id = did(i), v = x.value;
  if (!(ek || n || r || c2 || sf || g || g2 || an || x.dataset.cap) || !can()) return;
  if (g) { if (+v > 0) edit("settings", o => { o.goal = Math.round(v * 60); }, 600); }
  if (an && v.trim()) edit("settings", o => { o.areas.find(a => a.id === an).n = v; }, 600);
  if (x.dataset.cap) { clearTimeout(x._t); x._t = setTimeout(() => socSync(d => { d.cap[x.dataset.cap] = x.value.trim(); }), 900); return; }
  if (g2 && S[k]) { if ((g2 === "from" || g2 === "due") && !v) return; edit(k, o => { o[g2] = v; }, 600); }
  if (n) edit(id, o => { o[n] = v; }, 600);
  if (sf) edit(id, o => { o.star = o.star || []; let u = o.star.find(y => y.id === k); if (!u) o.star.push(u = { id: k, a: "", b: "", c: "" }); u[sf] = v; }, 600);
  if (c2) edit(id, o => { o.rec = { ...o.rec, [c2]: v }; }, 600);
  if (r) edit(id, o => { o.res = { ...o.res, [r]: v }; }, 600);
  if (ek) edit(id, o => { const u = (o.add || []).find(t => t.id === k), val = ek === "m" ? Math.max(1, +v || 5) : v; if (u) u[ek] = val; else { o.ed = o.ed || {}; o.ed[k] = { ...o.ed[k], [ek]: val }; } }, 600);
  wait = true;
});
M.addEventListener("change", e => {
  const x = e.target; if (x.dataset.ak && can()) { edit("settings", o => { o.areas.find(a => a.id === x.dataset.ak).kind = x.value; }); wait = true; }
  if (x.dataset.g2) { wait = true; const h = $("#shows"), g = S[x.dataset.k]; if (h && g) h.textContent = showsUp(g); }
  if (x.tagName === "SELECT" && x.id !== "mc") { document.activeElement?.blur(); wait = wait || !!x.dataset.g2; settle(); }
});
addEventListener("hashchange", () => { open = null; if (view() !== "today") sel = null; render(); scrollTo(0, 0); });
const hot = window.claude?.hot, boot = d => { if (d?.sel != null) sel = d.sel; if (d?.openG) openG = d.openG; if (d?.month) month = d.month; render(); };
hot?.snapshot?.(() => ({ sel, openG, month }));
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
