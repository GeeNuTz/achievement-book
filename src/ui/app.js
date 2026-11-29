/* Achievement Book — renderer. No framework, no build step. */
(() => {
  const $ = (sel) => document.querySelector(sel);
  const state = { data: null, tab: "todo", busy: false };

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

  function setStatus(text, kind) {
    const el = $("#status");
    el.textContent = text || "";
    el.className = "status " + (kind || "");
  }

  function show(id, on = true) {
    $(id).classList.toggle("hidden", !on);
  }

  function render() {
    const d = state.data || {};
    const view = d.view;
    const hasData = view && view.user;

    show("#setup", !hasData);
    show("#summary", !!hasData);
    show("#tabs", !!hasData);
    if (d.error) setStatus(d.error, "err");

    if (!hasData) {
      $("#username").value = d.settings?.username || "";
      $("#setup-error").textContent = d.error || d.signInError || "";
      $("#who").textContent = "Sign in once — then the book fills itself";
      return;
    }

    $("#who").textContent = `u/${view.user}`;
    $("#streak").textContent = view.streak.current ? plural(view.streak.current, "day") : "—";
    const next = view.streak.next?.[0];
    $("#streak-note").textContent = next
      ? `${next.name} — ${String(next.toGo || "").toLowerCase()}${next.expected ? ` · ${next.expected.replace(/^expected /i, "~")}` : ""}`
      : "next milestone unknown";
    $("#done").textContent = `${view.totals.done} / ${view.totals.total}`;
    $("#done-note").textContent = `${view.totals.percent}% collected · ${d.bestStreak || view.streak.current} best streak seen`;
    $("#bar").style.width = `${view.totals.percent}%`;

    const first = view.todo[0];
    $("#next-name").textContent = first ? first.name : "all done";
    $("#next-note").textContent = first ? `${first.remainingLabel}${first.due ? ` · ~${first.due}` : ""}` : "";

    const pf = d.view?.profile || null;
    if (pf) {
      show("#profile", true);
      $("#pf-karma").textContent = pf.karma == null ? "—" : pf.karma.toLocaleString("en-US");
      $("#pf-contrib").textContent = pf.contributions == null ? "—" : pf.contributions.toLocaleString("en-US");
      $("#pf-age").textContent = pf.ageYears == null ? "—" : `${pf.ageYears} y`;
      $("#pf-trophies").textContent = (pf.trophies || []).length ? `${(pf.trophies || []).length}` : "0";
      $("#pf-mods").textContent = (pf.moderates || []).length ? pf.moderates.map((m) => `r/${m}`).join(", ") : "none";
      $("#pf-trophies").title = (pf.trophies || []).join(", ");
    } else {
      show("#profile", false);
    }

    const run = d.lastRun;
    $("#source").textContent = view.capturedAt
      ? `updated ${new Date(view.capturedAt).toLocaleString()} · ${view.totals.done} of ${view.totals.total}` +
        (run && run.signedIn ? " · signed in · source: reddit" : " · source: aeddit fallback")
      : "";
    $("#open-aeddit").textContent = "Open on Reddit";
    $("#open-aeddit").onclick = (e) => {
      e.preventDefault();
      window.book.open(`https://www.reddit.com/user/${encodeURIComponent(view.user)}/achievements/`);
    };

    renderTodo(view);
    renderEarned(view);
    renderCats(view);

    for (const tab of document.querySelectorAll(".tab")) tab.classList.toggle("on", tab.dataset.tab === state.tab);
    show("#panel-todo", state.tab === "todo");
    show("#panel-earned", state.tab === "earned");
    show("#panel-cats", state.tab === "cats");
  }

  function renderTodo(view) {
    const groups = new Map();
    for (const row of view.todo) {
      if (!groups.has(row.bucketLabel)) groups.set(row.bucketLabel, []);
      groups.get(row.bucketLabel).push(row);
    }
    if (!groups.size) {
      $("#panel-todo").innerHTML = `<p class="empty">Everything in the catalogue is unlocked.</p>`;
      return;
    }

    const parts = [];
    for (const [label, rows] of groups) {
      parts.push(`<h2 class="group">${esc(label)} <span class="count">${rows.length}</span></h2><div class="list">`);
      for (const row of rows) {
        const pct =
          row.progress && row.progress.goal
            ? `<div class="mini"><i style="width:${Math.min(100, Math.round((row.progress.current / row.progress.goal) * 100))}%"></i></div>`
            : "";
        parts.push(`
          <article class="item">
            <div class="grow">
              <div class="titleline"><b>${esc(row.name)}</b><span class="tag">${esc(row.categoryLabel)}</span></div>
              <p class="muted small">${esc(row.requirement)}</p>
              ${pct}
            </div>
            <div class="right">
              <span class="pill">${esc(row.remainingLabel)}</span>
              ${row.due ? `<span class="muted small">~${esc(row.due)}</span>` : ""}
            </div>
          </article>`);
      }
      parts.push(`</div>`);
    }
    $("#panel-todo").innerHTML = parts.join("");
  }

  function renderEarned(view) {
    if (!view.earned.length) {
      $("#panel-earned").innerHTML = `<p class="empty">No achievements recorded yet.</p>`;
      return;
    }
    $("#panel-earned").innerHTML =
      `<h2 class="group">Unlocked <span class="count">${view.earned.length}</span></h2><div class="list">` +
      view.earned
        .map(
          (e) => `
        <article class="item">
          <div class="grow">
            <div class="titleline"><b>${esc(e.name)}</b></div>
            <p class="muted small">${esc(e.category || "")}</p>
          </div>
          <div class="right"><span class="muted small">${esc(e.unlocked || "date unknown")}</span></div>
        </article>`
        )
        .join("") +
      `</div>`;
  }

  function renderCats(view) {
    $("#panel-cats").innerHTML = view.categories
      .filter((c) => c.total > 0)
      .map((c) => {
        const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
        return `
        <article class="item cat">
          <div class="grow">
            <div class="titleline"><b>${esc(c.label)}</b><span class="muted small">${c.done} / ${c.total}${c.hidden ? " — seen only by moderators" : ""}</span></div>
            <div class="bar"><i style="width:${pct}%"></i></div>
          </div>
          <div class="right"><span class="pill">${pct}%</span></div>
        </article>`;
      })
      .join("");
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

  function signIn() {
    return guarded("waiting for the Reddit login window…", async () => {
      const next = await window.book.signIn();
      if (next?.error) return next;
      const after = await window.book.refresh(next.settings?.username);
      return after;
    });
  }

  function refresh() {
    const username = ($("#username").value || state.data?.settings?.username || "").trim();
    return guarded("fetching…", () => window.book.refresh(username));
  }

  document.addEventListener("DOMContentLoaded", async () => {
    $("#refresh").onclick = refresh;
    $("#signin").onclick = signIn;
    $("#save").onclick = refresh;
    $("#username").addEventListener("keydown", (e) => {
      if (e.key === "Enter") refresh();
    });

    for (const tab of document.querySelectorAll(".tab")) {
      tab.onclick = () => {
        state.tab = tab.dataset.tab;
        render();
      };
    }

    $("#gear").onclick = () => {
      const settings = state.data?.settings || {};
      $("#set-username").value = settings.username || "";
      $("#set-hour").value = settings.reminderHour ?? 20;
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
    await load();
    // A username with no snapshot yet means first run: fetch once, automatically.
    if (state.data?.settings?.username && !state.data?.view?.user) refresh();
  });
})();
