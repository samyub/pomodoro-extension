// Timer configuration
const MODES = {
  quick: { focus: 25 * 60, break: 5 * 60 },
  deep: { focus: 50 * 60, break: 10 * 60 }
};

// State
let state = {
  mode: 'quick',
  phase: 'focus',
  timeRemaining: MODES.quick.focus,
  totalTime: MODES.quick.focus,
  isRunning: false,
  sessions: 0,
  intervalId: null,
  blockedSites: [],
  theme: 'dark'
};

// DOM Elements - Setup Screen
const setupScreen = document.getElementById('setupScreen');
const timerScreen = document.getElementById('timerScreen');
const siteInput = document.getElementById('siteInput');
const addSiteBtn = document.getElementById('addSiteBtn');
const blockedSitesList = document.getElementById('blockedSitesList');
const startFocusBtn = document.getElementById('startFocusBtn');
const backBtn = document.getElementById('backBtn');
const themeToggle = document.getElementById('themeToggle');

// DOM Elements - Timer Screen
const container = document.querySelector('.container');
const timerDisplay = document.querySelector('.timer-display');
const phaseLabel = document.querySelector('.phase-label');
const playBtn = document.getElementById('playBtn');
const resetBtn = document.getElementById('resetBtn');
const skipBtn = document.getElementById('skipBtn');
const playIcon = playBtn.querySelector('.play-icon');
const pauseIcon = playBtn.querySelector('.pause-icon');
const progressCircle = document.querySelector('.progress-ring-circle');
const modeBtns = document.querySelectorAll('.mode-btn');
const sessionDots = document.querySelectorAll('.dot');
const sunIcon = themeToggle.querySelector('.sun-icon');
const moonIcon = themeToggle.querySelector('.moon-icon');

// Progress ring setup
const CIRCUMFERENCE = 2 * Math.PI * 85;
progressCircle.style.strokeDasharray = CIRCUMFERENCE;

// Initialize
function init() {
  loadState();
  updateDisplay();
  updateProgressRing();
  updatePhaseStyles();
  updateSessionDots();
  renderBlockedSites();
  applyTheme();

  // Event listeners - Setup
  addSiteBtn.addEventListener('click', addBlockedSite);
  siteInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addBlockedSite();
  });
  startFocusBtn.addEventListener('click', showTimerScreen);
  backBtn.addEventListener('click', showSetupScreen);
  themeToggle.addEventListener('click', toggleTheme);

  // Event listeners - Timer
  playBtn.addEventListener('click', toggleTimer);
  resetBtn.addEventListener('click', resetTimer);
  skipBtn.addEventListener('click', skipPhase);
  modeBtns.forEach(btn => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
}

// Screen navigation
function showSetupScreen() {
  pauseTimer();
  setupScreen.classList.add('active');
  timerScreen.classList.remove('active');
}

function showTimerScreen() {
  setupScreen.classList.remove('active');
  timerScreen.classList.add('active');
}

// Blocked sites management
function addBlockedSite() {
  const site = siteInput.value.trim().toLowerCase();
  if (!site) return;

  // Clean up the URL
  let cleanSite = site.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0];

  if (!state.blockedSites.includes(cleanSite)) {
    state.blockedSites.push(cleanSite);
    saveState();
    renderBlockedSites();
  }

  siteInput.value = '';
}

function removeBlockedSite(site) {
  state.blockedSites = state.blockedSites.filter(s => s !== site);
  saveState();
  renderBlockedSites();
}

function renderBlockedSites() {
  blockedSitesList.innerHTML = '';

  if (state.blockedSites.length === 0) {
    blockedSitesList.innerHTML = '<li class="blocked-site-item"><span style="color: var(--text-muted)">No sites blocked yet</span></li>';
    return;
  }

  state.blockedSites.forEach(site => {
    const li = document.createElement('li');
    li.className = 'blocked-site-item';
    li.innerHTML = `
      <span>${site}</span>
      <button class="remove-site-btn" data-site="${site}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    `;
    blockedSitesList.appendChild(li);
  });

  // Add remove event listeners
  blockedSitesList.querySelectorAll('.remove-site-btn').forEach(btn => {
    btn.addEventListener('click', () => removeBlockedSite(btn.dataset.site));
  });
}

// Theme toggle
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  saveState();
}

function applyTheme() {
  document.body.classList.toggle('light-theme', state.theme === 'light');
  sunIcon.classList.toggle('hidden', state.theme === 'light');
  moonIcon.classList.toggle('hidden', state.theme === 'dark');
}

