let speedVal = 3, isRunning = false;
let rec = [];

// Helper to log traces
function logTrace(msg, isSuccess = false, isError = false) {
  const logEl = document.getElementById("log");
  if (!logEl) return;
  const time = new Date().toLocaleTimeString("en", { hour12: false });
  const color = isSuccess ? "var(--accent-green)" : isError ? "var(--accent-red)" : "var(--accent-blue)";
  logEl.innerHTML += `<div style="color:${color}; border-left:2px solid ${color}; padding-left:6px; margin-bottom:4px; font-family:var(--font-mono); font-size:.8rem;">[${time}] ${msg}</div>`;
  logEl.scrollTop = logEl.scrollHeight;
}

function render() {
  const m = document.getElementById("method").value;
  const v = document.getElementById("viz");
  if (!v) return;
  
  // Sort records for sequential / ISAM / B-tree representations
  const list = [...rec].sort((a,b) => a.k - b.k);
  
  if (m === "Sequential") {
    v.innerHTML = `<div style="display:flex; flex-wrap:wrap; gap:.5rem">` + 
      list.map(r => `<div class="chip mono" id="seq-${r.k}" style="transition:background .3s">[${r.k} | ${r.d}]</div>`).join("") + 
      `</div>`;
  } else if (m === "ISAM") {
    // Top-level index blocks (every 3 elements)
    const indexes = list.filter((_, i) => i % 3 === 0);
    v.innerHTML = `
      <div style="margin-bottom:1rem">
        <div class="section-label" style="font-size:.7rem">Sparse Index</div>
        <div style="display:flex; flex-wrap:wrap; gap:.5rem">
          ${indexes.map(r => `<div class="chip mono" id="isam-idx-${r.k}" style="background:var(--bg-elevated); border-color:var(--accent-purple)">Idx: ≥ ${r.k}</div>`).join("")}
        </div>
      </div>
      <div>
        <div class="section-label" style="font-size:.7rem">Data Blocks</div>
        <div style="display:flex; flex-wrap:wrap; gap:.5rem">
          ${list.map(r => `<div class="chip mono" id="isam-data-${r.k}">[${r.k} | ${r.d}]</div>`).join("")}
        </div>
      </div>`;
  } else if (m === "Hashed") {
    // 5 buckets
    v.innerHTML = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:1rem;">` + 
      Array.from({length: 5}, (_, b) => {
        const bucketRecs = rec.filter(r => r.k % 5 === b);
        return `
          <div style="background:var(--bg-elevated); padding:.75rem; border-radius:6px; border:1px solid var(--border-subtle)">
            <div class="mono" style="margin-bottom:.5rem; color:var(--text-muted); font-size:.75rem" id="hash-b-${b}">Bucket ${b}</div>
            <div style="display:flex; flex-direction:column; gap:.3rem">
              ${bucketRecs.length ? bucketRecs.map(r => `<div class="chip mono" id="hash-rec-${r.k}" style="font-size:.7rem">[${r.k} | ${r.d}]</div>`).join("") : `<span style="font-size:.7rem; color:var(--text-muted)">Empty</span>`}
            </div>
          </div>`;
      }).join("") + `</div>`;
  } else if (m === "B-Tree") {
    // Mock 2-level B-tree representation for visualization
    const rootNodes = list.filter((_, i) => i % 5 === 0).map(r => r.k);
    v.innerHTML = `
      <div style="display:flex; flex-direction:column; align-items:center; gap:2rem">
        <div style="text-align:center">
          <div class="section-label" style="font-size:.7rem">Root Node</div>
          <div class="chip mono" id="btree-root" style="border-color:var(--accent-blue)">[ ${rootNodes.join(" | ")} ]</div>
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:1rem; justify-content:center">
          ${rootNodes.map((rn, idx) => {
            const nextRn = rootNodes[idx + 1] || Infinity;
            const children = list.filter(r => r.k >= rn && r.k < nextRn);
            return `<div class="chip mono" id="btree-leaf-${rn}">[ ${children.map(c => c.k).join(" | ")} ]</div>`;
          }).join("")}
        </div>
      </div>`;
  }
}

