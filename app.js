(function () {
  "use strict";

  const CFG = window.PICKLEPLAN;
  const LIVE = Boolean(CFG.SCRIPT_URL && CFG.SCRIPT_URL.trim());
  const ROSTER = CFG.ROSTER;
  const POLL = "dates";
  const HOUSE_POLL = "houses";
  const FUN = {
    pickleball: "🥒 Pickleball", pool: "🏊 Pool", pooltable: "🎱 Pool table", pingpong: "🏓 Ping pong", foosball: "⚽ Foosball",
    game: "🕹️ Game room", hiking: "🥾 Trails", beach: "🏖️ Beach access", water: "🛶 Kayak / boat", firepit: "🔥 Fire pit",
    sauna: "🧖 Sauna", golf: "⛳ Putting green",
  };
  const FUN_ORDER = Object.keys(FUN);
  function funChips(h) {
    const items = (h.fun || []).map((f) => { const [k, note] = f.split(":"); return { k, note }; })
      .filter((x) => FUN[x.k]).sort((a, b) => FUN_ORDER.indexOf(a.k) - FUN_ORDER.indexOf(b.k));
    return items.map((x) => `<span class="fun${x.k === "pickleball" ? " star" : ""}">${FUN[x.k]}${x.note ? ` <small>(${esc(x.note)})</small>` : ""}</span>`).join("");
  }
  const HOUSES = (CFG.HOUSES || []).map((h) => ({ ...h, option: "house-" + h.id }));
  const ME_KEY = "pickleplan-me";
  const DEMO_KEY = "pickleplan-demo-votes";
  const CACHE_KEY = "pickleplan-cache-votes";
  const CACHE_COMMENTS = "pickleplan-cache-comments";
  const DEMO_COMMENTS = "pickleplan-demo-comments"; // last votes seen, so the page draws instantly
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const MON_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

  const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5L19.5 7"/></svg>';
  const ICON_MAYBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.6 8.4a3.6 3.6 0 1 1 5.2 3.3c-1.1.6-1.8 1.4-1.8 2.6v.6"/><circle cx="12" cy="19.3" r=".6" fill="currentColor" stroke-width="2.4"/></svg>';
  const ICON_SHRUG = '<span class="shrug" aria-hidden="true">🤷</span>';
  const maybeSym = (poll) => (poll === HOUSE_POLL ? "🤷" : "?");
  const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  // ---------- state ----------
  let me = loadMe();            // { name, password }
  let votes = [];               // [{ poll, option, name, vote }]
  let comments = [];            // [{ id, time, poll, option, name, text }]
  let incomingComments = null;  // comments from the latest server reply (null if the script predates comments)
  let pending = 0;
  let favsOpen = false;          // keep the favorites bar open across refreshes
  let lastSync = null;
  let pollTimer = null;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- dates ----------
  function parseDate(id) {
    const [y, m, d] = id.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(date, n) {
    const d = new Date(date);
    d.setDate(d.getDate() + n);
    return d;
  }
  function ymd(date) {
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  }
  const optionId = (weekendId) => "wknd-" + weekendId;

  const WEEKENDS = CFG.WEEKENDS.map((w) => {
    const fri = parseDate(w.id);
    const sun = addDays(fri, 2);
    const sameMonth = fri.getMonth() === sun.getMonth();
    return {
      ...w,
      option: optionId(w.id),
      fri,
      sun,
      label: sameMonth
        ? `${MON_SHORT[fri.getMonth()]} ${fri.getDate()}–${sun.getDate()}`
        : `${MON_SHORT[fri.getMonth()]} ${fri.getDate()} – ${MON_SHORT[sun.getMonth()]} ${sun.getDate()}`,
      month: sameMonth ? MONTHS[fri.getMonth()] : `${MON_SHORT[fri.getMonth()]} / ${MON_SHORT[sun.getMonth()]}`,
      range: sameMonth
        ? `${fri.getDate()}–${sun.getDate()}`
        : `${fri.getDate()}–${MONTHS[sun.getMonth()].slice(0, 3)} ${sun.getDate()}`,
    };
  });
  const WEEKEND_BY_FRI = Object.fromEntries(WEEKENDS.map((w) => [w.id, w]));
  const BLOCKED_BY_FRI = Object.fromEntries((CFG.BLOCKED || []).map((b) => [b.id, b]));

  // ---------- storage helpers ----------
  function store(key, value) {
    try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function loadMe() {
    const m = load(ME_KEY);
    return m && ROSTER.includes(m.name) ? m : null;
  }

  // ---------- backend ----------
  async function api(payload) {
    // give up after 15s so a stuck connection shows an error instead of hanging forever
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl && setTimeout(() => ctrl.abort(), 15000);
    let data;
    try {
      const res = await fetch(CFG.SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(payload), // sent as text/plain → no CORS preflight
        signal: ctrl ? ctrl.signal : undefined,
      });
      data = await res.json();
    } catch (err) {
      throw new Error(err.name === "AbortError" ? "Timed out reaching the vote sheet" : "Couldn't reach the vote sheet");
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (!data.ok) throw new Error(data.error || "Something went wrong");
    return data;
  }

  function demoVotes() {
    let v = load(DEMO_KEY);
    if (!Array.isArray(v)) {
      // sample votes so the visuals have something to show
      const sample = {
        Alex: ["yes", "yes", "no", "yes", "maybe", "yes", "no"],
        Blake: ["no", "yes", "yes", "maybe", "no", "", "yes"],
        Ned: ["yes", "maybe", "", "no", "no", "yes", ""],
        Sam: ["", "yes", "yes", "yes", "no", "maybe", "yes"],
      };
      v = [];
      Object.entries(sample).forEach(([name, arr]) =>
        arr.forEach((vote, i) => { if (vote && WEEKENDS[i]) v.push({ poll: POLL, option: WEEKENDS[i].option, name, vote }); })
      );
      const houseSample = { Alex: ["yes", "maybe", "", "no"], Ned: ["yes", "", "yes"], Sam: ["maybe", "no", "yes", "yes"] };
      Object.entries(houseSample).forEach(([name, arr]) =>
        arr.forEach((vote, i) => { if (vote && HOUSES[i]) v.push({ poll: HOUSE_POLL, option: HOUSES[i].option, name, vote }); })
      );
      store(DEMO_KEY, v);
    }
    return v;
  }

  async function fetchVotes() {
    if (!LIVE) { incomingComments = demoComments(); return demoVotes(); }
    const data = await api({ action: "list", password: me.password });
    incomingComments = data.comments || null;
    return data.votes;
  }

  async function sendVote(poll, option, vote) {
    if (!LIVE) {
      let v = demoVotes().filter((x) => !(x.poll === poll && x.option === option && x.name === me.name));
      if (vote) v.push({ poll, option, name: me.name, vote });
      store(DEMO_KEY, v);
      return v;
    }
    const data = await api({ action: "vote", password: me.password, name: me.name, poll, option, vote });
    incomingComments = data.comments || null;
    return data.votes;
  }

  // ---------- derived data ----------
  function indexVotes(poll = POLL) {
    const idx = {};
    votes.forEach((v) => {
      if (v.poll !== poll || !ROSTER.includes(v.name)) return;
      (idx[v.option] = idx[v.option] || {})[v.name] = v.vote;
    });
    return idx;
  }
  function tally(idx, option) {
    const row = idx[option] || {};
    const yes = ROSTER.filter((n) => row[n] === "yes");
    const maybe = ROSTER.filter((n) => row[n] === "maybe");
    const no = ROSTER.filter((n) => row[n] === "no");
    const unk = ROSTER.filter((n) => !["yes", "maybe", "no"].includes(row[n]));
    return { yes, maybe, no, unk, row };
  }
  function segments(t) {
    // one segment per person: yes, maybe, no, then unanswered
    return t.yes.map(() => '<i class="y"></i>').join("") +
      t.maybe.map(() => '<i class="m"></i>').join("") +
      t.no.map(() => '<i class="n"></i>').join("") +
      t.unk.map(() => "<i></i>").join("");
  }

  // ---------- rendering ----------
  function applyComments() {
    if (!incomingComments) return;
    comments = incomingComments;
    incomingComments = null;
    if (LIVE) store(CACHE_COMMENTS, comments);
  }

  function demoComments() {
    const c = load(DEMO_COMMENTS);
    return Array.isArray(c) ? c : [];
  }

  async function sendComment(payload) {
    if (!LIVE) {
      let c = demoComments();
      if (payload.action === "comment") {
        c.push({ id: "demo-" + Date.now(), time: new Date().toISOString(), poll: payload.poll, option: payload.option, name: me.name, text: payload.text });
      } else {
        c = c.filter((x) => !(x.id === payload.id && x.name === me.name));
      }
      store(DEMO_COMMENTS, c);
      return { votes: demoVotes(), comments: c };
    }
    try {
      return await api({ ...payload, password: me.password, name: me.name });
    } catch (err) {
      if (/unknown action/i.test(err.message)) throw new Error("comments need the updated Google script");
      throw err;
    }
  }

  async function postComment(poll, option, text) {
    text = text.trim().slice(0, 500);
    if (!text) return;
    comments = comments.concat({ id: "tmp-" + Date.now(), time: new Date().toISOString(), poll, option, name: me.name, text, pending: true });
    render();
    pending++;
    try {
      const data = await sendComment({ action: "comment", poll, option, text });
      pending--;
      if (pending === 0) { votes = data.votes; incomingComments = data.comments; applyComments(); lastSync = new Date(); render(); }
    } catch (err) {
      pending--;
      comments = comments.filter((c) => !c.pending);
      render();
      toast("Comment didn't save: " + err.message, true);
    }
  }

  async function removeComment(id) {
    const before = comments;
    comments = comments.filter((c) => c.id !== id);
    render();
    pending++;
    try {
      const data = await sendComment({ action: "delete_comment", id });
      pending--;
      if (pending === 0) { votes = data.votes; incomingComments = data.comments; applyComments(); render(); }
    } catch (err) {
      pending--;
      comments = before;
      render();
      toast("Couldn't delete: " + err.message, true);
    }
  }

  function timeAgo(iso) {
    const secs = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!isFinite(secs) || secs < 60) return "just now";
    if (secs < 3600) return Math.floor(secs / 60) + "m";
    if (secs < 86400) return Math.floor(secs / 3600) + "h";
    if (secs < 86400 * 7) return Math.floor(secs / 86400) + "d";
    return new Date(iso).toLocaleDateString([], { month: "short", day: "numeric" });
  }

  function commentsBlock(poll, option) {
    const list = comments
      .filter((c) => c.poll === poll && c.option === option)
      .sort((a, b) => String(a.time).localeCompare(String(b.time)));
    const items = list.map((c) => `
          <div class="comment${c.pending ? " sending" : ""}">
            <div class="c-head"><span class="c-name">${esc(c.name)}</span><span class="c-time">${c.pending ? "sending…" : timeAgo(c.time)}</span>
              ${c.name === me.name && !c.pending ? `<button class="c-del" data-id="${esc(c.id)}" aria-label="Delete your comment">✕</button>` : ""}</div>
            <p class="c-text">${esc(c.text)}</p>
          </div>`).join("");
    const key = poll + "|" + option;
    return `
          <div class="comments">
            <div class="c-label">💬 ${list.length ? list.length + " comment" + (list.length > 1 ? "s" : "") : "Comments"}</div>
            ${items}
            <form class="comment-form" data-poll="${poll}" data-option="${option}">
              <input class="comment-input" data-key="${esc(key)}" maxlength="500" placeholder="Add a comment…" aria-label="Add a comment" autocomplete="off">
              <button type="submit" class="c-post">Post</button>
            </form>
          </div>`;
  }

  function render() {
    // keep anything half-typed in comment boxes (and the cursor) across re-renders
    const drafts = {};
    document.querySelectorAll(".comment-input").forEach((el) => { if (el.value) drafts[el.dataset.key] = el.value; });
    const active = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains("comment-input")
      ? { key: document.activeElement.dataset.key, start: document.activeElement.selectionStart, end: document.activeElement.selectionEnd } : null;
    renderAll();
    document.querySelectorAll(".comment-input").forEach((el) => {
      if (drafts[el.dataset.key]) el.value = drafts[el.dataset.key];
      if (active && el.dataset.key === active.key) {
        el.focus({ preventScroll: true });
        try { el.setSelectionRange(active.start, active.end); } catch (e) {}
      }
    });
  }

  function renderAll() {
    const idx = indexVotes();
    renderProgress(idx);
    renderFrontrunner(idx);
    renderCards(idx);
    renderCalendar(idx);
    renderScoreboard(idx);
    renderHouses();
    renderSync();
  }

  function renderProgress(idx) {
    const done = WEEKENDS.filter((w) => (idx[w.option] || {})[me.name]).length;
    const pct = Math.round((done / WEEKENDS.length) * 100);
    $("my-progress").innerHTML = done === WEEKENDS.length
      ? `<span>🏓 You've voted on all ${WEEKENDS.length} weekends. Nice rally.</span>`
      : `<span>You've voted on ${done} of ${WEEKENDS.length}</span><span class="progress-bar"><i style="width:${pct}%"></i></span>`;
  }

  function rankWeekends(idx) {
    return WEEKENDS.map((w) => ({ w, t: tally(idx, w.option) }))
      .sort((a, b) => b.t.yes.length - a.t.yes.length || b.t.maybe.length - a.t.maybe.length || a.t.no.length - b.t.no.length);
  }

  function renderFrontrunner(idx) {
    const ranked = rankWeekends(idx);
    const top = ranked[0];
    if (!top || top.t.yes.length === 0) { $("frontrunner").innerHTML = ""; return; }
    const tied = ranked.filter((r) => r.t.yes.length === top.t.yes.length && r.t.maybe.length === top.t.maybe.length && r.t.no.length === top.t.no.length);
    const allIn = top.t.yes.length === ROSTER.length;
    $("frontrunner").innerHTML = `
      <span class="trophy">${allIn ? "🏆" : "🥒"}</span>
      <div>
        <div class="fr-label">${allIn ? "Everybody's in!" : tied.length > 1 ? "Tied for the lead" : "Current front-runner"}</div>
        <div class="fr-date">${tied.map((r) => esc(r.w.label)).join(" · ")}</div>
      </div>
      <div class="fr-tally">✓ ${top.t.yes.length} in · ? ${top.t.maybe.length} maybe · ✗ ${top.t.no.length} out · ${top.t.unk.length} waiting</div>`;
  }

  function pills(names, cls) {
    return names.map((n) => `<span class="pill ${cls}${n === me.name ? " me" : ""}">${esc(n)}</span>`).join("");
  }

  function voteButtons(poll, option, mine, label) {
    const btn = (kind, icon, aria) =>
      `<button class="vote-btn ${kind} ${mine === kind ? "on" : ""}" data-poll="${poll}" data-option="${option}" data-vote="${kind}"
        aria-pressed="${mine === kind}" aria-label="${aria} ${esc(label)}">${icon}</button>`;
    return `<div class="vote-row">${btn("yes", ICON_CHECK, "Yes to")}${btn("maybe", poll === HOUSE_POLL ? ICON_SHRUG : ICON_MAYBE, "Maybe to")}${btn("no", ICON_X, "No to")}</div>`;
  }

  function tallyBlock(t, labels, poll = POLL) {
    return `
          <div><div class="tally-bar">${segments(t)}</div></div>
          <div class="tally-nums"><span class="y">✓ ${t.yes.length}</span><span class="m">${maybeSym(poll)} ${t.maybe.length}</span><span class="n">✗ ${t.no.length}</span><span class="u">${t.unk.length} waiting</span></div>
          <div class="who">
            ${t.yes.length ? `<div class="who-row"><span class="who-label">${labels[0]}</span>${pills(t.yes, "y")}</div>` : ""}
            ${t.maybe.length ? `<div class="who-row"><span class="who-label">Maybe</span>${pills(t.maybe, "m")}</div>` : ""}
            ${t.no.length ? `<div class="who-row"><span class="who-label">${labels[1]}</span>${pills(t.no, "n")}</div>` : ""}
            ${t.unk.length ? `<div class="who-row"><span class="who-label">Waiting on</span>${pills(t.unk, "u")}</div>` : ""}
          </div>`;
  }

  function renderHouses() {
    const panel = $("houses-list");
    if (!panel) return;
    const idx = indexVotes(HOUSE_POLL);
    const ranked = HOUSES.map((h) => ({ h, t: tally(idx, h.option) }))
      .sort((a, b) => b.t.yes.length - a.t.yes.length || b.t.maybe.length - a.t.maybe.length || a.t.no.length - b.t.no.length);

    const done = HOUSES.filter((h) => (idx[h.option] || {})[me.name]).length;
    const pct = HOUSES.length ? Math.round((done / HOUSES.length) * 100) : 0;
    $("houses-progress").innerHTML = done === HOUSES.length
      ? `<span>🏓 You've weighed in on all ${HOUSES.length} houses.</span>`
      : `<span>You've voted on ${done} of ${HOUSES.length}</span><span class="progress-bar"><i style="width:${pct}%"></i></span>`;

    // collapsible "current favorites" bar: top 5 houses with at least one ✓ or 🤷
    const favs = ranked.filter((r) => r.t.yes.length + r.t.maybe.length > 0).slice(0, 5);
    $("houses-frontrunner").innerHTML = favs.length
      ? `<details class="favs"${favsOpen ? " open" : ""}>
          <summary><span class="trophy">🏆</span><span class="favs-label">Click here to see current favorites</span><span class="favs-caret" aria-hidden="true">▾</span></summary>
          <ol class="favs-list">
            ${favs.map((r, i) => `
            <li>
              <button class="fav-row" data-goto-house="${r.h.option}">
                <span class="fav-rank">${i + 1}</span>
                <img src="${esc(r.h.photo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='assets/pickle-slices.webp'">
                <span class="fav-info">
                  <span class="fav-title">${esc(r.h.title)}</span>
                  <span class="fav-meta">📍 ${esc(r.h.town)}${r.h.price ? ` · ~$${Math.round(r.h.price / ROSTER.length)}/person` : ""}${r.h.hotTub ? " · ♨️" : ""}</span>
                </span>
                <span class="fav-tally"><span class="y">✓ ${r.t.yes.length}</span><span class="m">🤷 ${r.t.maybe.length}</span><span class="n">✗ ${r.t.no.length}</span></span>
              </button>
            </li>`).join("")}
          </ol>
        </details>`
      : "";

    // area sections (header + map) are built once so the maps survive the 20-second refresh;
    // only the cards inside each section get redrawn
    const areas = (CFG.AREAS || []).filter((a) => HOUSES.some((h) => h.area === a));
    HOUSES.forEach((h) => { if (!areas.includes(h.area)) areas.push(h.area); });
    const sig = areas.join("|");
    if (panel.dataset.sig !== sig) {
      panel.dataset.sig = sig;
      panel.innerHTML = areas.map((area, i) => {
        const towns = [...new Set(HOUSES.filter((h) => h.area === area).map((h) => h.town))];
        const n = HOUSES.filter((h) => h.area === area).length;
        return `
        <section class="area" id="area-${i}">
          <div class="area-head">
            <div class="area-map" data-area="${i}" aria-label="Map showing ${esc(towns.join(", "))}"></div>
            <div class="area-text">
              <h3 class="area-title">${esc(area)}</h3>
              <div class="area-sub">📍 ${esc(towns.join(" · "))} · ${n} house${n > 1 ? "s" : ""}</div>
            </div>
          </div>
          <div class="cards house-cards" id="area-cards-${i}"></div>
        </section>`;
      }).join("");
      setupMaps(areas);
    }

    areas.forEach((area, i) => {
      const box = $("area-cards-" + i);
      if (!box) return;
      box.innerHTML = HOUSES.filter((h) => h.area === area).map((h) => {
        const t = tally(idx, h.option);
        const mine = t.row[me.name] || "";
        const site = h.source === "vrbo" ? "Vrbo" : "Airbnb";
        const rating = h.rating10 != null ? `★ ${h.rating10.toFixed(1)}/10` : h.rating != null ? `★ ${h.rating.toFixed(2)}` : "";
        const reviews = h.reviews != null ? ` <small>(${h.reviews})</small>` : "";
        return `
        <article class="card house-card" id="card-${h.option}">
          <a class="house-photo" href="${esc(h.url)}" target="_blank" rel="noopener">
            <img src="${esc(h.photo)}" alt="" loading="lazy" referrerpolicy="no-referrer"
              onerror="this.onerror=null;this.src='assets/pickle-slices.webp'">
            <span class="house-source ${site.toLowerCase()}">${site}</span>
            ${rating || reviews ? `<span class="house-rating">${rating || "New"}${reviews}</span>` : ""}
            ${mine ? `<span class="house-mine ${mine}">${{ yes: "✓ You're in", maybe: "🤷 Maybe", no: "✗ Pass" }[mine]}</span>` : ""}
          </a>
          <div class="card-body">
            <div>
              <h4 class="house-title">${esc(h.title)}</h4>
              <div class="amen-row"><span class="amen ${h.hotTub ? "yes" : "no"}">${h.hotTub ? "♨️ Hot tub" : "🚫 No hot tub"}</span>${funChips(h)}</div>
              ${h.price ? `<div class="house-price"><strong>$${h.price.toLocaleString()}</strong>${h.wasPrice ? ` <s class="was">$${h.wasPrice.toLocaleString()}</s>` : ""} total · <strong>~$${Math.round(h.price / ROSTER.length)}</strong>/person</div>
              <div class="per-night">$${Math.round(h.price / 2).toLocaleString()}/night${h.wasPrice ? ` <s>$${Math.round(h.wasPrice / 2).toLocaleString()}</s>` : ""}${h.wasPrice && h.source === "vrbo" ? " · member price" : ""}</div>` : ""}
              ${h.alsoOn ? `<div class="also-on">Also on <a href="${esc(h.alsoOn.url)}" target="_blank" rel="noopener">${esc(h.alsoOn.site)} for $${h.alsoOn.price.toLocaleString()}</a>${h.alsoOn.price < h.price ? ` <span class="cheaper">$${(h.price - h.alsoOn.price).toLocaleString()} cheaper</span>` : ""}</div>` : ""}
              <div class="house-meta">📍 ${esc(h.town)} · 👥 ${h.guests} · 🛏 ${h.bedrooms} BR${h.beds ? ` (${h.beds} beds)` : ""} · 🛁 ${h.baths} BA</div>
              <a class="house-link" href="${esc(h.url)}" target="_blank" rel="noopener">See it on ${site} ↗</a>
            </div>
            ${voteButtons(HOUSE_POLL, h.option, mine, h.title)}
            ${tallyBlock(t, ["Into it", "Pass"], HOUSE_POLL)}
            ${commentsBlock(HOUSE_POLL, h.option)}
          </div>
        </article>`;
      }).join("");
    });
  }

  // ---------- area maps (Leaflet + OpenStreetMap tiles, loaded only when a map scrolls into view) ----------
  let leafletPromise = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    if (!leafletPromise) {
      leafletPromise = new Promise((resolve, reject) => {
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
        document.head.appendChild(css);
        const js = document.createElement("script");
        js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
        js.onload = resolve;
        js.onerror = reject;
        document.head.appendChild(js);
      });
    }
    return leafletPromise;
  }

  function drawMap(el, area) {
    const T = CFG.TOWNS || {};
    const towns = [...new Set(HOUSES.filter((h) => h.area === area).map((h) => h.town))].filter((t) => T[t]);
    if (!towns.length) return;
    const sf = T["San Francisco"];
    const map = L.map(el, {
      zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false,
      doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false, tap: false,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 12,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(map);
    const pts = towns.map((t) => T[t]);
    const midLng = towns.reduce((sum, t) => sum + T[t][1], 0) / towns.length;
    towns.forEach((t) => {
      const west = towns.length > 1 && T[t][1] < midLng; // label west-most towns on the left so neighbors don't overlap
      L.circleMarker(T[t], { radius: 7, color: "#173f2a", weight: 3, fillColor: "#d8f23a", fillOpacity: 1 })
        .addTo(map).bindTooltip(t, { permanent: towns.length <= 3, direction: west ? "left" : "right", offset: [west ? -8 : 8, 0], className: "town-tip" });
    });
    if (sf) {
      L.circleMarker(sf, { radius: 4, color: "#2d6fb5", weight: 2, fillColor: "#fff", fillOpacity: 1 })
        .addTo(map).bindTooltip("SF", { permanent: true, direction: "left", offset: [-6, 0], className: "sf-tip" });
      pts.push(sf); // keep SF in view so everyone can see how far it is
    }
    map.fitBounds(pts, { padding: [28, 28], maxZoom: 10 });
  }

  function setupMaps(areas) {
    const els = document.querySelectorAll(".area-map");
    if (!("IntersectionObserver" in window)) {
      loadLeaflet().then(() => els.forEach((el) => drawMap(el, areas[+el.dataset.area]))).catch(() => {});
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        loadLeaflet().then(() => drawMap(e.target, areas[+e.target.dataset.area])).catch(() => e.target.classList.add("map-failed"));
      });
    }, { rootMargin: "300px" });
    els.forEach((el) => io.observe(el));
  }

  function renderCards(idx) {
    $("cards").innerHTML = WEEKENDS.map((w) => {
      const t = tally(idx, w.option);
      const mine = t.row[me.name] || "";
      return `
      <article class="card" id="card-${w.id}">
        <div class="card-top ${mine ? "mine-" + mine : ""}">
          <div class="card-month">${esc(w.month.toUpperCase())} 2027</div>
          <div class="card-dates">${esc(w.range)}</div>
          <div class="card-days">Fri → Sun</div>
          ${w.note ? `<span class="card-note">${esc(w.note)}</span>` : ""}
        </div>
        <div class="card-body">
          ${voteButtons(POLL, w.option, mine, w.label)}
          ${tallyBlock(t, ["Can go", "Can't go"])}
          ${commentsBlock(POLL, w.option)}
        </div>
      </article>`;
    }).join("");
  }

  function renderCalendar(idx) {
    // figure out which months to show from the weekend list
    const months = [];
    WEEKENDS.concat((CFG.BLOCKED || []).map((b) => ({ fri: parseDate(b.id) }))).forEach((w) => {
      const key = w.fri.getFullYear() * 12 + w.fri.getMonth();
      if (!months.includes(key)) months.push(key);
    });
    months.sort((a, b) => a - b);

    $("calendar").innerHTML = months.map((key) => {
      const year = Math.floor(key / 12), month = key % 12;
      const first = new Date(year, month, 1);
      const daysIn = new Date(year, month + 1, 0).getDate();
      const offset = (first.getDay() + 6) % 7; // Monday-first
      let cells = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        .map((d, i) => `<div class="cal-dow ${i >= 4 ? "wknd" : ""}">${d}</div>`).join("");
      for (let i = 0; i < offset; i++) cells += '<div class="cal-day empty"></div>';

      let col = offset;
      for (let day = 1; day <= daysIn; day++) {
        const date = new Date(year, month, day);
        const id = ymd(date);
        const w = WEEKEND_BY_FRI[id];
        const b = BLOCKED_BY_FRI[id];
        if ((w || b) && col % 7 === 4) {
          const d2 = addDays(date, 1).getDate(), d3 = addDays(date, 2).getDate();
          if (w) {
            const t = tally(idx, w.option);
            cells += `
              <button class="cal-span" data-goto="${w.id}" title="${esc(w.label)}: ${t.yes.length} can go, ${t.maybe.length} maybe, ${t.no.length} can't" style="background:${heat(t)}">
                <div class="nums"><span>${day} ${d2} ${d3}</span><span class="count"><span class="y">✓${t.yes.length}</span> <span class="m">?${t.maybe.length}</span> <span class="n">✗${t.no.length}</span></span></div>
                <div class="mini">${segments(t)}</div>
              </button>`;
          } else {
            cells += `<div class="cal-span blocked"><div class="nums"><span>${day} ${d2} ${d3}</span></div><span class="lbl">${esc(b.label)}</span></div>`;
          }
          // skip Sat + Sun (only the days that are still in this month)
          const skip = Math.min(2, daysIn - day);
          day += skip;
          col += 3;
          continue;
        }
        cells += `<div class="cal-day">${day}</div>`;
        col++;
      }
      while (col % 7 !== 0) { cells += '<div class="cal-day empty"></div>'; col++; }

      return `<div class="month"><h4>${MONTHS[month]} ${year}</h4><div class="cal-grid">${cells}</div></div>`;
    }).join("");
  }

  function heat(t) {
    // tint the calendar block: greener the more people can go, pinker if lots can't
    const n = ROSTER.length;
    const y = (t.yes.length + t.maybe.length * 0.5) / n, no = t.no.length / n;
    if (y === 0 && no === 0) return "#eef1e8";
    if (y >= no) return `rgba(34, 180, 85, ${0.15 + y * 0.55})`;
    return `rgba(229, 72, 77, ${0.12 + no * 0.4})`;
  }

  function renderScoreboard(idx) {
    const ranked = rankWeekends(idx);
    const bestYes = ranked[0] ? ranked[0].t.yes.length : 0;
    const head = WEEKENDS.map((w) => `<th><small>${MON_SHORT[w.fri.getMonth()]}</small>${esc(w.range)}</th>`).join("");
    const body = ROSTER.map((name) => {
      const cells = WEEKENDS.map((w) => {
        const v = (idx[w.option] || {})[name];
        const cls = { yes: "y", maybe: "m", no: "n" }[v] || "u";
        const sym = { yes: "✓", maybe: "?", no: "✗" }[v] || "·";
        return `<td><span class="cell ${cls}" aria-label="${v || "no answer"}">${sym}</span></td>`;
      }).join("");
      return `<tr class="${name === me.name ? "me" : ""}"><td class="name">${esc(name)}${name === me.name ? " (you)" : ""}</td>${cells}</tr>`;
    }).join("");
    const foot = WEEKENDS.map((w) => {
      const t = tally(idx, w.option);
      return `<td class="${bestYes > 0 && t.yes.length === bestYes ? "best" : ""}">${t.yes.length}/${ROSTER.length}${t.maybe.length ? `<small class="foot-maybe">+${t.maybe.length}?</small>` : ""}</td>`;
    }).join("");
    $("scoreboard").innerHTML = `
      <table class="scoreboard">
        <thead><tr><th class="name">Pickleboy</th>${head}</tr></thead>
        <tbody>${body}</tbody>
        <tfoot><tr><td class="name">Can go</td>${foot}</tr></tfoot>
      </table>`;
  }

  function renderSync() {
    if (!LIVE) { $("sync-status").textContent = "Demo mode"; return; }
    $("sync-status").textContent = lastSync
      ? "Live · synced " + lastSync.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : "Syncing…";
  }

  // ---------- toast ----------
  let toastTimer;
  function toast(msg, isErr) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.toggle("err", !!isErr);
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---------- actions ----------
  async function refresh(quiet) {
    if (pending > 0) return;
    try {
      const v = await fetchVotes();
      if (pending > 0) return; // a vote started while we were fetching; its response wins
      votes = v;
      applyComments();
      lastSync = new Date();
      if (LIVE) store(CACHE_KEY, v);
      render();
    } catch (err) {
      if (/password/i.test(err.message)) { toast("The group password changed. Sign in again.", true); signOut(); return; }
      if (!quiet) toast("Couldn't reach the vote sheet. Retrying…", true);
      renderSync();
    }
  }

  async function castVote(poll, option, choice) {
    const current = (indexVotes(poll)[option] || {})[me.name] || "";
    const next = current === choice ? "" : choice;

    // optimistic update
    votes = votes.filter((v) => !(v.poll === poll && v.option === option && v.name === me.name));
    if (next) votes.push({ poll, option, name: me.name, vote: next });
    render();

    pending++;
    try {
      const v = await sendVote(poll, option, next);
      pending--;
      if (pending === 0) { votes = v; applyComments(); lastSync = new Date(); if (LIVE) store(CACHE_KEY, v); render(); }
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (e) {} }
    } catch (err) {
      pending--;
      toast("Vote didn't save: " + err.message, true);
      refresh(true);
    }
  }

  function startPolling() {
    clearInterval(pollTimer);
    if (!LIVE) return;
    pollTimer = setInterval(() => { if (document.visibilityState === "visible") refresh(true); }, (CFG.REFRESH_SECONDS || 20) * 1000);
  }

  function showApp() {
    $("gate").hidden = true;
    $("app").hidden = false;
    $("demo-banner").hidden = LIVE;
    $("me-name").textContent = me.name;
    if (LIVE && !votes.length) {
      const cached = load(CACHE_KEY);
      if (Array.isArray(cached)) votes = cached; // show last-known votes right away, then refresh
      const cachedC = load(CACHE_COMMENTS);
      if (Array.isArray(cachedC)) comments = cachedC;
    }
    render();
    refresh();
    startPolling();
  }

  function signOut() {
    me = null;
    store(ME_KEY, null);
    clearInterval(pollTimer);
    showGate();
  }

  // ---------- gate ----------
  let chosenName = null;
  function showGate() {
    $("app").hidden = true;
    $("gate").hidden = false;
    chosenName = null;
    $("pw").value = "";
    $("gate-error").textContent = "";
    $("name-grid").innerHTML = ROSTER.map((n) =>
      `<button type="button" class="name-btn" role="radio" aria-checked="false" data-name="${esc(n)}">${esc(n)}</button>`).join("");
    if (!LIVE) $("pw").placeholder = "Demo mode: any password works";
    if (LIVE) fetch(CFG.SCRIPT_URL).catch(() => {}); // wake Google's script while you pick your name
  }

  $("name-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".name-btn");
    if (!btn) return;
    chosenName = btn.dataset.name;
    document.querySelectorAll(".name-btn").forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
    $("pw").focus();
  });

  $("gate-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = $("pw").value.trim();
    const errEl = $("gate-error");
    if (!chosenName) { errEl.textContent = "Pick your name first 🥒"; return; }
    if (!password) { errEl.textContent = "Enter the group password"; return; }

    const btn = $("gate-btn");
    btn.disabled = true;
    btn.textContent = "Checking the brine…";
    errEl.textContent = "";
    try {
      if (LIVE) {
        const data = await api({ action: "login", password });
        votes = data.votes;
        incomingComments = data.comments || null;
        applyComments();
        lastSync = new Date();
        store(CACHE_KEY, votes);
      }
      me = { name: chosenName, password };
      store(ME_KEY, me);
      showApp();
    } catch (err) {
      errEl.textContent = /password/i.test(err.message) ? "Wrong password. That's a fault. 🏓" : "Couldn't connect. Try again in a sec.";
    } finally {
      btn.disabled = false;
      btn.textContent = "Let's serve";
    }
  });

  // ---------- app events ----------
  $("switch-btn").addEventListener("click", signOut);

  document.addEventListener("click", (e) => {
    const vb = e.target.closest(".vote-btn");
    if (vb) { castVote(vb.dataset.poll || POLL, vb.dataset.option, vb.dataset.vote); return; }

    const fav = e.target.closest("[data-goto-house]");
    if (fav) {
      const card = $("card-" + fav.dataset.gotoHouse);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("flash");
        setTimeout(() => card.classList.remove("flash"), 1400);
      }
      return;
    }

    const del = e.target.closest(".c-del");
    if (del) { removeComment(del.dataset.id); return; }

    const go = e.target.closest("[data-goto]");
    if (go) {
      const card = $("card-" + go.dataset.goto);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
        card.classList.add("flash");
        setTimeout(() => card.classList.remove("flash"), 1400);
      }
      return;
    }

    const tab = e.target.closest(".tab");
    if (tab) {
      document.querySelectorAll(".tab").forEach((t) => {
        const on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", String(on));
        $("panel-" + t.dataset.tab).hidden = !on;
      });
    }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest(".comment-form");
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector(".comment-input");
    const text = input.value;
    input.value = "";
    input.blur();
    postComment(form.dataset.poll, form.dataset.option, text);
  });

  document.addEventListener("toggle", (e) => {
    if (e.target.classList && e.target.classList.contains("favs")) favsOpen = e.target.open;
  }, true);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && me && LIVE) refresh(true);
  });

  // ---------- go ----------
  if (me) showApp(); else showGate();
})();
