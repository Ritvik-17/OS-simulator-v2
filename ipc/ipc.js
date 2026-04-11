let speedVal = 3, pipeQ = [], msgQueue = [], sharedMem = Array(8).fill(null), sigLog = [];
let pipeRunning = false;

// ─── PIPES ───────────────────────────────────────────────────────
function pipeDraw() {
  const fill = (pipeQ.length / 8) * 100;
  document.getElementById("pipeBuf").innerHTML = Array.from({length: 8}, (_, i) => {
    const v = pipeQ[i];
    return `<div class="slot ${v !== undefined ? 'full' : ''}">${v !== undefined ? v : ''}</div>`;
  }).join("");
  document.getElementById("pipeFill").style.width = `${fill}%`;
  document.getElementById("pipeCount").textContent = `${pipeQ.length}/8`;
}
function pipeWrite() {
  if (pipeQ.length >= 8) { showToast("Pipe FULL — writer blocks", "warning"); return; }
  const v = Math.floor(Math.random() * 100);
  pipeQ.push(v);
  document.getElementById("pipeLog").innerHTML += `<div style="color:var(--accent-green)">WRITE: ${v}</div>`;
  pipeDraw();
}
function pipeRead() {
  if (!pipeQ.length) { showToast("Pipe EMPTY — reader blocks", "warning"); return; }
  const v = pipeQ.shift();
  document.getElementById("pipeLog").innerHTML += `<div style="color:var(--accent-blue)">READ:  ${v}</div>`;
  pipeDraw();
}
async function pipeAuto() {
  pipeRunning = !pipeRunning;
  while (pipeRunning) {
    Math.random() > 0.4 ? pipeWrite() : pipeRead();
    await sleep(getDelay(speedVal));
  }
}

// ─── MESSAGE QUEUE ────────────────────────────────────────────────
function mqEnqueue() {
  const msg  = document.getElementById("mqMsg").value.trim() || "MSG";
  const pri  = parseInt(document.getElementById("mqPri").value, 10) || 1;
  msgQueue.push({ msg, pri, id: Date.now() });
  msgQueue.sort((a, b) => b.pri - a.pri); // priority queue
  mqDraw();
}
function mqDequeue() {
  if (!msgQueue.length) { showToast("Queue empty", "warning"); return; }
  const m = msgQueue.shift();
  showToast(`Received: "${m.msg}" (priority ${m.pri})`, "success");
  mqDraw();
}
function mqDraw() {
  document.getElementById("mqViz").innerHTML = msgQueue.length === 0
    ? `<div style="color:var(--text-muted);padding:1rem;text-align:center">Queue empty</div>`
    : msgQueue.map(m => `
        <div style="display:flex;align-items:center;gap:.5rem;padding:.4rem .75rem;border-bottom:1px solid var(--border-subtle)">
          <span class="badge badge-purple">${m.pri}</span>
          <span style="font-size:.85rem">${m.msg}</span>
        </div>`).join("");
}

// ─── SHARED MEMORY ────────────────────────────────────────────────
function shmWrite(i) {
  const val = Math.floor(Math.random() * 999);
  sharedMem[i] = val;
  shmDraw();
  document.getElementById("shmLog").innerHTML += `<div style="color:var(--accent-green)">P${Math.floor(Math.random()*3)} WRITE cell[${i}] = ${val}</div>`;
}
function shmRead(i) {
  document.getElementById("shmLog").innerHTML += `<div style="color:var(--accent-blue)">P${Math.floor(Math.random()*3)} READ  cell[${i}] = ${sharedMem[i] ?? '—'}</div>`;
}
function shmDraw() {
  document.getElementById("shmGrid").innerHTML = sharedMem.map((v, i) => `
    <div class="frame-box" style="cursor:pointer;min-width:70px" onclick="shmRead(${i})" ondblclick="shmWrite(${i})" title="Click to read, double-click to write">
      <div style="font-size:.62rem;color:var(--text-muted)">Cell ${i}</div>
      <div class="frame-val" style="font-size:1rem">${v !== null ? v : '—'}</div>
    </div>`).join("");
}

