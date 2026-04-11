const SYSCALLS = {
  fork:   { num:2,  cat:"Process", syntax:"pid_t fork(void)", desc:"Creates a new child process by duplicating the calling process. Returns 0 in child, child PID in parent, -1 on error.", params:[], ret:"pid_t — 0 in child, child PID in parent", effect:"New process created in process table. Both parent and child continue from next instruction.", sim(args){return {parent:`PID=${Math.floor(Math.random()*9000)+1000}`, child:"PID=0"}; } },
  exec:   { num:11, cat:"Process", syntax:"int execvp(const char *file, char *const argv[])", desc:"Replaces current process image with a new program. Does not return on success.", params:["file: program path","argv: argument vector"], ret:"int — -1 on error, no return on success", effect:"Current process image replaced. Code, data, heap, stack all replaced.", sim(args){return {result: args[0]||"/bin/ls loaded into process space"}; } },
  wait:   { num:7,  cat:"Process", syntax:"pid_t wait(int *wstatus)", desc:"Suspends execution of the calling process until one of its children terminates.", params:["wstatus: pointer to exit status (can be NULL)"], ret:"pid_t — PID of terminated child, -1 on error", effect:"Parent blocks in WAIT state until child exits. Child becomes zombie until wait() called.", sim(){ return {childPid: Math.floor(Math.random()*9000)+100, exitCode: 0}; } },
  open:   { num:5,  cat:"File",    syntax:"int open(const char *pathname, int flags, mode_t mode)", desc:"Opens a file and returns a file descriptor. Creates the file if O_CREAT is specified.", params:["pathname: path to file","flags: O_RDONLY | O_WRONLY | O_CREAT | O_TRUNC","mode: file permissions (e.g. 0644)"], ret:"int — file descriptor ≥ 0, or -1 on error", effect:"File descriptor allocated in process FD table. File opened in kernel.", sim(args){ return {fd: Math.floor(Math.random()*200)+3}; } },
  read:   { num:3,  cat:"File",    syntax:"ssize_t read(int fd, void *buf, size_t count)", desc:"Reads up to count bytes from file descriptor fd into the buffer starting at buf.", params:["fd: open file descriptor","buf: buffer to read into","count: max bytes to read"], ret:"ssize_t — bytes read, 0 on EOF, -1 on error", effect:"Data transferred from kernel buffer to user buffer. File position advances.", sim(args){ const n = Math.floor(Math.random()*512); return {bytesRead: n, eof: n===0}; } },
  write:  { num:4,  cat:"File",    syntax:"ssize_t write(int fd, const void *buf, size_t count)", desc:"Writes up to count bytes from buf to the file referred to by fd.", params:["fd: open file descriptor","buf: data to write","count: bytes to write"], ret:"ssize_t — bytes written, -1 on error", effect:"Data copied from user buffer to kernel. Written to storage on flush.", sim(args){ return {bytesWritten: args[2]||64}; } },
  close:  { num:6,  cat:"File",    syntax:"int close(int fd)", desc:"Closes a file descriptor, freeing it for reuse.", params:["fd: file descriptor to close"], ret:"int — 0 on success, -1 on error", effect:"File descriptor released. If last FD for file, kernel flushes buffers.", sim(){ return {result: "FD released, reference count decremented"}; } },
  mmap:   { num:90, cat:"Memory",  syntax:"void *mmap(void *addr, size_t length, int prot, int flags, int fd, off_t offset)", desc:"Maps files or devices into memory. Used for memory-mapped I/O and shared memory.", params:["addr: hint address (NULL=kernel chooses)","length: mapping size","prot: PROT_READ|PROT_WRITE","flags: MAP_SHARED|MAP_PRIVATE","fd: file descriptor","offset: file offset"], ret:"void* — address of mapping, MAP_FAILED on error", effect:"Virtual memory region created. Pages loaded on demand (demand paging).", sim(){ return {addr: `0x${(Math.floor(Math.random()*0xFFFF)+0x7F00).toString(16).toUpperCase()}000`}; } },
  getpid: { num:20, cat:"Info",    syntax:"pid_t getpid(void)", desc:"Returns the PID of the calling process. Never fails.", params:[], ret:"pid_t — always succeeds", effect:"No state change. Kernel reads from process control block.", sim(){ return {pid: Math.floor(Math.random()*32768)+1}; } },
  kill:   { num:37, cat:"Signal",  syntax:"int kill(pid_t pid, int sig)", desc:"Sends signal sig to process pid. A process can signal itself.", params:["pid: target PID","sig: signal number (e.g. SIGTERM=15, SIGKILL=9)"], ret:"int — 0 on success, -1 on error", effect:"Signal delivered to target process. Handler runs or default action (terminate, stop, etc.).", sim(args){ return {result: `Signal ${args[1]||15} sent to PID ${args[0]||1234}`}; } },
  pipe:   { num:42, cat:"IPC",     syntax:"int pipe(int pipefd[2])", desc:"Creates a pipe — a unidirectional data channel. pipefd[0] is read end, pipefd[1] is write end.", params:["pipefd: array of 2 ints to receive FDs"], ret:"int — 0 on success, -1 on error", effect:"Two new file descriptors created. Data written to [1] can be read from [0].", sim(){ return {readFd: 3, writeFd: 4}; } },
};

