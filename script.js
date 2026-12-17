/* Repeatless: small, dependency-free site behaviour.
 *
 * ── EDIT THESE BEFORE LAUNCH ─────────────────────────────────────────────
 * bookingUrl: your Calendly / Cal.com link for the free 15-minute chat.
 *             Leave "" and every "Book" button scrolls to the contact form.
 * The form endpoint lives on the <form action="..."> in index.html.
 *
 * ── fused-render app copy ────────────────────────────────────────────────
 * Copied from ~/Documents/repeatless/site/script.js. Inside fused-render every
 * piece of view state lives in the page URL through fused.params, so a copied
 * link reopens the page exactly as it was:
 *   section  who|offers|how|promises|faq|contact|accessibility   (absent = top of page)
 *   demo     hand|auto                             (absent = autoplay loop)
 *   ex       orders|invoices|clients               (absent = cycle through all)
 *   faq      open FAQ items, 0-based, e.g. "0,3"
 *   menu     "1" while the mobile menu is open
 *   theme    dark                                  (absent = light)
 *   accent   pink|sky|orange|violet                (absent = yellow)
 *   dock     "1" while the Make-it-yours panel is open
 *   name, email, task   contact-form drafts
 *   legal    open policies, e.g. "privacy,terms"
 * Controls write params; fused.params.onChange -> draw() is the single path
 * that changes the page. Outside fused-render the same code keeps the state
 * in a local object, so the file still works as a plain static site.
 */
const CONFIG = {
  bookingUrl: "", // PLACEHOLDER e.g. "https://calendly.com/YOUR_HANDLE/15min"
};

