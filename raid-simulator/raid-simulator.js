document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const raidTabs = document.querySelectorAll('#raidTabs .tab-btn');
    const numDisksInput = document.getElementById('numDisks');
    const numBlocksInput = document.getElementById('numBlocks');
    const diskSizeInput = document.getElementById('diskSize');
    const speedRange = document.getElementById('speedRange');
    const speedLabel = document.getElementById('speedLabel');
    
    const startBtn = document.getElementById('startBtn');
    const pauseBtn = document.getElementById('pauseBtn');
    const stepBtn = document.getElementById('stepBtn');
    const resetBtn = document.getElementById('resetBtn');
    const failBtn = document.getElementById('failBtn');
    const rebuildBtn = document.getElementById('rebuildBtn');
    
    const raidArrayContainer = document.getElementById('raidArray');
    const raidStatusBar = document.getElementById('raidStatusBar');
    
    const statUsable = document.getElementById('statUsable');
    const statTolerance = document.getElementById('statTolerance');
    const statEfficiency = document.getElementById('statEfficiency');
    const statStatus = document.getElementById('statStatus');

    // State
    let currentRaid = 0; // 0, 1, 5, 10
    let disks = []; // { status: 'healthy' | 'failed' | 'rebuilding', dom: HTMLElement, blocksDom: HTMLElement }
    let layoutSteps = [];
    let currentStepIdx = 0;
    let isAnimating = false;
    let animTimer = null;
    
    // Config validation on change
    raidTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            raidTabs.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            currentRaid = parseInt(e.target.dataset.r);
            validateConfig();
            updateMetrics();
            resetSimulation();
        });
    });
    
    numDisksInput.addEventListener('change', () => { validateConfig(); updateMetrics(); resetSimulation(); });
    numBlocksInput.addEventListener('change', () => { resetSimulation(); });
    diskSizeInput.addEventListener('change', () => { updateMetrics(); });
    speedRange.addEventListener('input', (e) => {
        speedLabel.textContent = e.target.value + 'x';
    });
    
    startBtn.addEventListener('click', startSimulation);
    pauseBtn.addEventListener('click', togglePause);
    stepBtn.addEventListener('click', stepSimulation);
    resetBtn.addEventListener('click', resetSimulation);
    failBtn.addEventListener('click', failRandomDisk);
    rebuildBtn.addEventListener('click', rebuildArray);

    function validateConfig() {
        let d = parseInt(numDisksInput.value);
        if (currentRaid === 1) d = 2; // Keep RAID 1 simple: 2 disks.
        if (currentRaid === 5 && d < 3) d = Math.max(3, d);
        if (currentRaid === 10) {
            d = Math.max(4, d);
            if (d % 2 !== 0) d -= 1; // Force even
        }
        numDisksInput.value = d;
    }

    function updateMetrics() {
        let d = parseInt(numDisksInput.value);
        let s = parseInt(diskSizeInput.value);
        
        let usable = 0, tol = "", eff = 0;
        
        if (currentRaid === 0) {
            usable = d * s;
            tol = "0 (None)";
            eff = 100;
        } else if (currentRaid === 1) {
            usable = s;
            tol = "1 Drive";
            eff = 50;
        } else if (currentRaid === 5) {
            usable = (d - 1) * s;
            tol = "1 Drive";
            eff = Math.round(((d-1)/d)*100);
        } else if (currentRaid === 10) {
            usable = (d / 2) * s;
            tol = "1 per pair";
            eff = 50;
        }
        
        statUsable.textContent = usable + " GB";
        statTolerance.textContent = tol;
        statEfficiency.textContent = eff + "%";
    }

    function resetSimulation() {
        stopAnim();
        currentStepIdx = 0;
        isAnimating = false;
        
        let d = parseInt(numDisksInput.value);
        raidArrayContainer.innerHTML = '';
        disks = [];
        
        for (let i = 0; i < d; i++) {
            let diskDiv = document.createElement('div');
            diskDiv.className = 'disk';
            let header = document.createElement('div');
            header.className = 'disk-header';
            header.textContent = 'Disk ' + i;
            let blocksCont = document.createElement('div');
            blocksCont.className = 'disk-blocks';
            
            diskDiv.appendChild(header);
            diskDiv.appendChild(blocksCont);
            raidArrayContainer.appendChild(diskDiv);
            
            disks.push({
                status: 'healthy',
                dom: diskDiv,
                blocksDom: blocksCont
            });
        }
        
        updateStatus();
        generateLayout();
    }
    
    function generateLayout() {
        layoutSteps = [];
        let d = parseInt(numDisksInput.value);
        let b = parseInt(numBlocksInput.value);
        
        let dataLabels = Array.from({length: b}, (_, i) => String.fromCharCode(65 + Math.floor(i/10)) + (i%10)); // A0, A1...
        
        if (currentRaid === 0) {
            for (let i = 0; i < b; i++) {
                let diskIdx = i % d;
                layoutSteps.push([{ disk: diskIdx, type: 'data', label: dataLabels[i] }]);
            }
        } else if (currentRaid === 1) {
            for (let i = 0; i < b; i++) {
                layoutSteps.push([
                    { disk: 0, type: 'data', label: dataLabels[i] },
                    { disk: 1, type: 'mirror', label: dataLabels[i] }
                ]);
            }
        } else if (currentRaid === 5) {
            let pIdx = d - 1;
            let dataWritten = 0;
            let stripeIdx = 0;
            
            while (dataWritten < b) {
                let actions = [];
                for (let i = 0; i < d; i++) {
                    if (i === pIdx) {
                        actions.push({ disk: i, type: 'parity', label: 'P' + stripeIdx });
                    } else {
                        if (dataWritten < b) {
                            actions.push({ disk: i, type: 'data', label: dataLabels[dataWritten] });
                            dataWritten++;
                        }
                    }
                }
                layoutSteps.push(actions);
                pIdx = (pIdx - 1 + d) % d;
                stripeIdx++;
            }
        } else if (currentRaid === 10) {
            let pairs = d / 2;
            for (let i = 0; i < b; i++) {
                let pairIdx = i % pairs;
                let d1 = pairIdx * 2;
                let d2 = d1 + 1;
                layoutSteps.push([
                    { disk: d1, type: 'data', label: dataLabels[i] },
                    { disk: d2, type: 'mirror', label: dataLabels[i] }
                ]);
            }
        }
    }
    
    function startSimulation() {
        if (currentStepIdx >= layoutSteps.length && !disks.some(d => d.status === 'rebuilding')) {
            resetSimulation();
        }
        if (disks.some(d => d.status === 'failed' && currentRaid === 0)) {
            showToast('Cannot write to failed RAID 0 array.', 'error');
            return;
        }
        isAnimating = true;
        nextAnimStep();
    }
    
    function togglePause() {
        if (isAnimating) {
            isAnimating = false;
            stopAnim();
        } else {
            isAnimating = true;
            nextAnimStep();
        }
    }
    
    function stepSimulation() {
        stopAnim();
        isAnimating = false;
        executeStep();
    }
    
    function stopAnim() {
        if (animTimer) clearTimeout(animTimer);
        animTimer = null;
    }
    
    function nextAnimStep() {
        if (!isAnimating) return;
        executeStep();
        if (currentStepIdx < layoutSteps.length) {
            let speed = 800 - (parseInt(speedRange.value) * 140);
            animTimer = setTimeout(nextAnimStep, speed);
        } else {
            isAnimating = false;
        }
    }
    
    function executeStep() {
        if (currentStepIdx >= layoutSteps.length) return;
        
        let actions = layoutSteps[currentStepIdx];
        actions.forEach(act => {
            let disk = disks[act.disk];
            let block = document.createElement('div');
            block.className = `block ${act.type}`;
            block.textContent = act.label;
            
            if (disk.status === 'failed') {
                block.className = 'block failed';
                block.textContent = 'X';
            }
            
            disk.blocksDom.appendChild(block);
            
            // Trigger layout reflow for animation
            void block.offsetWidth;
            block.classList.add('visible');
        });
        
        currentStepIdx++;
    }
    
    function failRandomDisk() {
        let healthy = disks.map((d, i) => d.status === 'healthy' ? i : -1).filter(i => i !== -1);
        if (healthy.length === 0) return showToast('No healthy disks left to fail.', 'error');
        
        let target = healthy[Math.floor(Math.random() * healthy.length)];
        let disk = disks[target];
        disk.status = 'failed';
        disk.dom.classList.add('failed');
        
        // Turn existing blocks red
        let blocks = disk.blocksDom.querySelectorAll('.block');
        blocks.forEach(b => {
            b.className = 'block visible failed';
            b.textContent = 'X';
        });
        
        updateStatus();
    }
    
    function rebuildArray() {
        let failed = disks.map((d, i) => d.status === 'failed' ? i : -1).filter(i => i !== -1);
        if (failed.length === 0) return showToast('No failed disks to rebuild.', 'error');
        
        if (currentRaid === 0) return showToast('Cannot rebuild RAID 0. Data is lost.', 'error');
        if (currentRaid === 5 && failed.length > 1) return showToast('RAID 5 cannot survive >1 disk failure.', 'error');
        if (currentRaid === 10) {
            let lost = false;
            for(let i=0; i<disks.length; i+=2) {
                if (disks[i].status === 'failed' && disks[i+1].status === 'failed') lost = true;
            }
            if (lost) return showToast('Both mirrored disks failed. Data lost.', 'error');
        }
        if (currentRaid === 1 && failed.length > 1) return showToast('RAID 1 data lost.', 'error');

        stopAnim();
        isAnimating = false;
        
        // Mark as rebuilding
        failed.forEach(idx => {
            let disk = disks[idx];
            disk.status = 'rebuilding';
            disk.dom.classList.remove('failed');
            disk.dom.classList.add('rebuilding');
            disk.blocksDom.innerHTML = '';
        });
        
        updateStatus();
        
        // Rebuild logic
        let rebuildSteps = [];
        for (let s = 0; s < currentStepIdx; s++) {
            let actions = layoutSteps[s];
            let stepRebuilds = [];
            actions.forEach(act => {
                if (failed.includes(act.disk)) {
                    stepRebuilds.push({ disk: act.disk, type: 'rebuilding', label: act.label, origType: act.type });
                }
            });
            if (stepRebuilds.length > 0) {
                rebuildSteps.push(stepRebuilds);
            }
        }
        
        let rIdx = 0;
        function doRebuildStep() {
            if (rIdx >= rebuildSteps.length) {
                failed.forEach(idx => {
                    let disk = disks[idx];
                    disk.status = 'healthy';
                    disk.dom.classList.remove('rebuilding');
                    let blocks = disk.blocksDom.querySelectorAll('.block');
                    blocks.forEach(b => {
                        let ot = b.dataset.orig;
                        b.className = `block visible ${ot}`;
                    });
                });
                updateStatus();
                showToast('Array Rebuilt Successfully', 'success');
                return;
            }
            
            let actions = rebuildSteps[rIdx];
            actions.forEach(act => {
                let disk = disks[act.disk];
                let block = document.createElement('div');
                block.className = `block ${act.type}`;
                block.textContent = act.label;
                block.dataset.orig = act.origType;
                disk.blocksDom.appendChild(block);
                void block.offsetWidth;
                block.classList.add('visible');
            });
            
            rIdx++;
            let speed = 800 - (parseInt(speedRange.value) * 140);
            animTimer = setTimeout(doRebuildStep, speed);
        }
        
        doRebuildStep();
    }
    
    function updateStatus() {
        let failedCount = disks.filter(d => d.status === 'failed').length;
        let rebuildCount = disks.filter(d => d.status === 'rebuilding').length;
        
        raidStatusBar.className = 'raid-status-bar';
        
        if (failedCount === 0 && rebuildCount === 0) {
            raidStatusBar.textContent = 'Array Status: Healthy';
            statStatus.textContent = 'Healthy';
            statStatus.style.color = 'var(--accent-green)';
        } else if (rebuildCount > 0) {
            raidStatusBar.classList.add('rebuilding');
            raidStatusBar.textContent = 'Array Status: Rebuilding...';
            statStatus.textContent = 'Rebuilding';
            statStatus.style.color = '#ca8a04';
        } else {
            let isCatastrophic = false;
            if (currentRaid === 0 && failedCount > 0) isCatastrophic = true;
            if (currentRaid === 5 && failedCount > 1) isCatastrophic = true;
            if (currentRaid === 1 && failedCount > 1) isCatastrophic = true;
            if (currentRaid === 10) {
                for(let i=0; i<disks.length; i+=2) {
                    if (disks[i].status === 'failed' && disks[i+1].status === 'failed') isCatastrophic = true;
                }
            }
            
            if (isCatastrophic) {
                raidStatusBar.classList.add('failed');
                raidStatusBar.textContent = 'Array Status: CATASTROPHIC FAILURE (Data Lost)';
                statStatus.textContent = 'Failed';
                statStatus.style.color = 'var(--accent-red)';
            } else {
                raidStatusBar.classList.add('degraded');
                raidStatusBar.textContent = 'Array Status: Degraded (Vulnerable)';
                statStatus.textContent = 'Degraded';
                statStatus.style.color = 'var(--accent-orange)';
            }
        }
    }
    
    function showToast(msg, type='success') {
        const tc = document.getElementById('toast-container');
        if(!tc) return;
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        let icon = type === 'success' 
            ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
            : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
        toast.innerHTML = `${icon} <span>${msg}</span>`;
        tc.appendChild(toast);
        requestAnimationFrame(() => {
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        });
    }

    validateConfig();
    updateMetrics();
    resetSimulation();
});
