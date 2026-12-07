/* IngNaMap · 잉나맵 — connection to Supabase (sign-in, shared data, AI).
   The app talks to three small objects made here:
     DB   – documents stored in the `docs` table (see supabase/schema.sql)
     USER – the signed-in person
     AI   – calls the `ai` Edge Function
   Without config.js values every one of them is null and the app keeps data on the device. */
const Backend = (() => {
  const CFG = window.OFFMAP_CONFIG || {};
  let sb = null, user = null;
  const PUBLIC = ["reviews", "helpful", "saves", "names"];

  /* "reviews/<uid>" -> {col:"reviews", id:"<uid>"};  "data/users/<uid>/state" -> {col:"state", id:"<uid>"} */
  function parse(path) {
    const p = path.split("/");
    if (p[0] === "data" && p[1] === "users") return { col: p[3] || "state", id: p[2] };
    return { col: p[0], id: p[1] };
  }
  function docRef(path) {
    const { col, id } = parse(path);
    return {
      async get() {
        const { data, error } = await sb.from("docs").select("data").eq("collection", col).eq("id", id).maybeSingle();
        if (error) throw error;
        return { id, exists: !!data, data: () => (data ? data.data : undefined) };
      },
      async set(body) {
        const { error } = await sb.from("docs").upsert({ collection: col, id, owner: user.id, data: body, updated_at: new Date().toISOString() });
        if (error) throw error;
      }
    };
  }
  function collection(path) {
    return {
      doc: (id) => docRef(path + "/" + id),
      onSnapshot(next, fail) {
        let alive = true, busy = false;
        const pull = async () => {
          if (!alive || busy) return; busy = true;
          try {
            const { data, error } = await sb.from("docs").select("id,data").eq("collection", path).limit(5000);
            if (error) throw error;
            if (alive) next({ docs: (data || []).map((r) => ({ id: r.id, data: () => r.data })), metadata: { fromCache: false } });
          } catch (e) { if (fail) fail(e); }
          busy = false;
        };
        pull();
        const ch = sb.channel("docs-" + path + "-" + Math.random().toString(36).slice(2))
          .on("postgres_changes", { event: "*", schema: "public", table: "docs", filter: "collection=eq." + path }, pull)
          .subscribe();
        const iv = setInterval(pull, 60000);
        return () => { alive = false; clearInterval(iv); sb.removeChannel(ch); };
      }
    };
  }
  const DB = { doc: docRef, collection };

  const USER = {
    id: async () => (user ? user.id : null),
    me: async () => ({ name: (user && (user.user_metadata.full_name || user.user_metadata.name || (user.email || "").split("@")[0])) || "" }),
    async profiles(ids) {
      const { data } = await sb.from("docs").select("id,data").eq("collection", "names").in("id", ids);
      const out = {};
      for (const r of data || []) out[r.id] = { name: String((r.data && r.data.name) || "") };
      return out;
    }
  };

  async function AI(prompt, opts) {
    const { data, error } = await sb.functions.invoke(CFG.AI_FUNCTION, { body: { prompt } });
    if (error) throw error;
    const text = String((data && data.text) || "");
    if (opts && opts.onText) opts.onText({ text, delta: text });
    return { text, truncated: false };
  }
  AI.json = async (prompt) => {
    const r = await AI(prompt + "\nReturn JSON only, no code fences.");
    const m = r.text.match(/\{[\s\S]*\}/);
    return JSON.parse(m ? m[0] : "{}");
  };

  return {
    configured: !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY),
    async init() {
      if (!this.configured || !window.supabase) return { DB: null, USER: null, AI: null };
      sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
      const { data } = await sb.auth.getSession();
      user = data.session ? data.session.user : null;
      sb.auth.onAuthStateChange((_e, session) => {
        const next = session ? session.user : null;
        if ((next && next.id) !== (user && user.id)) location.reload();
      });
      if (user) {
        const me = await USER.me();
        docRef("names/" + user.id).set({ name: me.name }).catch(() => {});
      }
      return { DB: user ? DB : null, USER: user ? USER : null, AI: user && CFG.AI_FUNCTION ? AI : null, PUBLIC_DB: DB };
    },
    signIn() {
      return sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + location.pathname } });
    },
    async signOut() { await sb.auth.signOut(); location.reload(); }
  };
})();