(function () {
  "use strict";

  // ── Preview gate (/apps cards, hovers): static page, no timers, no writes ─
  function isPreview() {
    if (new URLSearchParams(location.search).get("_preview") === "1") return true;
    try {
      let w = window;
      while (w.parent && w.parent !== w) {
        w = w.parent;
        if (new URLSearchParams(w.location.search).get("_preview") === "1") return true;
      }
    } catch (e) { /* cross-origin ancestor: the climb ends here */ }
    return false;
  }
  const PREVIEW = isPreview();
  if (PREVIEW) document.documentElement.classList.add("is-preview");

  // ── State: URL params under fused-render, a local object elsewhere ─────
  const P = window.fused && window.fused.params ? window.fused.params : null;
  const IN_FUSED = !!P;
  const local = {};
  // Outside fused-render the look is remembered per browser (best effort).
  const KEEP = ["theme", "accent"];
  if (!P) {
    try { KEEP.forEach((k) => { const v = localStorage.getItem("rl_" + k); if (v) local[k] = v; }); }
    catch (e) { /* storage blocked: the look just resets on reload */ }
  }
  const read = (k) => {
    // In preview the URL is read-only: local clicks shadow it, never write it.
    const v = P && !(PREVIEW && k in local) ? P.get(k) : local[k];
    return v == null || v === "" ? null : String(v);
  };
  const write = (k, v, replace) => {
    const val = v == null || v === "" ? null : String(v);
    if (read(k) === val) return;
    if (P && !PREVIEW) {
      try { P.set(k, val, replace ? { history: "replace" } : undefined); }
      catch (err) { console.warn("[repeatless] could not save", k, err); }
    } else {
      if (val === null) delete local[k]; else local[k] = val;
      if (!P && KEEP.includes(k)) {
        try { if (val === null) localStorage.removeItem("rl_" + k); else localStorage.setItem("rl_" + k, val); }
        catch (e) { /* ignore */ }
      }
      draw();
    }
  };
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) { /* ignore */ }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── Booking links ──────────────────────────────────────────────────────
  const booking = (CONFIG.bookingUrl || "").trim();
  document.querySelectorAll("[data-book]").forEach((a) => {
    if (booking) {
      a.href = booking;
      a.target = "_blank";
      a.rel = "noopener";
    } else if (a.hasAttribute("data-book-only")) {
      // "Book a time directly" makes no sense without a booking page.
      const li = a.closest("li");
      if (li) li.remove();
    }
  });

  document.querySelectorAll('a[target="_blank"]').forEach((a) => {
    if (!a.querySelector(".sr")) {
      const n = document.createElement("span");
      n.className = "sr";
      n.textContent = " (opens in a new tab)";
      a.appendChild(n);
    }
  });

  // ── Sections: which one is in view <-> ?section= ─────────────────────────
  const SECTION_IDS = ["top", "who", "offers", "how", "promises", "faq", "contact", "accessibility",
    "legal", "privacy", "terms", "refunds", "cookies"];
  const POLICIES = ["privacy", "terms", "refunds", "cookies"];
  // A plain link like repeatless.co/#privacy (no fused params on the live site).
  const hash = location.hash.slice(1);
  if (!P && SECTION_IDS.includes(hash)) {
    local.section = hash;
    if (POLICIES.includes(hash)) local.legal = hash;
  }
  const sections = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);
  const header = document.querySelector("[data-header]");
  const normSection = (v) => (v && SECTION_IDS.includes(v) ? v : "top");

  function sectionInView() {
    const doc = document.documentElement;
    if (window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
      return sections[sections.length - 1].id;
    }
    const line = (header ? header.offsetHeight : 0) + window.innerHeight * 0.25;
    let cur = sections[0].id;
    for (const s of sections) if (s.getBoundingClientRect().top <= line) cur = s.id;
    return cur;
  }
  function scrollToSection(id, smooth) {
    const behavior = smooth && !reduce ? "smooth" : "instant";
    if (id === "top") { window.scrollTo({ top: 0, behavior }); return; }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior, block: "start" });
  }

  let sectionApplied; // last ?section= value draw() acted on
  function markCurrent(id) {
    document.querySelectorAll('.nav a[href^="#"], .foot-nav a[href^="#"]').forEach((a) => {
      if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  function applySection(smooth) {
    markCurrent(normSection(read("section")));
    const want = normSection(read("section"));
    if (want === sectionApplied) return;
    sectionApplied = want;
    if (want !== sectionInView()) scrollToSection(want, smooth);
  }

  // Scrolling by hand records the section once the page settles.
  let scrollTimer = 0;
  window.addEventListener("scroll", () => {
    if (PREVIEW) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const id = sectionInView();
      sectionApplied = id;
      write("section", id === "top" ? null : id, true);
    }, 250);
  }, { passive: true });

  // In-page links (#who, #contact, skip link…) go through the param instead of
  // the frame's own #hash, so the shell URL carries where you are.
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    const sec = SECTION_IDS.includes(id) ? id : normSection(target.closest("section") && target.closest("section").id);
    if (POLICIES.includes(id)) {
      const open = (read("legal") || "").split(",").filter(Boolean);
      if (!open.includes(id)) write("legal", open.concat(id).join(","));
      target.querySelector("summary").focus({ preventScroll: true });
    }
    if (id === "main") {
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
    if (normSection(read("section")) === sec) scrollToSection(sec, true);
    else write("section", sec === "top" ? null : sec);
  });

  // ── Mobile menu <-> ?menu=1 ───────────────────────────────────────────
  const menuBtn = document.querySelector("[data-menu]");
  const nav = document.getElementById("site-nav");
  function applyMenu() {
    if (!menuBtn || !nav) return;
    const open = read("menu") === "1";
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  }
  if (menuBtn && nav) {
    const close = (refocus) => { write("menu", null); if (refocus === true) menuBtn.focus(); };
    menuBtn.addEventListener("click", () => write("menu", read("menu") === "1" ? null : "1"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && read("menu") === "1") close(true); });
  }

  // ── Footer year ────────────────────────────────────────────────────────
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  // ── Hero demo: the same four steps, by hand vs. with Repeatless <-> ?demo= ─
  // Examples the demo cycles through. Each needs exactly four steps; "via" is
  // what does the step once Repeatless runs it. The first one matches the
  // markup in index.html (what shows before the script runs).
  const EXAMPLES = [
    {
      id: "orders", title: "Order intake",
      steps: [
        ["Open the new order email", "Your inbox"],
        ["Copy name, items and total", "AI step"],
        ["Paste a row into the sheet", "Your spreadsheet"],
        ['Send the "got it, thanks" reply', "Your inbox"],
      ],
      hand: "<strong>6 min</strong> &times; 40 orders a week, by hand",
      auto: "<strong>0 min</strong> &middot; runs on its own, every order",
    },
    {
      id: "invoices", title: "Invoice follow-up",
      steps: [
        ["Find the invoices past their due date", "Your accounting app"],
        ["Look up who to remind", "Your contacts"],
        ["Write a friendly nudge for each one", "AI step"],
        ["Note when to check again", "Your calendar"],
      ],
      hand: "<strong>45 min</strong> every Friday, by hand",
      auto: "<strong>0 min</strong> &middot; reminders go out on schedule",
    },
    {
      id: "clients", title: "New client setup",
      steps: [
        ["Copy details from the booking form", "Your booking app"],
        ["Add the client to your contacts", "Your CRM"],
        ["Make their shared folder", "Your files"],
        ["Send the welcome email and next steps", "Your inbox"],
      ],
      hand: "<strong>25 min</strong> for every new client, by hand",
      auto: "<strong>0 min</strong> &middot; set up before your first call",
    },
  ];
  const exById = (id) => EXAMPLES.find((x) => x.id === id) || null;

  const demo = document.querySelector("[data-demo]");
  let applyDemo = () => {};
  if (demo) {
    const steps = [...demo.querySelectorAll(".flow li")];
    const buttons = [...demo.querySelectorAll("[data-mode]")];
    const rec = demo.querySelector("[data-rec]");
    const flow = demo.querySelector("[data-flow]");
    const titleEl = demo.querySelector(".win-title");
    const cap = demo.querySelector("#demo-cap");
    const meterHand = demo.querySelector("[data-meter-hand]");
    const meterAuto = demo.querySelector("[data-meter-auto]");
    const dotsWrap = demo.querySelector(".ex-dots");
    const exNum = demo.querySelector("[data-ex-num]");
    const exTotal = demo.querySelector("[data-ex-total]");
    let timers = [];
    let current = EXAMPLES[0];

    // One dot per example; clicking pins that example in ?ex=.
    const dots = EXAMPLES.map((x) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show " + x.title);
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => {
        if (read("ex") === x.id) { if (read("demo") !== "auto") playHand(false); }
        else write("ex", x.id);
      });
      if (dotsWrap) dotsWrap.appendChild(b);
      return b;
    });
    if (exTotal) exTotal.textContent = String(EXAMPLES.length);

    const showExample = (x) => {
      current = x;
      if (titleEl) titleEl.textContent = x.title;
      if (flow) flow.setAttribute("aria-label", x.title + " steps");
      if (cap) cap.textContent = "Example: a " + x.title.toLowerCase() + " task done by hand, then run automatically by Repeatless. Use the buttons to switch views, pick another example, or pause the animation.";
      steps.forEach((li, i) => {
        const [text, via] = x.steps[i] || ["", ""];
        const spans = li.querySelectorAll(".step > span");
        if (spans[0]) spans[0].textContent = via;
        if (spans[1]) spans[1].textContent = text;
      });
      if (meterHand) meterHand.innerHTML = x.hand;
      if (meterAuto) meterAuto.innerHTML = x.auto;
      const n = EXAMPLES.indexOf(x);
      if (exNum) exNum.textContent = String(n + 1);
      dots.forEach((d, i) => d.setAttribute("aria-pressed", String(i === n)));
    };
    showExample(current);

    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const setMode = (mode) => {
      clear();
      demo.dataset.state = mode;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
      if (rec) rec.textContent = mode === "auto" ? "Runs itself" : "Recorded once";
      steps.forEach((s) => s.classList.toggle("done", mode === "auto"));
      labelSteps();
    };
    const labelSteps = () => steps.forEach((s) => {
      const l = s.querySelector("[data-done-label]");
      if (l) l.textContent = s.classList.contains("done") ? "Done: " : "To do: ";
    });
    const pauseBtn = demo.querySelector("[data-pause]");
    let paused = false;
    let frozen = []; // CSS transitions held mid-flight while paused
    // Apply a class change without letting the CSS transitions animate it.
    // Pausing must look like a freeze, not like a new animation starting.
    const noTransition = (fn) => {
      const root = document.documentElement;
      root.classList.add("no-anim");
      fn();
      void root.offsetWidth; // force a reflow so the change lands un-transitioned
      requestAnimationFrame(() => root.classList.remove("no-anim"));
    };
    // loop = untouched autoplay: by hand, then with Repeatless, then again.
    // With no ?ex= pinned, each lap moves on to the next example.
    const playHand = (loop) => {
      setMode("hand");
      if (reduce) return;
      steps.forEach((s, i) => timers.push(setTimeout(() => { s.classList.add("done"); labelSteps(); }, 700 + i * 750)));
      if (loop) timers.push(setTimeout(() => {
        setMode("auto");
        timers.push(setTimeout(() => {
          if (!exById(read("ex"))) showExample(EXAMPLES[(EXAMPLES.indexOf(current) + 1) % EXAMPLES.length]);
          playHand(true);
        }, 4200));
      }, 700 + steps.length * 750 + 900));
    };

    let demoApplied; // last ?demo= + ?ex= the view acted on
    applyDemo = () => {
      const raw = read("demo");
      const want = raw === "hand" || raw === "auto" ? raw : null;
      const pinned = exById(read("ex"));
      const key = (want || "") + "|" + (pinned ? pinned.id : "");
      if (key === demoApplied) return;
      demoApplied = key;
      if (paused) return;
      if (pinned) showExample(pinned);
      if (PREVIEW) { setMode(want || "auto"); return; }
      if (want === "auto") setMode("auto");
      else if (want === "hand") playHand(false);
      else if (reduce) setMode("auto");
      else playHand(true);
    };

    // WCAG 2.2.2: autoplay that runs past 5 s needs a pause control.
    if (pauseBtn) {
      if (reduce) pauseBtn.hidden = true;
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        document.documentElement.classList.toggle("anim-paused", paused);
        pauseBtn.textContent = paused ? "Play animation" : "Pause animation";
        // Freeze exactly where it is: stop the timers AND hold any CSS
        // transition that is mid-flight (tick/row fades), so nothing keeps
        // moving after the click. The wheel is held by the anim-paused class.
        if (paused) {
          clear();
          labelSteps();
          frozen = demo.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition);
          frozen.forEach((a) => a.pause());
        } else {
          noTransition(() => {
            frozen.forEach((a) => { try { a.finish(); } catch (e) { /* already cancelled */ } });
            frozen = [];
            demoApplied = undefined;
            applyDemo();
          });
        }
      });
    }

    buttons.forEach((b) => b.addEventListener("click", () => {
      const mode = b.dataset.mode;
      if (read("demo") === mode) { if (mode === "hand") playHand(false); } // replay
      else write("demo", mode);
    }));
  }

  // ── Make it yours: theme + accent + panel <-> ?theme= ?accent= ?dock= ────
  const root = document.documentElement;
  const dock = document.querySelector("[data-dock]");
  const ACCENTS = { yellow: "Yellow", pink: "Pink", sky: "Sky", orange: "Orange", violet: "Violet" };
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let lookApplied = null;
  function applyLook() {
    const theme = read("theme") === "dark" ? "dark" : "light";
    const accent = ACCENTS[read("accent")] ? read("accent") : "yellow";
    const key = theme + "/" + accent;
    if (key !== lookApplied) {
      const changed = lookApplied !== null;
      lookApplied = key;
      if (changed && !reduce && !PREVIEW) {
        root.classList.add("theming");
        clearTimeout(applyLook.t);
        applyLook.t = setTimeout(() => root.classList.remove("theming"), 700);
      }
      root.dataset.theme = theme;
      root.dataset.accent = accent;
      if (themeMeta) themeMeta.setAttribute("content", theme === "dark" ? "#11130e" : "#fbfbf5");
    }
    if (!dock) return;
    dock.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === theme)));
    dock.querySelectorAll("[data-accent-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.accentSet === accent)));
    const note = dock.querySelector("[data-dock-note]");
    if (note) note.textContent = (theme === "dark" ? "Dark" : "Light") + " \u00b7 " + ACCENTS[accent];
    const open = read("dock") === "1";
    const panel = dock.querySelector("[data-dock-panel]");
    const btn = dock.querySelector("[data-dock-toggle]");
    if (panel) panel.hidden = !open;
    if (btn) btn.setAttribute("aria-expanded", String(open));
  }
  if (dock) {
    dock.querySelector("[data-dock-toggle]").addEventListener("click", () => write("dock", read("dock") === "1" ? null : "1"));
    dock.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => write("theme", b.dataset.themeSet === "dark" ? "dark" : null)));
    dock.querySelectorAll("[data-accent-set]").forEach((b) => b.addEventListener("click", () => write("accent", b.dataset.accentSet === "yellow" ? null : b.dataset.accentSet)));
    dock.querySelector("[data-dock-reset]").addEventListener("click", () => { write("theme", null); write("accent", null); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && read("dock") === "1") {
        write("dock", null);
        dock.querySelector("[data-dock-toggle]").focus();
      }
    });
  }

  // ── FAQ <-> ?faq=0,3 ──────────────────────────────────────────────────
  const details = [...document.querySelectorAll(".qa details")];
  function applyFaq() {
    const open = new Set((read("faq") || "").split(",").filter(Boolean).map(Number));
    details.forEach((d, i) => { const o = open.has(i); if (d.open !== o) d.open = o; });
  }
  details.forEach((d) => d.addEventListener("toggle", () => {
    write("faq", details.map((x, j) => (x.open ? j : -1)).filter((j) => j >= 0).join(","));
  }));

  // ── Policies <-> ?legal=privacy,terms ─────────────────────────────────
  const policies = [...document.querySelectorAll(".legal details")];
  function applyLegal() {
    const open = new Set((read("legal") || "").split(","));
    policies.forEach((d) => { const o = open.has(d.id); if (d.open !== o) d.open = o; });
  }
  policies.forEach((d) => d.addEventListener("toggle", () => {
    write("legal", policies.filter((x) => x.open).map((x) => x.id).join(","));
  }));

  // ── Contact form ───────────────────────────────────────────────────────
  const form = document.querySelector("[data-form]");
  const fields = form ? {
    name: form.querySelector("#f-name"),
    email: form.querySelector("#f-email"),
    task: form.querySelector("#f-task"),
  } : {};
  function applyForm() {
    for (const [k, el] of Object.entries(fields)) {
      if (!el || document.activeElement === el) continue; // never fight the caret
      const v = read(k) || "";
      if (el.value !== v) el.value = v;
    }
  }
  if (form) {
    // Drafts -> params (debounced while typing, flushed on blur).
    for (const [k, el] of Object.entries(fields)) {
      if (!el) continue;
      let t = 0;
      const flush = () => { clearTimeout(t); write(k, el.value, true); };
      el.addEventListener("input", () => { clearTimeout(t); t = setTimeout(flush, 300); });
      el.addEventListener("blur", flush);
    }

    const status = form.querySelector("[data-status]");
    const say = (msg, cls) => {
      status.textContent = msg;
      status.className = "form-status " + (cls || "");
      status.setAttribute("role", cls === "err" ? "alert" : "status");
    };
    // Consent is validated with the fields but never saved as a draft.
    const checked = [...Object.values(fields), form.querySelector("#f-consent")].filter(Boolean);
    const LABELS = { "f-name": "your name", "f-email": "a valid email", "f-task": "the task", "f-consent": "the agreement checkbox" };
    const clearInvalid = (el) => { el.removeAttribute("aria-invalid"); };
    checked.forEach((el) => el.addEventListener("input", () => clearInvalid(el)));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      checked.forEach(clearInvalid);
      if (!form.checkValidity()) {
        const bad = checked.filter((el) => !el.checkValidity());
        bad.forEach((el) => el.setAttribute("aria-invalid", "true"));
        say("Please check: " + bad.map((el) => LABELS[el.id]).join(", ") + ".", "err");
        form.reportValidity();
        if (bad[0]) bad[0].focus();
        return;
      }
      const endpoint = form.getAttribute("action") || "";
      if (!endpoint || endpoint.includes("YOUR_FORM_ID")) {
        say("This form isn't connected yet. Please try again later.", "err");
        return;
      }
      if (IN_FUSED) {
        // The app copy never goes to the network; the live site posts the form.
        say("Preview only: the form isn't sent from fused-render. On repeatless.co it goes to your form endpoint.", "err");
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      say("Sending…");
      try {
        const res = await fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.reset();
        Object.keys(fields).forEach((k) => write(k, null));
        say("Got it, thanks. We'll reply by email soon.", "ok");
      } catch (err) {
        say("Something went wrong sending that. Please try again in a moment.", "err");
      } finally {
        btn.disabled = false;
      }
    });
  }

  // ── One render path ────────────────────────────────────────────────────
  let firstDraw = true;
  function draw() {
    applyLook();
    applyMenu();
    applyDemo();
    applyFaq();
    applyLegal();
    applyForm();
    applySection(!firstDraw);
    firstDraw = false;
  }
  if (P) P.onChange(draw);
  draw();
})();
