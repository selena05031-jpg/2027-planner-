// Where the planner is kept, and how the friends feed reaches Supabase.
// - Logged in: the planner is saved to the account, on every device, and the friends feed works.
// - Without an account: the planner stays in this browser and there is no feed.
{
  const KEY = "year-planner-v1", ready = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY);
  const sb = ready ? supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY) : null;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const read = k => { try { return JSON.parse(get(k)) || {}; } catch (e) { return {}; } };
  const ask = (name, args) => sb.rpc(name, args).then(({ data, error }) => { if (error) throw error; return data; });

  // An invite link looks like ?join=CODE. Remember the code, then tidy the address.
  const code = new URLSearchParams(location.search).get("join");
  if (code && /^[a-z0-9]{6,20}$/.test(code)) { put(KEY + "-invite", code); history.replaceState(null, "", location.pathname + "#feed"); }

  let user = null;
  const session = ready ? sb.auth.getSession().then(({ data }) => { user = data.session?.user || null; }).catch(() => {}) : Promise.resolve();
  const member = () => !!user;

  // ---------- the planner, for people who are logged in ----------
  // Without an account, app.js keeps everything in this browser by itself.
  let docs = {}, listen = null, cache = KEY;
  const snap = fromCache => ({ docs: Object.keys(docs).map(id => ({ id, exists: true, data: () => docs[id] })), metadata: { fromCache, hasPendingWrites: false } });
  const emit = fromCache => listen && listen(snap(fromCache));
  const keep = () => localStorage.setItem(cache, JSON.stringify(docs));
  async function pull() {
    const { data, error } = await sb.from("planner_docs").select("id,data"); if (error) throw error;
    docs = Object.fromEntries(data.map(r => [r.id, r.data])); keep(); emit(false);
  }
  async function write(id, data) {
    const { error } = await (data === null ? sb.from("planner_docs").delete().eq("user_id", user.id).eq("id", id) : sb.from("planner_docs").upsert({ user_id: user.id, id, data, updated_at: new Date().toISOString() }));
    if (error) throw error;
    docs = { ...docs }; if (data === null) delete docs[id]; else docs[id] = data;
    keep(); emit(false);
  }
  async function start() {
    cache = KEY + "-" + user.id; docs = read(cache); emit(true); // last copy first, then the real one
    const again = () => { if (!document.hidden) pull().catch(() => {}); };
    await pull().catch(() => {});
    sb.channel("planner").on("postgres_changes", { event: "*", schema: "public", table: "planner_docs", filter: "user_id=eq." + user.id }, again).subscribe();
    addEventListener("visibilitychange", again); addEventListener("online", again);
  }
  const col = { doc: id => ({ set: d => write(id, d), delete: () => write(id, null) }), onSnapshot(f) { listen = f; start(); return () => { listen = null; }; } };
  window.claude = { async use(name) { await session; if (!member()) { put(KEY + "-cloud", null); return null; } return name === "user" ? { id: async () => user.id } : name === "db" ? { collection: () => col } : null; } };

  // ---------- the friends feed ----------
  window.plannerSocial = async () => {
    if (!ready) return null;
    await session;
    const joinInvite = async () => { const c = get(KEY + "-invite"); if (!c) return; await ask("join_circle", { invite: c }); put(KEY + "-invite", null); };
    return {
      kind: "web", id: user?.id || "",
      name: user?.user_metadata?.name || "",
      login: () => window.dispatchEvent(new Event("planner-login")),
      start(got, failed) {
        const load = async () => { const { data, error } = await sb.from("feed_cards").select("user_id,data"); if (error) throw error; got(data.map(r => ({ id: r.user_id, data: r.data })), true); };
        const again = () => { if (!document.hidden) load().catch(() => {}); };
        joinInvite().catch(() => {}).then(load).catch(failed);
        sb.channel("feed").on("postgres_changes", { event: "*", schema: "public", table: "feed_cards" }, again).subscribe();
        addEventListener("visibilitychange", again); addEventListener("online", again); setInterval(again, 60000);
      },
      async save(d) {
        const { error } = await (d ? sb.from("feed_cards").upsert({ user_id: user.id, data: d, updated_at: new Date().toISOString() }) : sb.from("feed_cards").delete().eq("user_id", user.id));
        if (error) throw error;
      },
      async invite() { const c = await ask("my_invite"); return location.origin + location.pathname + "?join=" + c; },
      async leave() { await ask("leave_circles"); }
    };
  };

  // ---------- log in and sign up ----------
  addEventListener("DOMContentLoaded", async () => {
    if (!ready) return;
    const $ = q => document.querySelector(q), box = $("#sync"), say = t => { $("#sm").textContent = t; };
    await session;
    const invited = !!get(KEY + "-invite"); let up = true;
    const show = isNew => {
      up = isNew; say(""); $("#snl").hidden = !up; $("#snm").required = up; $("#spw").autocomplete = up ? "new-password" : "current-password";
      $("#syt").textContent = up ? invited ? "Your friend invited you" : "Create your account" : "Log in";
      $("#sw").textContent = up ? "Your progress is saved to your account, on any phone or computer." : "Your progress and friends are waiting.";
      $("#sgo").textContent = up ? "Sign up" : "Log in"; $("#ssw").textContent = up ? "I have an account" : "I’m new here";
    };
    const open = () => { if (!box.open) box.showModal(); };
    $("#syncb").hidden = false; $("#syncb").textContent = member() ? "Account" : "Log in"; $("#syncb").onclick = open;
    addEventListener("planner-login", open);
    $("#sf").hidden = member(); $("#sin").hidden = !member();
    if (member()) { $("#syt").textContent = "Your account"; $("#sw").textContent = `Logged in as ${user.email}. Your progress is saved.`; }
    else { show(!get(KEY + "-known")); if (invited || !get(KEY + "-skip")) open(); }
    $("#ssw").onclick = () => show(!up);
    $("#sy").onclick = () => box.close();
    $("#sx").onclick = () => { put(KEY + "-skip", "1"); box.close(); };
    box.addEventListener("cancel", () => { if (!member()) put(KEY + "-skip", "1"); });
    $("#sf").onsubmit = async e => {
      e.preventDefault(); if ($("#sgo").disabled) return;
      const c = { email: $("#sem").value.trim(), password: $("#spw").value }; $("#sgo").disabled = true; say("One moment");
      const { data, error } = await (up ? sb.auth.signUp({ ...c, options: { data: { name: $("#snm").value.trim() } } }) : sb.auth.signInWithPassword(c)).catch(x => ({ error: x }));
      $("#sgo").disabled = false;
      if (error || !data?.session) return say(error ? error.message : "Check your email and open the link, then log in here.");
      user = data.session.user; $("#spw").value = ""; put(KEY + "-known", "1");
      try { // bring along anything planned here before logging in, without replacing what the account already has
        const mine = read(KEY), { data: have, error: bad } = await sb.from("planner_docs").select("id"); if (bad) throw bad;
        for (const id of Object.keys(mine)) if (!have.some(h => h.id === id)) await write(id, mine[id]);
        put(KEY, null); location.reload();
      } catch (x) { say("You’re logged in, but the planner saved in this browser didn’t copy to your account. It’s still here. Check your connection, then log out and in again."); $("#sin").hidden = false; }
    };
    $("#sout").onclick = async () => { await sb.auth.signOut(); put(KEY + "-" + user.id, null); put(KEY + "-cloud", null); location.reload(); };
  });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