const CATEGORIES = [...new Set(Object.values(SYSCALLS).map(s => s.cat))];
let selectedCall = "fork";

function renderSidebar() {
  const sidebar = document.getElementById("scSidebar");
  if (!sidebar) return;
  sidebar.innerHTML = CATEGORIES.map(cat => `
    <div style="margin-bottom:1rem">
      <div class="section-label" style="margin-bottom:.35rem">${cat}</div>
      ${Object.entries(SYSCALLS).filter(([,s]) => s.cat === cat).map(([name, s]) => `
        <div class="sc-item ${name === selectedCall ? 'active' : ''}" onclick="selectCall('${name}')" style="padding:.45rem .75rem;border-radius:var(--r-sm);cursor:pointer;font-size:.85rem;font-family:var(--font-mono);transition:all .15s;${name === selectedCall ? 'background:var(--accent-blue-dim);color:var(--accent-blue);font-weight:600' : 'color:var(--text-secondary)'}">
          ${name}()
          <span style="float:right;font-size:.68rem;color:var(--text-muted)">#${s.num}</span>
        </div>`).join("")}
    </div>`).join("");
}

window.selectCall = function(name) {
  selectedCall = name;
  renderSidebar();
  renderDetail();
};

function renderDetail() {
  const sc = SYSCALLS[selectedCall];
  if (!sc) return;
  const detailEl = document.getElementById("scDetail");
  if (!detailEl) return;
  detailEl.innerHTML = `
    <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1.25rem;flex-wrap:wrap">
      <h2 style="font-family:var(--font-mono);font-size:1.4rem;font-weight:700">${selectedCall}()</h2>
      <span class="badge badge-gray">#${sc.num}</span>
      <span class="badge badge-blue">${sc.cat}</span>
    </div>

    <div style="background:var(--bg-sunken);border-radius:var(--r-md);padding:.85rem 1rem;margin-bottom:1rem;font-family:var(--font-mono);font-size:.85rem;color:var(--accent-cyan)">
      ${sc.syntax}
    </div>

    <p style="color:var(--text-secondary);line-height:1.75;margin-bottom:1rem">${sc.desc}</p>

    ${sc.params.length ? `
    <div style="margin-bottom:1rem">
      <div class="section-label" style="margin-bottom:.5rem">Parameters</div>
      ${sc.params.map(p => `<div style="font-size:.83rem;padding:.3rem 0;border-bottom:1px solid var(--border-subtle);font-family:var(--font-mono)">${p}</div>`).join("")}
    </div>` : ""}

    <div style="margin-bottom:1rem">
      <div class="section-label" style="margin-bottom:.35rem">Return Value</div>
      <div style="font-size:.83rem;color:var(--text-secondary)">${sc.ret}</div>
    </div>

    <div style="margin-bottom:1.25rem">
      <div class="section-label" style="margin-bottom:.35rem">Kernel Effect</div>
      <div style="font-size:.83rem;color:var(--text-secondary)">${sc.effect}</div>
    </div>

    <div class="card" style="background:var(--bg-elevated)">
      <div class="section-label" style="margin-bottom:.75rem">Interactive Demo</div>
      <div style="margin-bottom:.75rem">
        <div id="modeViz" class="mode-viz">
          <div class="mode-layer user-mode">User Mode &nbsp;<span class="badge badge-blue">Ring 3</span></div>
          <div class="mode-arrow" id="modeArrow">⬇ syscall trap</div>
          <div class="mode-layer kernel-mode">Kernel Mode &nbsp;<span class="badge badge-purple">Ring 0</span></div>
        </div>
      </div>
      <div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap">
        <input id="scArg0" class="form-input form-mono" placeholder="arg1" style="width:120px">
        <input id="scArg1" class="form-input form-mono" placeholder="arg2" style="width:120px">
        <input id="scArg2" class="form-input form-mono" placeholder="arg3" style="width:120px">
        <button class="btn btn-primary" id="execSc">Execute</button>
      </div>
      <div id="scOutput" style="margin-top:.75rem;min-height:60px;font-family:var(--font-mono);font-size:.83rem;color:var(--text-secondary)"></div>
    </div>`;

  document.getElementById("execSc").addEventListener("click", () => {
    const args = ["scArg0","scArg1","scArg2"].map(id => document.getElementById(id)?.value);
    const result = sc.sim(args);
    // Animate mode transition
    const arrow = document.getElementById("modeArrow");
    arrow.style.color = "var(--accent-orange)";
    arrow.textContent = "TRAP — executing in kernel...";
    setTimeout(() => {
      arrow.style.color = "var(--accent-green)";
      arrow.textContent = "↑ RETURN to user space";
      document.getElementById("scOutput").innerHTML =
        `<span class="badge badge-green">COMPLETED</span><br>` +
        Object.entries(result).map(([k,v]) => `<span style="color:var(--text-muted)">${k}:</span> ${v}`).join("<br>");
    }, 600);
    setTimeout(() => { arrow.style.color = ""; arrow.textContent = "⬇ syscall trap"; }, 2000);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderSidebar();
  renderDetail();
});
