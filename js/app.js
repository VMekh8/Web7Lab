(() => {
  "use strict";

  const block3 = document.getElementById("block3");
  const btnPlay = document.getElementById("btnPlay");

  const LS_KEY = "v15_events_local";
  const LS_SEQ_KEY = "v15_seq";

  const originalBlock3HTML = block3.innerHTML;

  const nowLocalISO = () => new Date().toISOString();
  const nowLocalMs = () => Date.now();

  const nextSeq = () => {
    const current = Number(localStorage.getItem(LS_SEQ_KEY) || "0");
    const next = current + 1;
    localStorage.setItem(LS_SEQ_KEY, String(next));
    return next;
  };

  const pushLocalEvent = (evt) => {
    const arr = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    arr.push(evt);
    localStorage.setItem(LS_KEY, JSON.stringify(arr));
  };

  const clearLocalEvents = () => {
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem(LS_SEQ_KEY);
  };

  async function sendImmediateToServer(evt) {
    const res = await fetch("php/log_event.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(evt)
    });
    if (!res.ok) throw new Error("Server log failed");
    return res.json(); 
  }

  async function flushLocalToServer(events) {
    const res = await fetch("php/flush_local.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events })
    });
    if (!res.ok) throw new Error("Flush failed");
    return res.json();
  }

  async function getServerEvents() {
    const res = await fetch("php/get_events.php", { method: "GET" });
    if (!res.ok) throw new Error("Get events failed");
    return res.json(); // { events: [...] }
  }

  let workEl = null;
  let canvas = null;
  let ctx = null;

  let btnStart = null;
  let btnReload = null;
  let btnClose = null;
  let msgRight = null;

  const R = 10;
  let animRunning = false;
  let tickTimer = null;

  const DIRS = [
    { dx: +1, dy: 0, name: "right" },
    { dx: 0, dy: +1, name: "down" },
    { dx: -1, dy: 0, name: "left" },
    { dx: 0, dy: -1, name: "up" }
  ];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function createCircle(color) {
    return {
      color,
      x: 0,
      y: 0,
      dirIndex: randInt(0, 3),
      step: 1
    };
  }

  const yellow = createCircle("yellow");
  const red = createCircle("red");

  function setRandomPositions() {
    const { w, h } = canvasSize();
    yellow.x = randInt(R, w - R);
    yellow.y = randInt(R, h - R);

    do {
      red.x = randInt(R, w - R);
      red.y = randInt(R, h - R);
    } while (distance(yellow, red) <= 2 * R + 2);

    yellow.step = 1;
    red.step = 1;
    yellow.dirIndex = randInt(0, 3);
    red.dirIndex = randInt(0, 3);
  }

  function canvasSize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);

    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    return { w, h };
  }

  function distance(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function draw() {
    const { w, h } = canvasSize();
    ctx.clearRect(0, 0, w, h);

    drawCircle(yellow);
    drawCircle(red);
  }

  function drawCircle(c) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, R, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.closePath();
  }

  async function logEvent(message, type) {
    const seq = nextSeq();

    const evt = {
      seq,
      type,
      message,

      localTimeISO: nowLocalISO(),
      localMs: nowLocalMs()
    };

    pushLocalEvent(evt);

    try {
      const serverResp = await sendImmediateToServer(evt);
      setRightMessage(`[${seq}] ${message} | local: ${evt.localTimeISO} | server: ${serverResp.serverTimeISO}`);
    } catch (e) {
      setRightMessage(`[${seq}] ${message} | local: ${evt.localTimeISO} | server: ERROR`);
    }
  }

  function setRightMessage(text) {
    if (msgRight) msgRight.textContent = text;
  }

  function stepCircle(c) {
    const { w, h } = canvasSize();

    c.dirIndex = (c.dirIndex + 1) % 4;
    let dir = DIRS[c.dirIndex];

    let nx = c.x + dir.dx * c.step;
    let ny = c.y + dir.dy * c.step;

    let touchedWall = false;

    if (nx - R < 0 || nx + R > w) {
      touchedWall = true;
      nx = c.x - dir.dx * c.step;
    }
    if (ny - R < 0 || ny + R > h) {
      touchedWall = true;
      ny = c.y - dir.dy * c.step;
    }

    c.x = Math.max(R, Math.min(w - R, nx));
    c.y = Math.max(R, Math.min(h - R, ny));

    c.step += 1;

    return touchedWall;
  }

  function tick() {
    if (!animRunning) return;

    const wallY = stepCircle(yellow);
    const wallR = stepCircle(red);

    draw();

    logEvent(`Step: Y(${Math.round(yellow.x)},${Math.round(yellow.y)}) R(${Math.round(red.x)},${Math.round(red.y)})`, "step");

    if (wallY) logEvent("Yellow touched wall -> direction inverted", "wall");
    if (wallR) logEvent("Red touched wall -> direction inverted", "wall");

    // зіткнення
    if (distance(yellow, red) <= 2 * R) {
      animRunning = false;
      stopTimer();
      logEvent("Collision detected -> animation stopped", "collision");
      swapStartToReload();
    }
  }

  function startTimer() {
    tickTimer = setInterval(tick, 40);
  }

  function stopTimer() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = null;
  }

  function swapStartToReload() {
    if (!btnStart || !btnReload) return;
    btnStart.style.display = "none";
    btnReload.style.display = "inline-block";
    btnStart.disabled = true;
  }

  function swapReloadToStart() {
    if (!btnStart || !btnReload) return;
    btnReload.style.display = "none";
    btnStart.style.display = "inline-block";
    btnStart.disabled = false;
  }

  function openWork() {
    block3.innerHTML = ""; 
    workEl = document.createElement("div");
    workEl.className = "work";

    const controls = document.createElement("div");
    controls.className = "controls";

    const leftControls = document.createElement("div");
    leftControls.className = "controls__left";

    btnClose = document.createElement("button");
    btnClose.className = "btn btn-danger";
    btnClose.type = "button";
    btnClose.textContent = "close";

    btnStart = document.createElement("button");
    btnStart.className = "btn btn-primary";
    btnStart.type = "button";
    btnStart.textContent = "start";

    btnReload = document.createElement("button");
    btnReload.className = "btn btn-secondary";
    btnReload.type = "button";
    btnReload.textContent = "reload";
    btnReload.style.display = "none";

    leftControls.append(btnClose, btnStart, btnReload);

    msgRight = document.createElement("div");
    msgRight.className = "controls__right";
    msgRight.textContent = "Події з'являтимуться тут…";

    controls.append(leftControls, msgRight);

    const anim = document.createElement("div");
    anim.className = "anim";

    canvas = document.createElement("canvas");
    canvas.id = "animCanvas";
    anim.append(canvas);

    workEl.append(controls, anim);
    block3.append(workEl);

    ctx = canvas.getContext("2d");

    clearLocalEvents();

    canvasSize();
    setRandomPositions();
    draw();

    btnClose.addEventListener("click", async () => {
      await logEvent("Button close clicked", "button");
      await closeWorkAndShowResults();
    });

    btnStart.addEventListener("click", async () => {
      await logEvent("Button start clicked", "button");
      btnStart.disabled = true;      
      animRunning = true;
      startTimer();
    });

    btnReload.addEventListener("click", async () => {
      await logEvent("Button reload clicked", "button");
      stopTimer();
      animRunning = false;
      setRandomPositions();
      draw();
      swapReloadToStart();            
    });
  }

  async function closeWorkAndShowResults() {
    stopTimer();
    animRunning = false;

    const localEvents = JSON.parse(localStorage.getItem(LS_KEY) || "[]");
    try {
      await flushLocalToServer(localEvents);
    } catch {  }

    let serverEvents = [];
    try {
      const resp = await getServerEvents();
      serverEvents = resp.events || [];
    } catch {
      serverEvents = [];
    }

    renderResults(serverEvents, localEvents);
  }

  function renderResults(serverEvents, localEvents) {
    block3.innerHTML = "";
    workEl = null;

    const wrap = document.createElement("div");
    wrap.className = "results";

    const title = document.createElement("h3");
    title.textContent = "Результати подій (Server vs LocalStorage)";

    const summary = document.createElement("div");
    summary.className = "summary";
    summary.innerHTML = buildSummaryHTML(serverEvents, localEvents);

    const table = document.createElement("table");
    table.innerHTML = `
      <thead>
        <tr>
          <th>Сервер (спосіб 1: негайне відправляння)</th>
          <th>LocalStorage (спосіб 2: акумуляція + фінальне відправляння)</th>
        </tr>
      </thead>
      <tbody>
        ${buildRows(serverEvents, localEvents)}
      </tbody>
    `;

    wrap.append(title, summary, table);
    block3.append(wrap);
  }

  function buildSummaryHTML(serverEvents, localEvents) {
    const s = calcTimeStats(serverEvents, "serverTimeISO", "serverMs");
    const l = calcTimeStats(localEvents, "localTimeISO", "localMs");

    const fmt = (x) => (Number.isFinite(x) ? `${x} ms` : "n/a");

    return `
      <div><b>Server:</b> events=${serverEvents.length}, start=${s.startISO || "n/a"}, end=${s.endISO || "n/a"}, duration=${fmt(s.durationMs)}</div>
      <div><b>Local:</b> events=${localEvents.length}, start=${l.startISO || "n/a"}, end=${l.endISO || "n/a"}, duration=${fmt(l.durationMs)}</div>
      <div style="margin-top:8px;">
        <b>Ідея порівняння:</b> Server час фіксується PHP на сервері, Local час фіксується браузером.
        Якщо сервер має інший timezone — буде зміщення в годинах (це і треба описати/виправити).
      </div>
    `;
  }

  function calcTimeStats(events, isoKey, msKey) {
    if (!events.length) return { startISO: null, endISO: null, durationMs: NaN };
    const sorted = [...events].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const start = Number(first[msKey]);
    const end = Number(last[msKey]);
    return {
      startISO: first[isoKey] || null,
      endISO: last[isoKey] || null,
      durationMs: (Number.isFinite(start) && Number.isFinite(end)) ? (end - start) : NaN
    };
  }

  function buildRows(serverEvents, localEvents) {
    const max = Math.max(serverEvents.length, localEvents.length);
    let html = "";

    for (let i = 0; i < max; i++) {
      html += "<tr>";
      html += `<td>${formatEventCell(serverEvents[i], true)}</td>`;
      html += `<td>${formatEventCell(localEvents[i], false)}</td>`;
      html += "</tr>";
    }
    return html;
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatEventCell(evt, isServer) {
    if (!evt) return "";
    const time = isServer ? evt.serverTimeISO : evt.localTimeISO;
    const ms = isServer ? evt.serverMs : evt.localMs;

    return `
      <div><b>#${escapeHtml(evt.seq)}</b> <i>${escapeHtml(evt.type)}</i></div>
      <div>${escapeHtml(evt.message)}</div>
      <div style="opacity:.85; margin-top:6px;">
        time: ${escapeHtml(time)}<br/>
        ms: ${escapeHtml(ms)}
      </div>
    `;
  }

  btnPlay.addEventListener("click", async () => {
    openWork();
    await logEvent("Button play clicked (work opened)", "button");
  });
})();
