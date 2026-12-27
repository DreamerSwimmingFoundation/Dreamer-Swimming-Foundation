/* =====================================================================
   Dreamer Swimming Foundation — বাংলা / English switch
   The pages are written in English. When a visitor picks বাংলা, this file
   swaps the visible text for the Bengali in i18n-bn.js, remembers the choice
   on that device (localStorage "dsf_lang") and switches back without a reload.
   - Text with no Bengali entry simply stays in English.
   - Text that scripts add later (pool status, finder, notices UI) is translated
     as it appears. Names, notices and anything typed by staff are left alone.
   - English visitors download only this small file; the dictionary loads on demand.
   ===================================================================== */
(function () {
  "use strict";
  var KEY = "dsf_lang", root = document.documentElement, origLang = root.getAttribute("lang") || "en-IN";
  var lang = readLang(), dict = null, rich = null, patterns = [], loading = null;
  var listeners = [], records = [], busy = false, observer = null, ready = false;
  // folder this file was loaded from, so the dictionary is found from any page
  var BASE = document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^/?#]*([?#].*)?$/, "") : "";
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, PRE: 1, svg: 1, SVG: 1, CANVAS: 1, VIDEO: 1, IFRAME: 1 };
  var RICH_TAGS = { P: 1, LI: 1, H1: 1, H2: 1, H3: 1, H4: 1, DD: 1, DT: 1, SPAN: 1, SMALL: 1, STRONG: 1, DIV: 1, LABEL: 1, FIGCAPTION: 1, SUMMARY: 1, TD: 1, TH: 1, A: 1 };
  var ATTRS = ["aria-label", "placeholder", "title", "alt"];

  function readLang() {
    try { var v = localStorage.getItem(KEY); if (v === "bn" || v === "en") return v; } catch (e) { /* private mode */ }
    return /^bn\b/i.test(navigator.language || "") ? "bn" : "en";
  }
  function norm(s) { return String(s).replace(/\s+/g, " ").trim(); }

  // ---------- fonts: Bengali faces load only for Bengali readers ----------
  function loadFont() {
    if (document.getElementById("bnFont")) return;
    var l = document.createElement("link");
    l.id = "bnFont"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap";
    (document.head || root).appendChild(l);
  }

  // ---------- dictionary (i18n-bn.js calls DSF_I18N_BN(...)) ----------
  window.DSF_I18N_BN = function (d) { dict = d.text || {}; rich = d.rich || {}; patterns = d.patterns || []; };
  function loadDict() {
    if (dict) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (resolve) {
      var s = document.createElement("script");
      s.src = BASE + "i18n-bn.js?v=1";
      s.onload = s.onerror = function () { resolve(); };
      (document.head || root).appendChild(s);
    });
    return loading;
  }

  function lookup(en) {
    var k = norm(en);
    if (!k || !dict) return null;
    if (Object.prototype.hasOwnProperty.call(dict, k)) return dict[k];
    for (var i = 0; i < patterns.length; i++) {
      var m = k.match(patterns[i][0]);
      if (m) return patterns[i][1].apply(null, m);
    }
    return null;
  }

  // ---------- translate / restore ----------
  function skipEl(el) {
    if (SKIP[el.nodeName] || SKIP[el.tagName]) return true;
    if (el.getAttribute("translate") === "no" || el.hasAttribute("data-i18n-skip")) return true;
    if ((el.id === "app" || el.tagName === "DIALOG" || (el.classList && el.classList.contains("toast"))) && !el.hasAttribute("data-i18n-ok")) return true;   // portal screens and pop-ups: English UI, real records
    return false;
  }
  function insideSkipped(n) {
    for (var q = n; q && q !== document.body && q.nodeType === 1; q = q.parentNode) if (skipEl(q)) return true;
    return false;
  }
  function doText(n) {
    var src = n.__en != null && n.data === n.__bn ? n.__en : n.data;
    var bn = lookup(src);
    if (bn == null) { if (n.__en != null && n.data !== n.__bn) { n.__en = null; } return; }
    var lead = src.match(/^\s*/)[0], trail = src.match(/\s*$/)[0];
    if (n.__en == null || n.data !== n.__bn) { n.__en = src; records.push(n); }
    n.__bn = lead + bn + trail;
    if (n.data !== n.__bn) n.data = n.__bn;
  }
  function doAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute(a);
      if (!v) continue;
      var store = el.__enAttr || (el.__enAttr = {});
      var src = store[a] != null && v === (el.__bnAttr || {})[a] ? store[a] : v;
      var bn = lookup(src);
      if (bn == null) continue;
      if (store[a] == null || v !== (el.__bnAttr || {})[a]) { store[a] = src; records.push(el); }
      (el.__bnAttr || (el.__bnAttr = {}))[a] = bn;
      el.setAttribute(a, bn);
    }
  }
  function walk(node) {
    if (node.nodeType === 3) { if (node.parentNode && !skipEl(node.parentNode)) doText(node); return; }
    if (node.nodeType !== 1 || skipEl(node)) return;
    doAttrs(node);
    // a sentence with links or bold words inside: swap the whole element, so the Bengali word order is right
    if (rich && RICH_TAGS[node.tagName] && node.children.length) {
      var key = norm(node.__enHTML != null ? node.__enText : node.textContent);
      if (Object.prototype.hasOwnProperty.call(rich, key)) {
        if (node.__enHTML == null) { node.__enHTML = node.innerHTML; node.__enText = node.textContent; records.push(node); }
        if (node.__bnHTML !== rich[key]) { node.innerHTML = rich[key]; node.__bnHTML = rich[key]; }
        return;
      }
    }
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  function restore() {
    for (var i = records.length - 1; i >= 0; i--) {
      var n = records[i];
      if (n.nodeType === 3) { if (n.__en != null && n.data === n.__bn) n.data = n.__en; n.__en = n.__bn = null; }
      else {
        if (n.__enHTML != null) { if (n.innerHTML === n.__bnHTML) n.innerHTML = n.__enHTML; n.__enHTML = n.__bnHTML = n.__enText = null; }
        if (n.__enAttr) { for (var a in n.__enAttr) if (n.__enAttr[a] != null && n.getAttribute(a) === (n.__bnAttr || {})[a]) n.setAttribute(a, n.__enAttr[a]); n.__enAttr = n.__bnAttr = null; }
      }
    }
    records = [];
  }
  var origTitle = null;
  function apply() {
    busy = true;
    try {
      if (lang === "bn" && dict) {
        root.setAttribute("lang", "bn-IN"); root.classList.add("lang-bn");
        if (origTitle == null) origTitle = document.title;
        var t = lookup(origTitle); if (t) document.title = t;
        walk(document.body);
      } else {
        restore();
        root.setAttribute("lang", origLang); root.classList.remove("lang-bn");
        if (origTitle != null) document.title = origTitle;
      }
      syncButtons();
    } finally {
      if (observer) observer.takeRecords();
      busy = false;
    }
  }
  function watch() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(function (list) {
      if (busy || lang !== "bn" || !dict) return;
      busy = true;
      try {
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          if (m.type === "characterData") { if (m.target.data !== m.target.__bn) walk(m.target); }
          else if (m.type === "attributes") { if (m.target.nodeType === 1 && !insideSkipped(m.target)) doAttrs(m.target); }
          else for (var j = 0; j < m.addedNodes.length; j++) {
            var a = m.addedNodes[j];
            if (!insideSkipped(a.parentNode)) walk(a);
          }
        }
      } finally { observer.takeRecords(); busy = false; }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  // ---------- the switch button (added to the header and the mobile menu) ----------
  function makeButton(cls) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "lang-toggle " + cls; b.setAttribute("data-i18n-skip", "");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span class="lt-label"></span>';
    b.addEventListener("click", function () { set(lang === "bn" ? "en" : "bn"); });
    return b;
  }
  function syncButtons() {
    var list = document.querySelectorAll(".lang-toggle");
    for (var i = 0; i < list.length; i++) {
      var b = list[i], lab = b.querySelector(".lt-label");
      if (lab) { lab.textContent = lang === "bn" ? "English" : "বাংলা"; lab.setAttribute("lang", lang === "bn" ? "en" : "bn"); }
      b.setAttribute("aria-label", lang === "bn" ? "Switch to English (ইংরেজিতে দেখুন)" : "বাংলায় দেখুন (Switch to Bengali)");
      b.setAttribute("aria-pressed", lang === "bn" ? "true" : "false");
    }
  }
  function addButtons() {
    // desktop: in the header buttons; phones: next to the menu button, so it is one tap away
    var cta = document.querySelector(".nav-cta"), burger = document.getElementById("navToggle"), slot = document.querySelector("[data-lang-slot]");
    if (cta && !cta.querySelector(".lang-toggle")) cta.insertBefore(makeButton("lt-nav"), cta.firstChild);
    if (burger && !document.querySelector(".lt-bar")) burger.parentNode.insertBefore(makeButton("lt-bar"), burger);
    if (slot && !slot.querySelector(".lang-toggle")) slot.appendChild(makeButton("lt-slot"));
    // pages without a site header (none today) get a small floating switch
    if (!cta && !burger && !slot && document.body) document.body.appendChild(makeButton("lt-float"));
  }

  function reveal() { root.removeAttribute("data-lang-wait"); }
  function set(next) {
    if (next !== "bn" && next !== "en") return;
    lang = next;
    try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
    if (next === "bn") { loadFont(); loadDict().then(function () { apply(); emit(); }); }
    else { apply(); emit(); }
  }
  function emit() {
    for (var i = 0; i < listeners.length; i++) try { listeners[i](lang); } catch (e) { /* a listener's own problem */ }
    try { document.dispatchEvent(new CustomEvent("dsf:lang", { detail: { lang: lang } })); } catch (e) { /* old browsers */ }
  }

  // public API for other scripts (pool status, student portal tips)
  window.DSF_I18N = {
    lang: function () { return lang; },
    set: set,
    on: function (fn) { if (typeof fn === "function") listeners.push(fn); },
    // pick(en, bn): the text in the current language
    pick: function (en, bn) { return lang === "bn" && bn ? bn : en; },
    t: function (en) { var v = lang === "bn" ? lookup(en) : null; return v == null ? en : v; },
    refresh: function () { if (ready) apply(); }
  };

  // ---------- start ----------
  if (lang === "bn") {
    root.setAttribute("data-lang-wait", ""); root.setAttribute("lang", "bn-IN"); root.classList.add("lang-bn");
    setTimeout(reveal, 1800);                 // never leave the page hidden, even on a slow network
    loadFont(); loadDict();
  }
  function start() {
    addButtons(); watch(); ready = true;
    if (lang === "bn") loadDict().then(function () { apply(); reveal(); emit(); });
    else syncButtons();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
