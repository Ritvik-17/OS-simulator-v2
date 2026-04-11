# OS Simulator

An interactive Operating System concepts simulator built with pure HTML, CSS, and JavaScript. Visualize algorithms in real time — no frameworks, no build tools, deploys directly on GitHub Pages.

**NITK Surathkal · CSE Department · OS Lab Project**

---

## Modules

### Core Lab (10)

| Module | Algorithms / Concepts |
|---|---|
| System Calls | fork, exec, wait, open, read, write, mmap, pipe, kill |
| CPU Scheduling | FCFS, SJF, SRTF, Round Robin, Priority (preemptive) |
| Process Synchronization | Producer-Consumer, Dining Philosophers, Semaphores |
| Deadlock | Resource Allocation Graph, Banker's Algorithm |
| Memory Management | Paging, Segmentation, Logical→Physical translation |
| Contiguous Memory Allocation | First Fit, Best Fit, Worst Fit, Next Fit |
| Page Replacement | FIFO, LRU, Optimal, Clock (Second Chance) |
| Disk Scheduling | FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK |
| File Allocation | Contiguous, Linked, Indexed |
| File Organization | Sequential, ISAM, Hashed, B-Tree |

### Extra (7)

| Module | Concepts |
|---|---|
| Inter-Process Communication | Pipes, Message Queues, Shared Memory, Signals |
| Command Line Interface | Simulated Unix shell with history and tab completion |
| Real-Time OS | EDF, Rate Monotonic, LLF, schedulability analysis |
| Memory Management Unit | TLB simulation, address translation, BigInt 64-bit support |
| Virtual Memory | Demand paging, working set model, thrashing curve |
| Thread Scheduling | Thread state machine, user/kernel models, thread pool |
| Cache Simulation | Direct mapped, set-associative, fully associative, LRU/FIFO/LFU/Random |

---

## Getting Started

No installation required. Open `index.html` in any modern browser.

```bash
git clone https://github.com/your-username/os-simulator.git
cd os-simulator
# Open index.html directly, or serve with any static server:
python3 -m http.server 8080
# then visit http://localhost:8080
```

---

## Project Structure

```
os-simulator/
├── index.html                    # Landing page
├── style.css                     # Landing page styles
├── main.js                       # Module registry + rendering
├── shared.css                    # Global design system
├── shared.js                     # Utilities (ThemeManager, toast, animateCounter)
│
├── cpu-scheduling/
│   ├── index.html
│   ├── cpu-scheduling.css
│   └── cpu-scheduling.js
│
├── page-replacement/
│   ├── index.html
│   ├── page-replacement.css
│   └── page-replacement.js
│
├── disk-scheduling/ ...
├── process-sync/    ...
├── deadlock/        ...
├── memory-management/ ...
├── contiguous-memory/ ...
├── file-allocation/   ...
├── file-organization/ ...
├── system-calls/      ...
├── ipc/               ...
├── cli/               ...
├── rtos/              ...
├── mmu/               ...
├── virtual-memory/    ...
├── thread-scheduling/ ...
└── cache-simulation/  ...
```

---

## Tech Stack

- **HTML5** — semantic structure
- **CSS3** — custom properties, CSS Grid, Flexbox, animations
- **Vanilla JavaScript** — no dependencies, no build step
- **Google Fonts** — Space Grotesk, JetBrains Mono, DM Serif Display
- **Canvas API** — disk scheduling seek chart, thrashing curve
- **SVG** — resource allocation graph, inline icons
- **BigInt** — correct 64-bit address arithmetic in MMU module

---

## Features

- Light and dark mode (persists via localStorage)
- Fully responsive — works on mobile and desktop
- Step-by-step playback with speed control on all animated modules
- Algorithm comparison charts (CPU scheduling, page replacement)
- Theory panels with concept definitions and complexity tables
- Toast notifications with accessible markup
- Scroll-reveal animations on module cards
- All 25+ algorithms implemented correctly with proper edge case handling

---

## Deployment

The project is a static site — push to any branch and enable GitHub Pages.

```bash
git push origin main
# Enable GitHub Pages in repo Settings → Pages → Deploy from branch
```

Or deploy to Netlify, Vercel, Cloudflare Pages — drag and drop the folder.

---

## Team

231CS131 · 231CS132 · 231CS133 · 231CS134 · 231CS135  
231CS136 · 231CS137 · 231CS138 · 231CS139 · 231CS140

NITK Surathkal — Department of Computer Science and Engineering
