(() => {
  if (window.__hsLoaded) return;
  window.__hsLoaded = true;

  const KEYWORDS = [
    "solution", "editorial", "most voted", "explanation", "intuition",
    "approach", "complexity", "example walkthrough", "discuss",
    "submissions", "hint", "similar questions"
  ];
  // never hide these or anything containing them
  const PROTECTED = ".monaco-editor, .cm-editor, textarea, #app, #__next, main, article";

  const URL_OK = /\/problems\/|\/challenges\/|\/practice\//.test(location.pathname);

  let revealed = false; // user clicked "Show Solutions"
  let targets = new Set();

  const norm = (s) => (s || "").trim().toLowerCase();

  const isProtected = (el) =>
    el.closest(PROTECTED) === el || el.querySelector(PROTECTED);

  function isKeywordText(el) {
    const t = norm(el.textContent);
    if (!t || t.length > 60) return false;
    return KEYWORDS.some((k) => t === k || t.startsWith(k));
  }

  function attrMatch(el) {
    const attrs = [el.id, el.className, el.getAttribute?.("data-testid"), el.getAttribute?.("data-title")]
      .filter(Boolean).join(" ").toLowerCase();
    return /solution|editorial|discuss|submission|answer|explanation/.test(attrs);
  }

  // climb at most 3 levels, bail if container is too big or protected
  function pickContainer(start) {
    let el = start;
    for (let i = 0; i < 3 && el && el !== document.body; i++) {
      el = el.parentElement;
      if (!el || el === document.body || el === document.documentElement) return null;
      if (/^(MAIN|BODY|HTML)$/.test(el.tagName)) return null;
      if (el.id === "__next" || el.id === "app" || el.id === "root") return null;
      const textLen = (el.innerText || "").length;
      if (textLen > 12000) return null;
      if (isProtected(el)) return null;
      const role = el.getAttribute?.("role");
      const cls = (el.className || "").toString().toLowerCase();
      const tag = el.tagName;
      if (role === "tabpanel" || /^(SECTION|ASIDE|DETAILS)$/.test(tag) ||
          /section|panel|tab-/.test(cls)) {
        return el;
      }
    }
    // fallback: hide just the element's parent (the heading's wrapper)
    const p = start.parentElement;
    if (p && p !== document.body && (p.innerText || "").length < 12000 && !isProtected(p)) {
      return p;
    }
    return null;
  }

  function addTarget(el) {
    if (!el || el === document.body || el === document.documentElement) return;
    if (isProtected(el)) return;
    const textLen = (el.innerText || "").length;
    if (textLen > 20000) return;
    targets.add(el);
  }

  function scan() {
    if (!URL_OK || revealed) return;
    targets = new Set();

    // 1) tab buttons / links whose text is exactly a keyword -> hide the tab itself
    document.querySelectorAll('a, button, [role="tab"], li, span, div').forEach((el) => {
      if (targets.size > 60) return;
      const t = norm(el.textContent);
      if (t.length > 40 || t.length === 0) return;
      if (!KEYWORDS.some((k) => t === k || t.startsWith(k))) return;
      // only small leaf-ish elements (the tab label), not big containers
      if (el.children.length > 3) return;
      const tab = el.closest('a, button, [role="tab"], li, [role="tablist"] > *') || el;
      addTarget(tab);
    });

    // 2) role=tabpanel panels labelled with keywords
    document.querySelectorAll('[role="tabpanel"]').forEach((p) => {
      const label = norm(p.getAttribute("aria-labelledby")) || "";
      if (KEYWORDS.some((k) => label.includes(k))) addTarget(p);
    });

    // 3) headings with keyword text -> climb to section container
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    let node;
    while ((node = walker.nextNode())) {
      if (targets.size > 80) break;
      if (isKeywordText(node) && node.children.length <= 4) {
        const c = pickContainer(node);
        if (c) addTarget(c);
      }
    }

    // 4) suspicious id/class/data-testid
    document.querySelectorAll("[id],[class],[data-testid],[data-title]").forEach((el) => {
      if (targets.size > 100) return;
      if (attrMatch(el) && (el.innerText || "").length < 20000) {
        const c = pickContainer(el);
        if (c) addTarget(c); else addTarget(el);
      }
    });

    apply();
  }

  function apply() {
    targets.forEach((el) => {
      if (el && el.isConnected) el.classList.add("hs-hidden");
    });
  }

  function unhideAll() {
    targets.forEach((el) => el && el.classList.remove("hs-hidden"));
    document.querySelectorAll(".hs-hidden").forEach((el) => el.classList.remove("hs-hidden"));
  }

  function makeToggle() {
    const btn = document.createElement("button");
    btn.id = "hs-toggle";
    btn.textContent = "Show Solutions";
    btn.onclick = () => {
      revealed = !revealed;
      btn.textContent = revealed ? "Hide Solutions" : "Show Solutions";
      btn.classList.toggle("hs-off", !revealed);
      if (revealed) unhideAll();
      else { scan(); }
    };
    (document.body || document.documentElement).appendChild(btn);
  }

  function init() {
    makeToggle();
    scan();
    setInterval(scan, 3000);
    new MutationObserver(() => { if (!revealed) scan(); })
      .observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