// Timer functions
function toggleTimer() {
  if (state.isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  state.isRunning = true;
  container.classList.add('running');
  updatePlayButton();

  // Set timer active for background script
  chrome.storage.local.set({ isTimerActive: true });

  state.intervalId = setInterval(() => {
    state.timeRemaining--;
    updateDisplay();
    updateProgressRing();
    saveState();

    if (state.timeRemaining <= 0) {
      timerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  state.isRunning = false;
  container.classList.remove('running');
  clearInterval(state.intervalId);
  updatePlayButton();

  // Set timer inactive for background script
  chrome.storage.local.set({ isTimerActive: false });
  saveState();
}

function resetTimer() {
  pauseTimer();
  state.timeRemaining = state.totalTime;
  updateDisplay();
  updateProgressRing();
  saveState();
}

function skipPhase() {
  pauseTimer();
  switchPhase();
}

function timerComplete() {
  pauseTimer();
  showNotification();

  if (state.phase === 'focus') {
    state.sessions = Math.min(state.sessions + 1, 4);
    updateSessionDots();

    if (state.sessions >= 4) {
      state.sessions = 0;
      updateSessionDots();
    }
  }

  switchPhase();
}

function switchPhase() {
  const modeConfig = MODES[state.mode];

  if (state.phase === 'focus') {
    state.phase = 'break';
    state.totalTime = modeConfig.break;
  } else {
    state.phase = 'focus';
    state.totalTime = modeConfig.focus;
  }

  state.timeRemaining = state.totalTime;
  updateDisplay();
  updateProgressRing();
  updatePhaseStyles();
  saveState();
}

function setMode(mode) {
  if (state.mode === mode) return;

  pauseTimer();
  state.mode = mode;
  state.phase = 'focus';
  state.totalTime = MODES[mode].focus;
  state.timeRemaining = state.totalTime;

  modeBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });

  updateDisplay();
  updateProgressRing();
  updatePhaseStyles();
  saveState();
}

// UI Updates
function updateDisplay() {
  const minutes = Math.floor(state.timeRemaining / 60);
  const seconds = state.timeRemaining % 60;
  timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  phaseLabel.textContent = state.phase === 'focus' ? 'Focus' : 'Break';
}

function updateProgressRing() {
  const progress = state.timeRemaining / state.totalTime;
  const offset = CIRCUMFERENCE * (1 - progress);
  progressCircle.style.strokeDashoffset = offset;
}

function updatePlayButton() {
  playIcon.classList.toggle('hidden', state.isRunning);
  pauseIcon.classList.toggle('hidden', !state.isRunning);
}

function updatePhaseStyles() {
  container.classList.toggle('break-phase', state.phase === 'break');
}

function updateSessionDots() {
  sessionDots.forEach((dot, index) => {
    dot.classList.toggle('completed', index < state.sessions);
  });
}

// Notifications
function showNotification() {
  if (!('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    createNotification();
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        createNotification();
      }
    });
  }
}

function createNotification() {
  const title = state.phase === 'focus' ? '🍅 Focus Complete!' : '☕ Break Over!';
  const body = state.phase === 'focus'
    ? 'Great work! Time for a break.'
    : 'Ready to focus again?';

  new Notification(title, { body, icon: 'icons/icon128.png' });
}

// State persistence
function saveState() {
  chrome.storage.local.set({
    pomodoroState: {
      mode: state.mode,
      phase: state.phase,
      timeRemaining: state.timeRemaining,
      totalTime: state.totalTime,
      sessions: state.sessions,
      theme: state.theme
    },
    blockedSites: state.blockedSites
  });
}

function loadState() {
  chrome.storage.local.get(['pomodoroState', 'blockedSites'], (result) => {
    if (result.pomodoroState) {
      const saved = result.pomodoroState;
      state.mode = saved.mode || 'quick';
      state.phase = saved.phase || 'focus';
      state.sessions = saved.sessions || 0;
      state.totalTime = saved.totalTime || MODES[state.mode].focus;
      state.timeRemaining = saved.timeRemaining || state.totalTime;
      state.theme = saved.theme || 'dark';
      state.isRunning = false;

      modeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === state.mode);
      });

      updateDisplay();
      updateProgressRing();
      updatePhaseStyles();
      updateSessionDots();
      applyTheme();
    }

    if (result.blockedSites) {
      state.blockedSites = result.blockedSites;
      renderBlockedSites();
    }
  });
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