// Ensure highlight flashes briefly or stays according to isFinal
async function highlight(id, isFinal, isError) {
  const el = document.getElementById(id);
  if (!el) return;
  const originalBg = el.style.background;
  el.style.background = isError ? "var(--accent-red-dim)" : (isFinal ? "var(--accent-green-dim)" : "var(--accent-blue-dim)");
  el.style.borderColor = isError ? "var(--accent-red)" : (isFinal ? "var(--accent-green)" : "var(--accent-blue)");
  await sleep(getDelay(speedVal));
  if (!isFinal && !isError) {
    el.style.background = originalBg;
    el.style.borderColor = "";
  }
}

async function traceSequential(target) {
  const list = [...rec].sort((a,b) => a.k - b.k);
  let l = 0, r = list.length - 1;
  logTrace(`Starting Binary Search for ${target}...`);
  while (l <= r) {
    if (!isRunning) return;
    const m = Math.floor((l + r) / 2);
    const midKey = list[m].k;
    logTrace(`Checking index ${m} (key=${midKey})`);
    
    if (midKey === target) {
      logTrace(`Found ${target} at index ${m}!`, true);
      await highlight(`seq-${midKey}`, true, false);
      showToast(`Success: Found ${target}`, "success");
      return;
    }
    
    await highlight(`seq-${midKey}`, false, false);
    
    if (midKey < target) {
      logTrace(`${midKey} < ${target}, searching right half`);
      l = m + 1;
    } else {
      logTrace(`${midKey} > ${target}, searching left half`);
      r = m - 1;
    }
  }
  logTrace(`Search exhausted. Key ${target} not found.`, false, true);
  showToast(`Not Found: ${target}`, "error");
}

async function traceISAM(target) {
  const list = [...rec].sort((a,b) => a.k - b.k);
  const indexes = list.filter((_, i) => i % 3 === 0);
  logTrace(`Searching ISAM sparse index for ${target}...`);
  
  let blockStartKey = indexes[0]?.k;
  for (let i = 0; i < indexes.length; i++) {
    if (!isRunning) return;
    const idxKey = indexes[i].k;
    logTrace(`Comparing with Index Key: ${idxKey}`);
    await highlight(`isam-idx-${idxKey}`, false, false);
    
    if (target >= idxKey) {
      blockStartKey = idxKey; // Best candidate block so far
    } else {
      break; // Overshot
    }
  }
  
  logTrace(`Target should be in data block starting with ${blockStartKey}`);
  const blockIdx = list.findIndex(r => r.k === blockStartKey);
  for (let i = blockIdx; i < blockIdx + 3 && i < list.length; i++) {
    if (!isRunning) return;
    const dKey = list[i].k;
    logTrace(`Scanning data records: checking ${dKey}`);
    
    if (dKey === target) {
      logTrace(`Found ${target} in ISAM mapped record!`, true);
      await highlight(`isam-data-${dKey}`, true, false);
      showToast(`Success: Found ${target}`, "success");
      return;
    }
    await highlight(`isam-data-${dKey}`, false, false);
  }
  logTrace(`Key ${target} not found in mapped data block.`, false, true);
  showToast(`Not Found: ${target}`, "error");
}

async function traceHashed(target) {
  logTrace(`Hashing key ${target}...`);
  await sleep(getDelay(speedVal));
  const hash = target % 5;
  logTrace(`Hash(${target}) = ${target} % 5 = Bucket ${hash}`);
  await highlight(`hash-b-${hash}`, false, false);
  
  const bucketRecs = rec.filter(r => r.k % 5 === hash);
  for (const r of bucketRecs) {
    if (!isRunning) return;
    logTrace(`Scanning Bucket ${hash}: checking ${r.k}`);
    if (r.k === target) {
      logTrace(`Found ${target} in Bucket ${hash}!`, true);
      await highlight(`hash-rec-${r.k}`, true, false);
      showToast(`Success: Found ${target}`, "success");
      return;
    }
    await highlight(`hash-rec-${r.k}`, false, false);
  }
  logTrace(`Key ${target} not found in Bucket ${hash}.`, false, true);
  showToast(`Not Found: ${target}`, "error");
}

