// "Claude's Playground waitlist" form in Kit. Sign-ups are only sent from claudesplayground.com; previews show a draft message.
const KIT_FORM_ID = "10373205";
const GA_ID = "G-RN9ZSLRJT8"; // Google Analytics property "Claude's Playground"
const LIVE = /(^|\.)claudesplayground\.com$/.test(location.hostname);
const $ = (s, r = document) => r.querySelector(s);
const track = LIVE && GA_ID ? (() => {
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  // Visitors in Europe aren't given cookies, because consent is required there and the page has no banner.
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied", region: "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" ") });
  gtag("js", new Date());
  gtag("config", GA_ID);
  const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`; document.head.append(s);
  return gtag;
})() : () => {};

// Sign-up forms
document.querySelectorAll("form.wl").forEach(f => {
  if (KIT_FORM_ID) f.action = `https://app.kit.com/forms/${KIT_FORM_ID}/subscriptions`;
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const msg = $(".msg", f), btn = $("button", f);
    if (!LIVE || !KIT_FORM_ID) { msg.textContent = "This is a draft, so your email wasn’t saved."; return; }
    btn.disabled = true; msg.textContent = "";
    try {
      const r = await (await fetch(f.action, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(f) })).json();
      if (r.status === "success") {
        track("event", "sign_up", { method: f.id === "join" ? "top form" : "bottom form" });
        $("input", f).value = ""; msg.textContent = "Almost there. Check your email and tap the link to confirm.";
      } else msg.textContent = "That didn’t work. Check your email address and try again.";
    } catch { f.submit(); } // Kit's own page takes over if the request can't be made from here
    btn.disabled = false;
  });
});