// ─── SIGNALS ─────────────────────────────────────────────────────
const SIGNALS = [
  { name:"SIGKILL", num:9,  desc:"Terminate immediately (unblockable)" },
  { name:"SIGTERM", num:15, desc:"Request graceful termination" },
  { name:"SIGINT",  num:2,  desc:"Interrupt from keyboard (Ctrl+C)" },
  { name:"SIGSTOP", num:19, desc:"Pause process (unblockable)" },
  { name:"SIGCONT", num:18, desc:"Resume paused process" },
  { name:"SIGUSR1", num:10, desc:"User-defined signal 1" },
  { name:"SIGUSR2", num:12, desc:"User-defined signal 2" },
  { name:"SIGCHLD", num:17, desc:"Child process stopped or terminated" },
  { name:"SIGPIPE", num:13, desc:"Broken pipe — write to closed pipe" },
  { name:"SIGALRM", num:14, desc:"Alarm clock — timer expired" },
];
const sigResponses = {
  SIGKILL: { color:"var(--accent-red)",   label:"KILLED",  effect:"Process terminates immediately" },
  SIGTERM: { color:"var(--accent-orange)", label:"TERM",   effect:"Process handles graceful shutdown" },
  SIGINT:  { color:"var(--accent-orange)", label:"INTR",   effect:"Process interrupted (like Ctrl+C)" },
  SIGSTOP: { color:"var(--accent-blue)",   label:"STOPPED",effect:"Process suspended — waiting SIGCONT" },
  SIGCONT: { color:"var(--accent-green)",  label:"RESUMED",effect:"Process resumes execution" },
  SIGUSR1: { color:"var(--accent-purple)", label:"USR1",   effect:"Custom handler invoked" },
  SIGUSR2: { color:"var(--accent-purple)", label:"USR2",   effect:"Custom handler invoked" },
  SIGCHLD: { color:"var(--accent-cyan)",   label:"CHILD",  effect:"Parent notified of child state change" },
  SIGPIPE: { color:"var(--accent-red)",    label:"PIPE",   effect:"Write failed — pipe closed" },
  SIGALRM: { color:"var(--accent-orange)", label:"ALARM",  effect:"Alarm handler fires" },
};
function sendSignal() {
  const sigName = document.getElementById("sigSel").value;
  const target  = document.getElementById("sigTarget").value;
  const resp    = sigResponses[sigName] || { color:"var(--accent-blue)", label:"SIG", effect:"Signal delivered" };
  const entry   = `<div style="padding:.5rem;border-left:3px solid ${resp.color};margin-bottom:.5rem">
    <div style="font-family:var(--font-mono);font-weight:700;color:${resp.color}">${sigName} → ${target}</div>
    <div style="font-size:.78rem;color:var(--text-muted)">${resp.effect}</div>
  </div>`;
  document.getElementById("sigLog").innerHTML = entry + document.getElementById("sigLog").innerHTML;
  document.getElementById("sigBadge").innerHTML = `<span class="badge" style="background:${resp.color}20;color:${resp.color};border:1px solid ${resp.color}">${resp.label}</span>`;
}

// ─── TAB SWITCHING ────────────────────────────────────────────────
function ipcSwitchTab(tab) {
  document.querySelectorAll(".ipc-tab-content").forEach(el => el.style.display = "none");
  document.getElementById(`ipc-${tab}`).style.display = "block";
  document.querySelectorAll(".ipc-tabs .tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".ipc-tabs .tab-btn").forEach(b => b.addEventListener("click", () => ipcSwitchTab(b.dataset.tab)));
  // Pipes
  document.getElementById("pipeWrite").addEventListener("click", pipeWrite);
  document.getElementById("pipeRead").addEventListener("click", pipeRead);
  document.getElementById("pipeAuto").addEventListener("click", pipeAuto);
  document.getElementById("pipeReset").addEventListener("click", () => { pipeQ = []; pipeDraw(); });
  // Message Queue
  document.getElementById("mqEnq").addEventListener("click", mqEnqueue);
  document.getElementById("mqDeq").addEventListener("click", mqDequeue);
  // Shared Memory
  shmDraw();
  document.getElementById("shmReset").addEventListener("click", () => { sharedMem.fill(null); shmDraw(); });
  // Signals
  document.getElementById("sigSend").addEventListener("click", sendSignal);
  document.getElementById("sigTable").innerHTML = SIGNALS.map(s =>
    `<tr><td class="mono">${s.name}</td><td class="mono">${s.num}</td><td style="font-size:.8rem">${s.desc}</td></tr>`).join("");
  // Speed
  document.getElementById("speedRange")?.addEventListener("input", e => {
    speedVal = parseInt(e.target.value, 10);
    document.getElementById("speedLabel").textContent = `${speedVal}x`;
  });
  pipeDraw(); mqDraw();
});