async function traceBTree(target) {
  const list = [...rec].sort((a,b) => a.k - b.k);
  const rootNodes = list.filter((_, i) => i % 5 === 0).map(r => r.k);
  
  logTrace(`Searching B-Tree Root Node...`);
  await highlight(`btree-root`, false, false);
  
  let leafKey = rootNodes[0];
  for (let i = 0; i < rootNodes.length; i++) {
    if (!isRunning) return;
    const rn = rootNodes[i];
    logTrace(`Checking branch key ${rn}`);
    if (target >= rn) leafKey = rn;
    else break;
  }
  
  logTrace(`Traversing to leaf node starting with ${leafKey}`);
  await highlight(`btree-leaf-${leafKey}`, false, false);
  
  const nextRn = rootNodes[rootNodes.indexOf(leafKey) + 1] || Infinity;
  const children = list.filter(r => r.k >= leafKey && r.k < nextRn);
  
  for (const c of children) {
    if (!isRunning) return;
    logTrace(`Scanning leaf elements: checking ${c.k}`);
    if (c.k === target) {
      logTrace(`Found ${target} in B-Tree Leaf!`, true);
      await highlight(`btree-leaf-${leafKey}`, true, false);
      showToast(`Success: Found ${target}`, "success");
      return;
    }
  }
  logTrace(`Key ${target} not found in leaf block.`, false, true);
  showToast(`Not Found: ${target}`, "error");
}

async function doTrace() {
  if (isRunning) return;
  const target = parseInt(document.getElementById("s").value, 10);
  if (isNaN(target)) return showToast("Enter a valid search key", "error");
  if (!rec.length) return showToast("File is empty", "error");
  
  document.getElementById("log").innerHTML = "";
  render(); // Reset colors
  
  isRunning = true;
  document.getElementById("find").disabled = true;
  
  const m = document.getElementById("method").value;
  try {
    if (m === "Sequential") await traceSequential(target);
    else if (m === "ISAM") await traceISAM(target);
    else if (m === "Hashed") await traceHashed(target);
    else if (m === "B-Tree") await traceBTree(target);
  } finally {
    isRunning = false;
    document.getElementById("find").disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("speedRange")?.addEventListener("input", e => {
    speedVal = parseInt(e.target.value, 10);
    const l = document.getElementById("speedLabel");
    if (l) l.textContent = `${speedVal}x`;
  });
  
  document.getElementById("add")?.addEventListener("click", () => {
    if (isRunning) return;
    const k = parseInt(document.getElementById('k').value, 10);
    const d = document.getElementById('d').value;
    if (isNaN(k)) return showToast("Invalid key", "error");
    if (rec.some(r => r.k === k)) return showToast("Key already exists", "error");
    rec.push({k, d: d || `data_${k}`});
    render();
    showToast(`Added [${k}|${d || `data_${k}`}]`, "success");
  });
  
  document.getElementById("rand")?.addEventListener("click", () => {
    if (isRunning) return;
    rec = [];
    const keys = new Set();
    while (keys.size < 15) keys.add(Math.floor(Math.random() * 99) + 1);
    for (const k of keys) rec.push({k, d: `rec${k}`});
    render();
    showToast("Generated 15 random records", "info");
  });
  
  document.getElementById("resetBtn")?.addEventListener("click", () => {
    if (isRunning) return;
    rec = [];
    document.getElementById("log").innerHTML = "";
    render();
  });
  
  document.getElementById("method")?.addEventListener("change", () => {
    if (isRunning) return;
    document.getElementById("log").innerHTML = "";
    render();
  });
  
  document.getElementById("s")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") doTrace();
  });
  
  document.getElementById("find")?.addEventListener("click", doTrace);
  
  // Start with some data natively
  document.getElementById("rand")?.click();
});