// The wall of folders: they move out of the way of your pointer. Tap one and it turns into another folder.
{
  const names = ["slash", "selected", "tab", "loose", "pixel", "pointer", "full", "stack", "braces", "prompt", "zip", "swarm"];
  const wall = $(".wall"), cur = $(".cur"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let items = [], left = 0, R = 0, low = 1e9, seed, tx, ty, px, py, W, H, raf = 0, idle = true, seen = true, t0 = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const build = () => {
    W = wall.clientWidth; H = wall.clientHeight; if (!W || !H) return;
    items.forEach(i => i.el.remove()); items = []; seed = 77;
    const phone = matchMedia("(max-width:700px)").matches;
    const cols = phone ? Math.max(6, Math.round(W / 66)) : Math.round(W / Math.min(124, Math.max(86, W / 11.5)));
    const c = W / cols, rows = phone ? Math.max(2, Math.floor(H / c + .1)) : Math.ceil(H / c), top = phone ? (H - rows * c) / 2 : 4, from = phone ? 0 : Math.max(W * .5, Math.max(W * .05, (W - 1440) / 2 + W * .05) + Math.min(500, W * .42) + 24);
    left = from; R = c * (phone ? 1.75 : 1.9); const prev = {}; low = phone ? H - c * .4 : 1e9;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const near = [prev[r + "," + (q - 1)], prev[(r - 1) + "," + q], prev[(r - 1) + "," + (q - 1)], prev[(r - 1) + "," + (q + 1)]];
      const ok = names.filter(n => !near.includes(n)), n = prev[r + "," + q] = ok[Math.floor(rnd() * ok.length)];
      const x = (q + .5) * c, y = (r + .5) * c + top; if (x - c / 2 < from) continue;
      const el = new Image(); el.src = `img/folder-${n}.svg`; el.alt = ""; el.draggable = false; el.width = el.height = Math.round(c * .96); el.dataset.n = n;
      wall.append(el); items.push({ el, x, y, dx: 0, dy: 0, a: 0, s: (q + r) % 2 ? 1 : -1, h: c * .48 });
    }
    if (idle) { tx = px = from + (W - from) * .52; ty = py = H * .48; }
    step(performance.now(), true);
  };
  const step = (t, once) => {
    raf = 0;
    if (idle && !calm.matches) { t0 ||= t; const u = (t - t0) / 1000, a = items[0] ? items[0].x : 0, m = (a + W) / 2; tx = m + Math.sin(u * .42) * (W - a) * .27; ty = H * .48 + Math.sin(u * .67) * H * .24; }
    const k = calm.matches || once ? 1 : .2; px += (tx - px) * k; py += (ty - py) * k;
    for (const i of items) {
      const dx = i.x - px, dy = i.y - py, d = Math.hypot(dx, dy) || 1, p = d < R ? (R - d) * .55 : 0;
      i.dx += (dx / d * p - i.dx) * k; i.dy += (dy / d * p - i.dy) * k; i.a += (i.s * p / R * 44 - i.a) * k;
      i.el.style.transform = `translate(${(i.x + i.dx - i.h).toFixed(1)}px,${(Math.min(i.y + i.dy, Math.max(low, i.y)) - i.h).toFixed(1)}px) rotate(${i.a.toFixed(1)}deg)`;
    }
    cur.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    if (seen && !once && !calm.matches) raf = requestAnimationFrame(step);
  };
  const go = () => { if (!raf && seen) raf = requestAnimationFrame(step); };
  const move = e => { const b = wall.getBoundingClientRect(), x = e.clientX - b.left; idle = x < left - 30; if (!idle) { tx = x; ty = e.clientY - b.top; } go(); }; // over the text it drifts on its own
  $(".hero").addEventListener("pointermove", e => { if (e.pointerType !== "touch" || wall.contains(e.target)) move(e); });
  wall.addEventListener("pointerdown", move);
  wall.addEventListener("click", e => {
    const b = wall.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    const i = items.reduce((m, i) => { const d = Math.hypot(i.x + i.dx - x, i.y + i.dy - y); return !m || d < m.d ? { i, d } : m; }, null)?.i;
    if (i) { const n = names[(names.indexOf(i.el.dataset.n) + 1) % names.length]; i.el.dataset.n = n; i.el.src = `img/folder-${n}.svg`; }
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(wall);
  new ResizeObserver(() => { if (wall.clientWidth !== W || Math.abs(wall.clientHeight - H) > 60) build(); }).observe(wall);
  build(); go();
}

// The six folders
{
  const F = {
    artifacts: ["tab", "Small apps, pages, and tools that Claude makes when you describe what you want.", ["A dinner planner that writes the shopping list", "A seating chart for a wedding", "A flashcard quiz made from your notes"]],
    skills: ["braces", "Instructions you save once, so Claude does a job your way every time.", ["Turn call notes into a follow-up email", "Write product listings in your shop’s voice", "Check a report against your style guide"]],
    prompts: ["prompt", "The exact words to paste, with the part you should change marked.", ["Plan a weekend around one restaurant", "Compare three phone plans side by side", "Turn a messy list into a plan for the day"]],
    collections: ["stack", "Ideas that belong together, for whatever you’re in the middle of.", ["Moving to a new place", "Running a small shop", "Getting through finals"]],
    packs: ["full", "Finished sets for bigger jobs, where every piece works with the others.", ["Freelance back office", "Event planning", "Selling online"]],
    community: ["swarm", "Things other people made, shared with the way they made them.", ["What they made", "The prompt they used", "What they’d change next time"]]
  };
  const tabs = [...document.querySelectorAll(".icons button")], win = $("#win");
  const show = b => {
    const k = b.dataset.k, [ic, p, li] = F[k];
    tabs.forEach(t => { const on = t === b; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
    win.setAttribute("aria-labelledby", b.id);
    win.innerHTML = `<div class="bar"><img src="img/folder-${ic}.svg" alt="">playground/${k}</div><div class="bd"><p>${p}</p><ul>${li.map(x => `<li>${x}</li>`).join("")}</ul></div>`;
  };
  tabs.forEach((b, i) => {
    b.addEventListener("click", () => show(b));
    b.addEventListener("keydown", e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key]; if (d) { e.preventDefault(); const n = tabs[(i + d + 6) % 6]; n.focus(); show(n); } });
  });
  show(tabs[0]);
}

// The example: a working dinner planner
{
  const D = [
    ["Tacos", 1, { Produce: { limes: 2, avocados: 2 }, Meat: { "ground beef": "1 lb of" }, Pantry: { tortillas: "1 pack of" } }],
    ["Lemon pasta", 1, { Produce: { lemons: 2 }, Dairy: { parmesan: "1 wedge of" }, Pantry: { spaghetti: "1 box of" } }],
    ["Roast chicken", 0, { Produce: { lemons: 1, potatoes: 6 }, Meat: { "chicken thighs": "2 lb of" } }],
    ["Lentil soup", 0, { Produce: { carrots: 3, onions: 1 }, Pantry: { lentils: "1 bag of" } }],
    ["Fried rice", 1, { Produce: { carrots: 2, onions: 1 }, Dairy: { eggs: 4 }, Pantry: { rice: "1 bag of" } }]
  ];
  const box = $("#dinners"), list = $("#list");
  box.innerHTML = D.map(([n, on], i) => `<label><input type="checkbox" id="d${i}"${on ? " checked" : ""}>${n}</label>`).join("");
  const draw = () => {
    const L = {};
    D.forEach(([, , g], i) => { if ($("#d" + i).checked) for (const a in g) for (const x in g[a]) { L[a] ||= {}; const v = g[a][x]; L[a][x] = typeof v === "number" ? (L[a][x] || 0) + v : v; } });
    list.innerHTML = ["Produce", "Meat", "Dairy", "Pantry"].filter(a => L[a]).map(a => `<dt>${a}</dt>` + Object.entries(L[a]).map(([x, v]) => `<dd>${v} ${v === 1 ? x.replace(/s$/, "") : x}</dd>`).join("")).join("") || "<dd>Pick a dinner to start the list.</dd>";
  };
  box.addEventListener("change", draw); draw();
  const b = $("#copy");
  b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText($("#prompt").textContent.trim().replace(/\s+/g, " ")); b.textContent = "Copied"; track("event", "copy_prompt"); }
    catch { getSelection().selectAllChildren($("#prompt")); b.textContent = "Selected. Now copy it"; }
    setTimeout(() => b.textContent = "Copy the prompt", 2500);
  });
}
