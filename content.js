(() => {
  if (window.__hsLoaded) return;
  window.__hsLoaded = true;

  // ONLY solution-ish words — not submissions/discuss/examples
  const HIDE_WORDS = [
    "solution", "editorial", "most voted", "explanation",
    "intuition", "approach", "complexity", "example walkthrough",
    "answer", "hint"
  ];
  const PROTECTED = ".cm-editor, .monaco-editor, textarea, #app, #__next, main, article";

  const URL_OK = /\/problems\/|\/challenges\/|\/practice\//.test(location.pathname);

  let revealed = false;
  let targets = new Set();

  const norm = (s) => (s || "").trim().toLowerCase();
  const matchesHide = (t) => t.length > 0 && t.length <= 40 &&
    HIDE_WORDS.some((k) => t === k || t.startsWith(k));

  const isProtected = (el) =>
    el === document.body || el === document.documentElement ||
    el.id === "__next" || el.id === "app" || el.id === "root" ||
    el.querySelector(PROTECTED) !== null;

  // text that marks QUESTION content — never hide containers holding this
  const PROTECTED_TEXT = /example\s*\d|input\s*:|output\s*:|test\s?case|test\s?result|similar\s+questions|discussion|acceptance\s+rate|topics|companies|constraints|explanation\s*:/i;
  const textProtected = (el) => PROTECTED_TEXT.test(el.innerText || "");

  function tooBig(el) {
    return (el.innerText || "").length > 8000;
  }

  function addTarget(el) {
    if (!el || !el.isConnected) return;
    if (isProtected(el) || tooBig(el)) return;
    targets.add(el);
  }

  function scan() {
    if (!URL_OK || revealed) return;
    targets = new Set();

    // PASS 1: tab-like leaf elements whose text is a hide-word
    // -> hide the closest clickable/tab ancestor (the tab itself)
    document.querySelectorAll('a, button, [role="tab"], li, span, div, p').forEach((el) => {
      if (targets.size > 60) return;
      // only leaf-ish nodes: the label itself, not a wrapper
      if (el.children.length > 2) return;
      const t = norm(el.textContent);
      if (!matchesHide(t)) return;
      const clickable = el.closest('a, button, [role="tab"], li, [role="presentation"] > *') || el;
      if ((clickable.innerText || "").length < 500 && !textProtected(clickable)) {
        addTarget(clickable);
      }
    });

    // PASS 2: tabpanels labelled with hide-words
    document.querySelectorAll('[role="tabpanel"]').forEach((p) => {
      const label = norm(p.getAttribute("aria-labelledby") || "");
      const own = norm(p.textContent).slice(0, 40);
      if (matchesHide(label) || matchesHide(own)) addTarget(p);
    });

    // PASS 3: headings with hide-word text -> hide ONLY the heading
    // itself plus its immediate parent (max 1 climb, small containers)
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    let node;
    while ((node = walker.nextNode())) {
      if (targets.size > 80) break;
      if (node.children.length > 4) continue;
      if (!matchesHide(norm(node.textContent))) continue;
      const parent = node.parentElement;
      // hide parent only if it's a TINY tight wrapper with no question content
      if (parent && !isProtected(parent) && !tooBig(parent) && !textProtected(parent) &&
          (parent.innerText || "").length < 800) {
        targets.add(parent);
      } else {
        targets.add(node);
      }
      // hint widgets often put content in a sibling — hide it too if small
      const t = norm(node.textContent);
      if (t.startsWith("hint")) {
        const sib = (parent && parent.nextElementSibling) || node.nextElementSibling;
        if (sib && !isProtected(sib) && !textProtected(sib) &&
            (sib.innerText || "").length < 1500) {
          targets.add(sib);
        }
      }
    }

    // PASS 4: suspicious id/class/testid — element itself only, never ancestors
    document.querySelectorAll("[id],[class],[data-testid],[data-title]").forEach((el) => {
      if (targets.size > 100) return;
      const attrs = [el.id, el.className, el.getAttribute?.("data-testid"), el.getAttribute?.("data-title")]
        .filter(Boolean).join(" ").toLowerCase();
      if (/solution|editorial|explanation/.test(attrs) && !tooBig(el)) {
        addTarget(el);
      }
    });

    apply();
    console.log("[hide-solutions] hid", targets.size, "sections");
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

  let btn = null;

  function setState(v) {
    revealed = v;
    if (btn) {
      btn.textContent = revealed ? "Hide Solutions" : "Show Solutions";
      btn.classList.toggle("hs-off", !revealed);
    }
  }

  function toggle() {
    setState(!revealed);
    if (revealed) unhideAll();
    else scan();
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "hs-toggle") { toggle(); sendResponse({ revealed }); }
    if (msg.type === "hs-get-state") { sendResponse({ revealed, urlOk: URL_OK }); }
    return true;
  });

  function makeToggle() {
    btn = document.createElement("button");
    btn.id = "hs-toggle";
    btn.textContent = "Show Solutions";
    btn.onclick = toggle;
    (document.body || document.documentElement).appendChild(btn);
  }

  // ---- anti-paste: block paste inside the code editor on problem pages ----
  function showToast(msg) {
    let t = document.getElementById("hs-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "hs-toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("hs-toast-show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("hs-toast-show"), 2200);
  }

  document.addEventListener("paste", (e) => {
    if (!URL_OK) return;
    const target = e.target;
    if (target && target.closest &&
        target.closest(".cm-editor, .monaco-editor, textarea")) {
      e.preventDefault();
      e.stopPropagation();
      showToast("Paste disabled — solve it yourself");
    }
  }, true);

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
