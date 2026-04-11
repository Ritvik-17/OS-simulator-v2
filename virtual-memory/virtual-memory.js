function simulateDemandPaging(refs,numFrames,policy='LRU'){const frames=Array(numFrames).fill(null);const last=Array(numFrames).fill(-1);let faults=0,hits=0;const out=[];for(let i=0;i<refs.length;i++){const p=refs[i];let pos=frames.indexOf(p),event='hit';if(pos!==-1){hits++;last[pos]=i;}else{faults++;event='fault';pos=frames.indexOf(null);if(pos===-1){if(policy==='LRU')pos=last.indexOf(Math.min(...last));else pos=i%numFrames;}frames[pos]=p;last[pos]=i;}out.push({i,page:p,event,frames:[...frames],faults,hits});}return out;}
function drawThrashingCurve(canvasId,currentDegree){const cv=document.getElementById(canvasId);const ctx=cv.getContext('2d');const W=cv.width,H=cv.height;ctx.clearRect(0,0,W,H);const maxDeg=20;function utilization(n){const peak=8;if(n<=peak)return 0.15+(n/peak)*0.75;return 0.90*Math.pow(0.72,n-peak);}const pts=Array.from({length:maxDeg+1},(_,n)=>({x:40+(n/maxDeg)*(W-60),y:H-30-utilization(n)*(H-50)}));ctx.fillStyle='rgba(239,68,68,0.08)';ctx.fillRect(40+(9/maxDeg)*(W-60),0,W-60,H-30);ctx.strokeStyle='#4f6ef7';ctx.lineWidth=2.5;ctx.beginPath();pts.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();if(currentDegree<=maxDeg){const cp=pts[currentDegree];ctx.fillStyle=utilization(currentDegree)<0.4?'#ef4444':'#10b981';ctx.beginPath();ctx.arc(cp.x,cp.y,8,0,Math.PI*2);ctx.fill();}}
function renderDemand(){const refs=document.getElementById('vmRefs').value.split(/\s+/).map(Number).filter(x=>!isNaN(x));const f=Math.max(1,parseInt(document.getElementById('vmFrames').value,10)||4);const s=simulateDemandPaging(refs,f,'LRU');document.getElementById('vmDemandViz').innerHTML=s.map(st=>`<div><span class='chip'>${st.i}:${st.page}</span> ${st.frames.map(fr=>`<span class='page-box ${st.event==='hit'&&fr===st.page?'hit':st.event==='fault'&&fr===st.page?'fault':''}'>${fr??'—'}</span>`).join('')}</div>`).join('');}
function renderWS(){const refs=document.getElementById('wsRefs').value.split(/\s+/).map(Number).filter(x=>!isNaN(x));const w=Math.max(1,parseInt(document.getElementById('wsWin').value,10)||4);const rows=[];for(let i=0;i<refs.length;i++){const win=refs.slice(Math.max(0,i-w+1),i+1);const set=[...new Set(win)];rows.push(`<div><span class='chip'>t${i}</span> window=${win.join(',')} set={${set.join(',')}} size=${set.length}</div>`);}document.getElementById('wsViz').innerHTML=rows.join('');}
let swapState={physFrames:4,physPages:[],swapPages:[],swapLog:[]};
function renderSwap(){
  if(swapState.physPages.length===0){
    swapState.physPages=[1,3,7,12];
    swapState.swapPages=[2,5,6,8,10,14];
  }
  const physHtml=swapState.physPages.map(p=>`<div class="frame-box" style="min-width:60px;cursor:pointer" onclick="swapOut(${p})" title="Click to swap out"><div style="font-size:.6rem;color:var(--text-muted)">P${p}</div><div class="frame-val" style="font-size:1.1rem">${p}</div></div>`).join('');
  const swapHtml=swapState.swapPages.map(p=>`<div class="frame-box" style="min-width:60px;cursor:pointer;opacity:.6;border-style:dashed" onclick="swapIn(${p})" title="Click to swap in"><div style="font-size:.6rem;color:var(--text-muted)">P${p}</div><div class="frame-val" style="font-size:1.1rem">${p}</div></div>`).join('');
  const logHtml=swapState.swapLog.slice(-8).map(l=>`<div style="color:${l.dir==='in'?'var(--accent-green)':'var(--accent-orange)'};font-family:var(--font-mono);font-size:.75rem;border-left:2px solid currentColor;padding-left:6px;margin-bottom:3px">${l.dir==='in'?'SWAP IN':'SWAP OUT'} page ${l.page}</div>`).join('');
  document.getElementById('swapViz').innerHTML=`
    <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:1.5rem;align-items:start">
      <div>
        <div class="section-label" style="margin-bottom:.5rem">Physical Memory (${swapState.physPages.length}/${swapState.physFrames} frames)</div>
        <div style="display:flex;flex-wrap:wrap;gap:.5rem;min-height:80px;background:var(--bg-elevated);border-radius:var(--r-md);padding:.75rem">${physHtml||'<span style="color:var(--text-muted);font-size:.8rem">Empty</span>'}</div>
        <div style="font-size:.7rem;color:var(--text-muted);margin-top:.35rem">Click a page to swap it out</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:1.5rem;gap:.35rem">
        <svg width="24" height="48" viewBox="0 0 24 48" fill="none" stroke="var(--accent-blue)" stroke-width="2" stroke-linecap="round">
          <path d="M12 4L4 12M12 4L20 12M12 4L12 22"/><path d="M12 44L4 36M12 44L20 36M12 44L12 26"/>
        </svg>
        <span style="font-size:.7rem;color:var(--text-muted)">page fault</span>
      </div>
      <div>
        <div class="section-label" style="margin-bottom:.5rem">Swap Space (${swapState.swapPages.length} pages)</div>
        <div style="display:flex;flex-wrap:wrap;gap:.5rem;min-height:80px;background:var(--bg-sunken);border-radius:var(--r-md);padding:.75rem;border:1px dashed var(--border-default)">${swapHtml||'<span style="color:var(--text-muted);font-size:.8rem">Empty</span>'}</div>
        <div style="font-size:.7rem;color:var(--text-muted);margin-top:.35rem">Click a page to swap it in</div>
      </div>
    </div>
    <div style="margin-top:1rem">
      <div class="section-label" style="margin-bottom:.5rem">Swap Log</div>
      <div style="background:var(--bg-sunken);border-radius:var(--r-md);padding:.75rem;min-height:60px;max-height:160px;overflow-y:auto">${logHtml||'<span style="color:var(--text-muted);font-size:.78rem">Click pages above to simulate swapping</span>'}</div>
    </div>`;
}
window.swapOut=function(page){
  const idx=swapState.physPages.indexOf(page);
  if(idx===-1)return;
  swapState.physPages.splice(idx,1);
  swapState.swapPages.push(page);
  swapState.swapLog.push({dir:'out',page});
  showToast(`Page ${page} swapped out to disk`,'warning');
  renderSwap();
};
window.swapIn=function(page){
  if(swapState.physPages.length>=swapState.physFrames){showToast('Physical memory full — swap something out first','error');return;}
  const idx=swapState.swapPages.indexOf(page);
  if(idx===-1)return;
  swapState.swapPages.splice(idx,1);
  swapState.physPages.push(page);
  swapState.swapLog.push({dir:'in',page});
  showToast(`Page ${page} swapped in from disk`,'success');
  renderSwap();
};
document.addEventListener('DOMContentLoaded',()=>{document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.remove('active'));b.classList.add('active');['demand','working','thrash','swap'].forEach(k=>document.getElementById(k==='thrash'?'vm-thrash':k==='working'?'vm-working':k==='swap'?'vm-swap':'vm-demand').style.display='none');document.getElementById(b.dataset.tab==='thrash'?'vm-thrash':b.dataset.tab==='working'?'vm-working':b.dataset.tab==='swap'?'vm-swap':'vm-demand').style.display='block';});document.getElementById('vmRun').onclick=renderDemand;document.getElementById('wsRun').onclick=renderWS;document.getElementById('deg').oninput=e=>{const v=parseInt(e.target.value,10);document.getElementById('degLbl').textContent=v;drawThrashingCurve('thrashCv',v);};renderDemand();renderWS();drawThrashingCurve('thrashCv',8);renderSwap();});
