/* =====================================================================
   Sadə CRM — Supabase ilə əlaqə (kənar kitabxana yoxdur)

   QURAŞDIRMA: Supabase → Project Settings → API (Data API) bölməsindən
   "Project URL" və "anon public" açarını aşağıya yazın.
   anon açarı brauzer üçün nəzərdə tutulub, onu paylaşmaq təhlükəsizdir.
   "service_role" açarını HEÇ VAXT bura yazmayın.
   ===================================================================== */
const SUPABASE_URL = "https://ojvuuzkrvbpvzhuksxms.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_PndQ0M_QXtZaXMDmGJ26dg_mEVsdoDd";

const CrmApi = (() => {
  const SESSION_KEY = "simpleCrmAuth";
  const base = SUPABASE_URL.replace(/\/+$/, "");

  const isConfigured = () =>
    /^https:\/\/.+/.test(base) && !base.includes("YOUR-PROJECT-ID") &&
    SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith("YOUR-");

  // ---------- Sessiya ----------
  function readSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function writeSession(s, remember) {
    try {
      const persistent = remember ?? !!localStorage.getItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (s) (persistent ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(s));
    } catch (e) { /* yaddaş bağlıdır */ }
  }
  function toSession(data) {
    return {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
      user: data.user ? { id: data.user.id, email: data.user.email,
        full_name: (data.user.user_metadata || {}).full_name || "" } : null
    };
  }

  // ---------- Ümumi sorğu ----------
  class ApiError extends Error {
    constructor(message, status, code) { super(message); this.status = status; this.code = code; }
  }
  async function request(path, { method = "GET", body, token, headers = {} } = {}) {
    if (!isConfigured()) throw new ApiError("not_configured", 0, "not_configured");
    let res;
    try {
      res = await fetch(base + path, {
        method,
        headers: {
          apikey: SUPABASE_ANON_KEY,
          // İstifadəçi tokeni yalnız daxil olduqdan sonra göndərilir (yeni "publishable" açarlarla da uyğundur)
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...headers
        },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new ApiError("network", 0, "network");
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!res.ok) {
      const msg = (data && (data.error_description || data.msg || data.message || data.error)) || res.statusText;
      const code = (data && (data.error_code || data.code || data.error)) || String(res.status);
      // Serverdə artıq olmayan və ya etibarsız sessiya: yerli sessiyanı sil, giriş səhifəsinə yönləndirilsin
      if (token && /^(session_not_found|bad_jwt|refresh_token_not_found|user_not_found)$/.test(String(code))) {
        writeSession(null);
        throw new ApiError("no_session", 401, "no_session");
      }
      throw new ApiError(String(msg), res.status, String(code));
    }
    return data;
  }

  // ---------- Giriş / qeydiyyat ----------
  async function signUp(email, password, fullName, redirectTo) {
    const q = redirectTo ? "?redirect_to=" + encodeURIComponent(redirectTo) : "";
    const data = await request("/auth/v1/signup" + q, {
      method: "POST", body: { email, password, data: { full_name: fullName } }
    });
    // E-poçt təsdiqi açıqdırsa sessiya qaytarılmır
    if (data && data.access_token) { writeSession(toSession(data), true); return { confirmed: true }; }
    return { confirmed: false };
  }

  async function signIn(email, password, remember) {
    const data = await request("/auth/v1/token?grant_type=password", {
      method: "POST", body: { email, password }
    });
    writeSession(toSession(data), remember);
    return readSession();
  }

  async function refresh() {
    const s = readSession();
    if (!s || !s.refresh_token) return null;
    try {
      const data = await request("/auth/v1/token?grant_type=refresh_token", {
        method: "POST", body: { refresh_token: s.refresh_token }
      });
      writeSession(toSession(data));
      return readSession();
    } catch (e) {
      if (e.code !== "network") writeSession(null);
      throw e;
    }
  }

  // Etibarlı token qaytarır (lazım olsa yeniləyir)
  async function validToken() {
    let s = readSession();
    if (!s) return null;
    if (!s.expires_at || s.expires_at - 60 < Date.now() / 1000) {
      try { s = await refresh(); }
      catch (e) {
        if (e.code === "network") throw e;
        s = null;   // yenilənmə rədd edildi: sessiya artıq etibarsızdır
      }
    }
    return s ? s.access_token : null;
  }

  async function signOut() {
    const s = readSession();
    writeSession(null);
    if (s && s.access_token) {
      try { await request("/auth/v1/logout", { method: "POST", token: s.access_token }); } catch (e) {}
    }
  }

  // Təsdiq məktubunu yenidən göndər (hesab yaradılıb, amma təsdiqlənməyib)
  async function resendConfirmation(email, redirectTo) {
    const q = redirectTo ? "?redirect_to=" + encodeURIComponent(redirectTo) : "";
    await request("/auth/v1/resend" + q, {
      method: "POST",
      body: { type: "signup", email }
    });
  }

  async function sendReset(email, redirectTo) {
    const q = redirectTo ? "?redirect_to=" + encodeURIComponent(redirectTo) : "";
    await request("/auth/v1/recover" + q, { method: "POST", body: { email } });
  }

  // E-poçtdakı linkdən gələn tokenlərlə sessiya qur (#access_token=... )
  function sessionFromUrlHash(hash) {
    const p = new URLSearchParams(String(hash || "").replace(/^#/, ""));
    if (p.get("error") || p.get("error_description")) {
      return { error: p.get("error_description") || p.get("error"), type: p.get("type") };
    }
    const access_token = p.get("access_token");
    if (!access_token) return null;
    const s = {
      access_token,
      refresh_token: p.get("refresh_token"),
      expires_at: Number(p.get("expires_at")) || Math.floor(Date.now() / 1000) + Number(p.get("expires_in") || 3600),
      user: null
    };
    writeSession(s, false);
    return { type: p.get("type"), session: s };
  }

  async function updatePassword(password) {
    const token = await validToken();
    await request("/auth/v1/user", { method: "PUT", token, body: { password } });
  }

  // ---------- Məlumat (REST) ----------
  async function rest(path, opts = {}) {
    let token = await validToken();
    if (!token) throw new ApiError("no_session", 401, "no_session");
    try {
      return await request("/rest/v1/" + path, { ...opts, token });
    } catch (e) {
      if (e.status === 401) {
        const s = await refresh().catch(() => null);
        if (s) return request("/rest/v1/" + path, { ...opts, token: s.access_token });
        throw new ApiError("no_session", 401, "no_session");
      }
      throw e;
    }
  }
  const ret = { Prefer: "return=representation" };

  const db = {
    me: async () => {
      const token = await validToken();
      if (!token) return null;
      const u = await request("/auth/v1/user", { token });
      const rows = await rest(`profiles?select=id,email,full_name,role&id=eq.${encodeURIComponent(u.id)}`);
      return rows[0] || { id: u.id, email: u.email, full_name: "", role: "user" };
    },
    listCustomers: () =>
      rest("customers?select=*,owner:profiles(email,full_name)&order=created_at.asc"),
    addCustomer: (c) => rest("customers?select=*,owner:profiles(email,full_name)", { method: "POST", body: c, headers: ret }).then(r => r[0]),
    addCustomers: (list) => rest("customers?select=*,owner:profiles(email,full_name)", { method: "POST", body: list, headers: ret }),
    updateCustomer: (id, patch) =>
      rest(`customers?id=eq.${encodeURIComponent(id)}&select=*,owner:profiles(email,full_name)`, { method: "PATCH", body: patch, headers: ret }).then(r => r[0]),
    deleteCustomer: (id) => rest(`customers?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" }),

    listExpenses: () =>
      rest("expenses?select=*,owner:profiles(email,full_name)&order=expense_date.desc.nullslast"),
    addExpense: (e) => rest("expenses?select=*,owner:profiles(email,full_name)", { method: "POST", body: e, headers: ret }).then(r => r[0]),
    addExpenses: (list) => rest("expenses?select=*,owner:profiles(email,full_name)", { method: "POST", body: list, headers: ret }),
    updateExpense: (id, patch) =>
      rest(`expenses?id=eq.${encodeURIComponent(id)}&select=*,owner:profiles(email,full_name)`, { method: "PATCH", body: patch, headers: ret }).then(r => r[0]),
    deleteExpense: (id) => rest(`expenses?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" })
  };

  return {
    isConfigured, readSession, signUp, signIn, signOut, sendReset, resendConfirmation,
    sessionFromUrlHash, updatePassword, validToken, db, ApiError
  };
})();
