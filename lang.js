/* =====================================================================
   BizFlow — dil seçimi (Azərbaycan, Rus, İngilis) bayraqlarla
   Hər iki səhifə (index.html, login.html) bu faylı istifadə edir.
   ===================================================================== */
const BizLang = (() => {
  const KEY = "simpleCrmLang";

  // Bayraqlar SVG ilə çəkilir: Windows-da emoji bayraqlar görünmür
  const FLAGS = {
    az: '<svg viewBox="0 0 60 30" aria-hidden="true"><rect width="60" height="10" fill="#00B5E2"/><rect y="10" width="60" height="10" fill="#EF3340"/><rect y="20" width="60" height="10" fill="#509E2F"/><circle cx="28.6" cy="15" r="4.5" fill="#fff"/><circle cx="29.75" cy="15" r="3.75" fill="#EF3340"/><polygon fill="#fff" points="33.30,12.65 32.92,14.08 31.64,13.34 32.38,14.62 30.95,15.00 32.38,15.38 31.64,16.66 32.92,15.92 33.30,17.35 33.68,15.92 34.96,16.66 34.22,15.38 35.65,15.00 34.22,14.62 34.96,13.34 33.68,14.08"/></svg>',
    ru: '<svg viewBox="0 0 9 6" aria-hidden="true"><rect width="9" height="2" fill="#fff"/><rect y="2" width="9" height="2" fill="#0039A6"/><rect y="4" width="9" height="2" fill="#D52B1E"/></svg>',
    en: '<svg viewBox="0 0 60 30" aria-hidden="true"><clipPath id="ukc"><path d="M0,0v30h60V0z"/></clipPath><clipPath id="ukd"><path d="M30,15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#ukc)"><path d="M0,0v30h60V0z" fill="#012169"/><path d="M0,0 60,30M60,0 0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 60,30M60,0 0,30" clip-path="url(#ukd)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></g></svg>'
  };
  const LANGS = [
    { code: "az", label: "Azərbaycanca", short: "AZ" },
    { code: "ru", label: "Русский",      short: "RU" },
    { code: "en", label: "English",      short: "EN" }
  ];

  function load() {
    try { const l = localStorage.getItem(KEY); if (LANGS.some(x => x.code === l)) return l; } catch (e) {}
    return "az";
  }
  function save(code) { try { localStorage.setItem(KEY, code); } catch (e) {} }

  const CSS = `
  .lang-pick { position: relative; }
  .lang-pick .lang-btn { display: inline-flex; align-items: center; gap: 8px; }
  .lang-pick .lang-btn .chev { width: 14px; height: 14px; color: var(--muted, #7a8899); transition: transform .15s; }
  .lang-pick.open .lang-btn .chev { transform: rotate(180deg); }
  .lang-flag { width: 22px; height: 15px; border-radius: 3px; overflow: hidden; flex-shrink: 0;
    box-shadow: 0 0 0 1px rgba(0,0,0,.08); display: inline-flex; }
  .lang-flag svg { width: 100%; height: 100%; display: block; }
  .lang-menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 300; min-width: 180px;
    background: #fff; border: 1px solid var(--border, #e1e7ef); border-radius: 10px; padding: 6px;
    box-shadow: 0 10px 28px rgba(30,45,65,.12); list-style: none; margin: 0; }
  .lang-menu[hidden] { display: none; }
  .lang-menu button { width: 100%; display: flex; align-items: center; gap: 10px; padding: 8px 10px;
    border: none; background: none; border-radius: 7px; font: inherit; font-size: 14px; cursor: pointer;
    color: var(--text, #2f3b4a); text-align: left; }
  .lang-menu button:hover, .lang-menu button:focus-visible { background: var(--accent-soft, #e3effa); outline: none; }
  .lang-menu button.on { font-weight: 600; color: var(--accent-dark, #3f80bd); }
  .lang-menu .tick { margin-left: auto; width: 14px; height: 14px; }`;

  // Seçimi qutuya yerləşdir; dil dəyişəndə onChange(code) çağırılır
  function mount(container, current, onChange) {
    if (!document.getElementById("bizlang-css")) {
      const st = document.createElement("style"); st.id = "bizlang-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    container.classList.add("lang-pick");
    container.innerHTML = `
      <button type="button" class="btn lang-btn" aria-haspopup="listbox" aria-expanded="false">
        <span class="lang-flag"></span><span class="lang-code"></span>
        <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <ul class="lang-menu" role="listbox" hidden>
        ${LANGS.map(l => `<li><button type="button" role="option" data-lang="${l.code}">
          <span class="lang-flag">${FLAGS[l.code]}</span><span>${l.label}</span>
          <svg class="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12 5 5 9-10"/></svg>
        </button></li>`).join("")}
      </ul>`;
    const btn = container.querySelector(".lang-btn");
    const menu = container.querySelector(".lang-menu");
    let code = current;

    function set(c) {
      code = c;
      const l = LANGS.find(x => x.code === c) || LANGS[0];
      btn.querySelector(".lang-flag").innerHTML = FLAGS[l.code];
      btn.querySelector(".lang-code").textContent = l.short;
      btn.title = l.label;
      menu.querySelectorAll("[data-lang]").forEach(b => {
        const on = b.dataset.lang === l.code;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", on);
        b.querySelector(".tick").style.visibility = on ? "visible" : "hidden";
      });
    }
    function open(v) {
      menu.hidden = !v;
      container.classList.toggle("open", v);
      btn.setAttribute("aria-expanded", v);
      if (v) (menu.querySelector(".on") || menu.querySelector("button")).focus();
    }
    btn.addEventListener("click", () => open(menu.hidden));
    menu.addEventListener("click", e => {
      const b = e.target.closest("[data-lang]");
      if (!b) return;
      open(false);
      btn.focus();
      if (b.dataset.lang !== code) { set(b.dataset.lang); save(code); onChange(code); }
    });
    document.addEventListener("click", e => { if (!container.contains(e.target)) open(false); });
    container.addEventListener("keydown", e => {
      if (e.key === "Escape" && !menu.hidden) { open(false); btn.focus(); e.stopPropagation(); }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !menu.hidden) {
        const items = [...menu.querySelectorAll("button")];
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
        e.preventDefault();
      }
    });
    set(code);
    return { set };
  }

  return { load, save, mount, LANGS };
})();
