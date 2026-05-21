const { ipcRenderer } = require('electron');

const WORK_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;
const LONG_BREAK_TIME = 15 * 60;

const MODE_CONFIG = {
  work: { text: '🍅 专注', modeClass: 'mode-indicator work', barClass: 'progress-fill work-fill' },
  break: { text: '☕ 休息', modeClass: 'mode-indicator break', barClass: 'progress-fill break-fill' }
};

let timer = null;
let remaining = WORK_TIME;
let isRunning = false;
let isWork = true;
let cycle = 1;

const els = {
  timer: document.getElementById('timer'),
  mode: document.getElementById('modeText'),
  cycle: document.getElementById('cycleInfo'),
  progress: document.getElementById('progressFill'),
  start: document.getElementById('btnStart'),
  pause: document.getElementById('btnPause'),
  reset: document.getElementById('btnReset'),
  close: document.getElementById('btnClose')
};

let lastModeIsWork = true;
let lastCycle = 1;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function getTotal() {
  if (isWork) return WORK_TIME;
  return cycle % 4 === 0 ? LONG_BREAK_TIME : BREAK_TIME;
}

function updateDisplay() {
  els.timer.textContent = formatTime(remaining);
  els.progress.style.width = `${(1 - remaining / getTotal()) * 100}%`;

  if (isWork !== lastModeIsWork) {
    lastModeIsWork = isWork;
    const cfg = MODE_CONFIG[isWork ? 'work' : 'break'];
    els.mode.textContent = cfg.text;
    els.mode.className = cfg.modeClass;
    els.progress.className = cfg.barClass;
  }

  if (cycle !== lastCycle) {
    lastCycle = cycle;
    els.cycle.textContent = `第 ${cycle} 轮`;
  }
}

function tick() {
  if (remaining <= 0) {
    clearInterval(timer);
    timer = null;
    isRunning = false;
    updateButtons();

    if (isWork) {
      ipcRenderer.send('notify', '专注时间结束！休息一下吧 ☕');
      isWork = false;
      remaining = cycle % 4 === 0 ? LONG_BREAK_TIME : BREAK_TIME;
    } else {
      ipcRenderer.send('notify', '休息结束！开始新一轮专注 🍅');
      isWork = true;
      cycle++;
      remaining = WORK_TIME;
    }
    updateDisplay();
    return;
  }

  remaining--;
  updateDisplay();
}

function updateButtons() {
  els.start.disabled = isRunning;
  els.pause.disabled = !isRunning;
}

els.start.addEventListener('click', () => {
  if (isRunning) return;
  isRunning = true;
  updateButtons();
  timer = setInterval(tick, 1000);
});

els.pause.addEventListener('click', () => {
  if (!isRunning) return;
  isRunning = false;
  updateButtons();
  clearInterval(timer);
  timer = null;
});

els.reset.addEventListener('click', () => {
  clearInterval(timer);
  timer = null;
  isRunning = false;
  isWork = true;
  cycle = 1;
  remaining = WORK_TIME;
  lastModeIsWork = true;
  lastCycle = 1;
  updateButtons();
  updateDisplay();
});

els.close.addEventListener('click', () => {
  ipcRenderer.send('hide-window');
});

updateDisplay();
updateButtons();
