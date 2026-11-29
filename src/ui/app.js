/* Achievement Book — renderer. No framework, no build step. */
(() => {
  const $ = (sel) => document.querySelector(sel);
  const state = { data: null, tab: "overview", filter: "todo", busy: false };

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (id) => `<svg><use href="#${id}"/></svg>`;
  const num = (n) => (n == null ? "—" : Number(n).toLocaleString("en-US"));
  const plural = (n, word) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;

  function setStatus(text, kind) {
    const el = $("#status");
    el.textContent = text || "";
    el.className = "status " + (kind || "");
  }

  const show = (sel, on = true) => $(sel).classList.toggle("hidden", !on);

  /* ---------------- charts ---------------- */
  function chart(points, { height = 150, minGap = 0 } = {}) {
    const pts = (points || []).filter((p) => p.value != null);
    if (pts.length < 2) {
      return `<div class="empty">Two syncs make a chart. Keep syncing — this fills itself.</div>`;
    }
    const w = 640;
    const h = height;
    const values = pts.map((p) => p.value);
    let lo = Math.min(...values);
    let hi = Math.max(...values);
    if (hi === lo) hi = lo + 1;
    const pad = (hi - lo) * 0.15;
    lo -= pad;
    hi += pad;
    const x = (i) => (i / (pts.length - 1)) * w;
    const y = (v) => h - ((v - lo) / (hi - lo)) * (h - 12) - 6;
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
    const area = `${line} L${w},${h} L0,${h} Z`;
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(255,122,77,.45)"/>
        <stop offset="100%" stop-color="rgba(255,122,77,0)"/>
      </linearGradient></defs>
      <path d="${area}" fill="url(#g)"/>
      <path d="${line}" fill="none" stroke="#ff8a5c" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="2.6" fill="#ffcf9a"/>`).join("")}
    </svg>`;
  }

  /* ---------------- overview ---------------- */
  function statCards(v) {
    const first = v.todo[0];
    return `
      <article class="card glass stat">
        <span class="label">Streak</span>
        <strong>${v.streak.current ? plural(v.streak.current, "day") : "—"}</strong>
        <span class="sub">${first ? `${first.remainingLabel} to ${esc(first.name)}` : "no milestone pending"}</span>
      </article>
      <article class="card glass stat violet">
        <span class="label">Achievements</span>
        <strong>${v.totals.done} / ${v.totals.total}</strong>
        <div class="bar"><i style="width:${v.totals.percent}%"></i></div>
      </article>
      <article class="card glass stat green">
        <span class="label">Karma</span>
        <strong>${num(v.profile?.karma)}</strong>
        <span class="sub">${v.profile?.contributions != null ? `${num(v.profile.contributions)} contributions` : "from the profile page"}</span>
      </article>
      <article class="card glass stat">
        <span class="label">Trophies</span>
        <strong>${(v.profile?.trophies || []).length}</strong>
        <span class="sub">${(v.profile?.moderates || []).length ? `moderates ${esc(v.profile.moderates.slice(0, 2).map((m) => "r/" + m).join(", "))}` : "no moderated communities"}</span>
      </article>`;
  }

  const ico = (url, name) =>
    url
      ? `<img class="ico" src="${esc(url)}" alt="" loading="lazy">`
      : `<span class="ico empty-ico" title="${esc(name)}">${icon("i-lock")}</span>`;

  function row(r) {
    return `<article class="item">
      ${ico(r.icon, r.name)}
      <div class="grow">
        <div class="titleline"><b>${esc(r.name)}</b><span class="tag">${esc(r.categoryLabel)}</span></div>
        <p class="muted small">${esc(r.requirement)}</p>
      </div>
      <div class="right">
        <span class="pill">${esc(r.remainingLabel)}</span>
        ${r.due ? `<span class="muted small">~${esc(r.due)}</span>` : ""}
      </div>
    </article>`;
  }

  /* ---------------- regions ---------------- */
  function renderOverview(v) {
    $("#stat-grid").innerHTML = statCards(v);
    $("#next-list").innerHTML = v.todo.slice(0, 6).map(row).join("") || `<p class="empty">Catalogue complete.</p>`;
    $("#recent-list").innerHTML = v.earned.length
      ? v.earned.slice(0, 6).map((e) => `<article class="item">
          ${ico(e.icon, e.name)}
          <div class="grow"><div class="titleline"><b>${esc(e.name)}</b></div>
          <p class="muted small">${esc(e.category || "")}</p></div>
          <span class="muted small">${esc(e.unlocked || "")}</span></article>`).join("")
      : `<p class="empty">Nothing unlocked yet.</p>`;
  }

  function renderKarma(v) {
    const k = v.karma;
    $("#karma-total").textContent = num(k.total);
    const delta = k.delta;
    $("#karma-delta").textContent = delta == null ? "needs two syncs" : `${delta >= 0 ? "+" : ""}${num(delta)} since first sync`;
    $("#karma-delta").className = "pill " + (delta == null ? "" : delta >= 0 ? "ok" : "warn");
    $("#karma-chart").innerHTML = chart(k.points.map((p) => ({ at: p.at, value: p.karma })));
    $("#karma-breakdown").innerHTML = `
      <dt>Total</dt><dd>${num(k.total)}</dd>
      <dt>Contributions</dt><dd>${num(k.contributions)}</dd>
      <dt>Account age</dt><dd>${v.profile?.ageYears != null ? v.profile.ageYears + " y" : "—"}</dd>
      <dt>Snapshots kept</dt><dd>${v.history.length}</dd>
      <dt>Trophies</dt><dd>${(v.profile?.trophies || []).length}</dd>`;
  }

  function renderStreak(v) {
    const s = v.streak.current;
    $("#streak-big").textContent = s ? plural(s, "day") : "—";
    const next = v.streak.ladder.find((r) => !r.done);
    $("#streak-next").textContent = next ? `${next.left} days to ${next.name}` : "all milestones earned";
    $("#streak-chart").innerHTML = chart(v.history.map((h) => ({ at: h.at, value: h.streak })));
    $("#streak-ladder").innerHTML = v.streak.ladder
      .map((r) => {
        const cls = r.done ? "done" : s >= r.days ? "now" : "";
        return `<div class="rung ${cls}">
          <span class="dot">${r.done ? icon("i-check") : icon("i-lock")}</span>
          <span class="days">${r.days}d</span>
          <b>${esc(r.name)}</b>
          <span class="left">${r.done ? "earned" : `${r.left} to go`}</span>
        </div>`;
      })
      .join("");
  }

  function renderAchievements(v) {
    const body = $("#ach-body");
    if (state.filter === "earned") {
      body.innerHTML = v.earned.length
        ? `<div class="list">${v.earned
            .map((e) => `<article class="item">${ico(e.icon, e.name)}<div class="grow"><div class="titleline"><b>${esc(e.name)}</b>
              <span class="tag">${esc(e.category || "")}</span></div></div>
              <span class="muted small">${esc(e.unlocked || "date unknown")}</span></article>`)
            .join("")}</div>`
        : `<p class="empty">Nothing earned yet.</p>`;
      return;
    }

    const rows = state.filter === "todo" ? v.todo : [...v.todo, ...v.earned.map((e) => ({ ...e, categoryLabel: e.category }))];
    const groups = new Map();
    for (const r of rows) {
      const key = state.filter === "todo" ? r.bucketLabel : "All";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }

    let html = "";
    for (const [label, items] of groups) {
      html += `<h2 class="group">${esc(label)} <span class="count">${items.length}</span></h2><div class="list">`;
      for (const r of items) {
        if (state.filter === "all" && r.unlocked) {
          html += `<article class="item">${ico(r.icon, r.name)}<div class="grow"><div class="titleline"><b>${esc(r.name)}</b></div>
            <p class="muted small">${esc(r.categoryLabel || "")}</p></div>
            <span class="muted small">${esc(r.unlocked)}</span></article>`;
        } else {
          html += row(r);
        }
      }
      html += `</div>`;
    }
    body.innerHTML = html || `<p class="empty">Nothing here.</p>`;
  }

  function renderTrophies(v) {
    const list = v.profile?.trophies || [];
    $("#trophy-body").innerHTML = list.length
      ? list.map((t) => `<article class="trophy">${icon("i-trophy")}<span>${esc(t)}</span></article>`).join("")
      : `<p class="empty">No trophy case on the page. It appears once Reddit shows trophies for this account.</p>`;
  }

  function renderAnalysis(v) {
    const totalLeft = v.todo.length || 1;
    $("#bucket-bars").innerHTML = v.byBucket
      .map(
        (b) => `<div class="bar-row">
          <div class="top"><span>${esc(b.label)}</span><span>${b.count} left</span></div>
          <div class="bar tall"><i style="width:${Math.round((b.count / totalLeft) * 100)}%"></i></div>
        </div>`
      )
      .join("") || `<p class="empty">Everything is done.</p>`;

    $("#cat-bars").innerHTML = v.categories
      .filter((c) => c.total)
      .map(
        (c) => `<div class="bar-row">
          <div class="top"><span>${esc(c.label)}</span><span>${c.done}/${c.total}</span></div>
          <div class="bar tall"><i style="width:${Math.round((c.done / c.total) * 100)}%"></i></div>
        </div>`
      )
      .join("");

    $("#closest-list").innerHTML = v.todo.slice(0, 5).map(row).join("") || `<p class="empty">Nothing left.</p>`;

    const first = v.history[0]?.at;
    const last = v.history[v.history.length - 1]?.at;
    const days = first && last ? Math.max(1, Math.round((new Date(last) - new Date(first)) / 86400000)) : null;
    const gained = v.todo.length && v.earned.length ? v.earned.length : 0;
    $("#pace-facts").innerHTML = `
      <dt>Snapshots</dt><dd>${v.history.length}</dd>
      <dt>Tracking since</dt><dd>${first ? new Date(first).toLocaleDateString() : "—"}</dd>
      <dt>Span</dt><dd>${days ? days + " d" : "—"}</dd>
      <dt>Unlocked so far</dt><dd>${gained}</dd>
      <dt>Still locked</dt><dd>${v.todo.length}</dd>
      <dt>Top bucket</dt><dd>${v.byBucket[0] ? esc(v.byBucket[0].label) : "—"}</dd>`;
  }

  /* ---------------- shell ---------------- */
  function render() {
    const d = state.data || {};
    const v = d.view;
    const hasData = v && v.user;

    show("#setup", !hasData);
    show("#app", !!hasData);
    if (d.error) setStatus(d.error, "err");
    if (!hasData) {
      $("#username").value = d.settings?.username || "";
      $("#setup-error").textContent = d.error || "";
      $("#who").textContent = "sorted by what is actually closest";
      return;
    }

    $("#who").textContent = `u/${v.user}` + (v.profile?.ageYears != null ? ` · ${v.profile.ageYears} y on Reddit` : "");
    for (const t of document.querySelectorAll(".tab")) t.classList.toggle("on", t.dataset.tab === state.tab);
    for (const id of ["overview", "karma", "streak", "achievements", "trophies", "analysis"]) {
      show(`#panel-${id}`, state.tab === id);
    }

    const run = d.lastRun;
    $("#source").textContent = v.capturedAt
      ? `updated ${new Date(v.capturedAt).toLocaleString()} · ${v.totals.done} of ${v.totals.total}` +
        (run?.via === "brave-extension" ? " · via Brave" : run?.via === "aeddit" ? " · Aeddit fallback" : "")
      : "";
    $("#open-aeddit").onclick = (e) => {
      e.preventDefault();
      window.book.open(`https://www.reddit.com/user/${encodeURIComponent(v.user)}/achievements/`);
    };

    if (state.tab === "overview") renderOverview(v);
    if (state.tab === "karma") renderKarma(v);
    if (state.tab === "streak") renderStreak(v);
    if (state.tab === "achievements") renderAchievements(v);
    if (state.tab === "trophies") renderTrophies(v);
    if (state.tab === "analysis") renderAnalysis(v);
  }

  async function load() {
    state.data = await window.book.state();
    render();
  }

  async function guarded(label, fn) {
    if (state.busy) return;
    state.busy = true;
    setStatus(label, "busy");
    $("#refresh").disabled = true;
    try {
      state.data = await fn();
      if (state.data?.error) setStatus(state.data.error, "err");
      else setStatus(`updated ${new Date().toLocaleTimeString()}`, "ok");
      render();
    } catch (err) {
      setStatus(String(err.message || err), "err");
    } finally {
      state.busy = false;
      $("#refresh").disabled = false;
    }
  }

  function refresh() {
    const username = ($("#username").value || state.data?.settings?.username || "").trim();
    return guarded("reading Reddit…", () => window.book.refresh(username));
  }

  document.addEventListener("DOMContentLoaded", async () => {
    $("#refresh").onclick = refresh;
    $("#save").onclick = refresh;
    $("#brave-login").onclick = () => {
      window.book.open("https://www.reddit.com/login/");
      setStatus("opened Reddit login in Brave — then press Sync in the extension", "busy");
    };
    $("#brave-sync").onclick = () => setStatus("waiting for Brave: extension icon → Sync now", "busy");
    $("#username").addEventListener("keydown", (e) => e.key === "Enter" && refresh());

    for (const tab of document.querySelectorAll(".tab")) {
      tab.onclick = () => {
        state.tab = tab.dataset.tab;
        render();
      };
    }
    for (const chip of document.querySelectorAll("#ach-filters .chip")) {
      chip.onclick = () => {
        state.filter = chip.dataset.filter;
        for (const c of document.querySelectorAll("#ach-filters .chip")) c.classList.toggle("on", c === chip);
        render();
      };
    }
    for (const btn of document.querySelectorAll("[data-goto]")) {
      btn.onclick = () => {
        state.tab = btn.dataset.goto;
        render();
      };
    }

    $("#gear").onclick = () => {
      const s = state.data?.settings || {};
      $("#set-username").value = s.username || "";
      $("#set-hour").value = s.reminderHour ?? 20;
      $("#settings").showModal();
    };
    $("#set-save").onclick = async (e) => {
      e.preventDefault();
      const username = $("#set-username").value.trim();
      const reminderHour = Math.max(0, Math.min(23, Number($("#set-hour").value) || 20));
      state.data = await window.book.settings({ username, reminderHour });
      $("#settings").close();
      render();
    };

    window.book.onProgress((text) => setStatus(text, "busy"));
    window.book.onIngested((next) => {
      if (next) state.data = next;
      render();
      setStatus("synced from Brave", "ok");
    });

    await load();
    if (state.data?.settings?.username && !state.data?.view?.user) refresh();
  });
})();
