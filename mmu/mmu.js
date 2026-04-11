let stats = { hit: 0, miss: 0, total: 0 };
const tlb = [];
let tlbCounter = 0;

function tr() {
  const pageSize  = parseInt(document.getElementById("ps").value, 10);
  const addrBits  = parseInt(document.getElementById("as").value, 10);
  const addrHex   = document.getElementById("addr").value.trim().replace(/^0x/i, "");

  let addr;
  try { addr = BigInt("0x" + (addrHex || "0")); }
  catch (e) { addr = 0n; }

  const offsetBits = Math.round(Math.log2(pageSize));
  const vpnBits    = addrBits - offsetBits;
  const offsetMask = BigInt(pageSize - 1);

  if (addr >= (1n << BigInt(addrBits))) {
    showToast(`Address exceeds ${addrBits}-bit space`, "error");
    return;
  }

  const vpn    = Number(addr >> BigInt(offsetBits));
  const offset = Number(addr & offsetMask);

  const tlbHit = tlb.find(x => x.vpn === vpn);
  stats.total++;
  tlbCounter++;
  let pfn;

  if (tlbHit) {
    stats.hit++;
    pfn = tlbHit.pfn;
    tlbHit.age = tlbCounter;
  } else {
    stats.miss++;
    // Mock page table lookup
    pfn = vpn % 64;
    if (tlb.length >= 8) tlb.sort((a, b) => a.age - b.age).shift();
    tlb.push({ vpn, pfn, valid: 1, dirty: 0, accessed: 1, age: tlbCounter });
  }

  const physAddr = BigInt(pfn) * BigInt(pageSize) + BigInt(offset);

  const addrBin  = addr.toString(2).padStart(addrBits, "0");
  const vpnBin   = addrBin.slice(0, vpnBits);
  const offBin   = addrBin.slice(vpnBits);

  document.getElementById("addrBreak").innerHTML = `
    <div style="font-family:var(--font-mono);font-size:.85rem;line-height:2.2">
      <div style="margin-bottom:.75rem">
        <span style="background:var(--accent-blue-dim);color:var(--accent-blue);padding:3px 8px;border-radius:4px;font-size:.8rem">${vpnBin}</span>
        <span style="background:var(--accent-cyan-dim);color:var(--accent-cyan);padding:3px 8px;border-radius:4px;margin-left:4px;font-size:.8rem">${offBin}</span>
      </div>
      <div style="color:var(--text-muted);font-size:.75rem">
        <span style="color:var(--accent-blue)">VPN</span> = ${vpn} &nbsp;(${vpnBits} bits)
        &nbsp;|&nbsp;
        <span style="color:var(--accent-cyan)">Offset</span> = ${offset} &nbsp;(${offsetBits} bits)
      </div>
      <div style="margin-top:.5rem">
        ${tlbHit
          ? `<span class="badge badge-green">TLB HIT</span> &nbsp;→&nbsp; PFN = ${pfn}`
          : `<span class="badge badge-red">TLB MISS</span> &nbsp;→&nbsp; Page table walk → PFN = ${pfn}`}
      </div>
      <div style="margin-top:.4rem;color:var(--accent-green);font-weight:600">
        Physical Address = 0x${physAddr.toString(16).toUpperCase().padStart(8, "0")}
      </div>
    </div>`;

  document.getElementById("tlbTable").innerHTML = `
    <table><thead><tr><th>VPN</th><th>PFN</th><th>Valid</th><th>Age</th></tr></thead>
    <tbody>${tlb.map(x => `
      <tr style="${x.vpn === vpn ? 'background:var(--accent-blue-dim)' : ''}">
        <td class="mono">${x.vpn}</td><td class="mono">${x.pfn}</td>
        <td>${x.valid ? '✓' : '✗'}</td><td class="mono">${x.age}</td>
      </tr>`).join("")}
    </tbody></table>`;

  animateCounter(document.getElementById("h"), stats.hit,  300);
  animateCounter(document.getElementById("m"), stats.miss, 300);
  animateCounter(document.getElementById("r"), Math.round((stats.hit / Math.max(1, stats.total)) * 100), 300, "", "%");
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("go")?.addEventListener("click", tr);
  document.getElementById("addr")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") tr();
  });
  document.getElementById("resetBtn")?.addEventListener("click", () => {
    tlb.length = 0;
    stats = { hit: 0, miss: 0, total: 0 };
    tlbCounter = 0;
    tr();
  });
  tr();
});
