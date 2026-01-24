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
  blockedSites: [],
  theme: 'dark'
};

// Update interval for syncing with background
let updateIntervalId = null;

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
async function init() {
  await loadLocalState();
  await syncWithBackground();
  renderBlockedSites();
  applyTheme();

  // Show timer screen if timer is running, otherwise show setup screen
  if (state.isRunning) {
    showTimerScreen();
  } else {
    showSetupScreen();
  }

  // Start continuous updates
  startUpdateLoop();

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

// Continuous update loop using requestAnimationFrame for smooth updates
function startUpdateLoop() {
  async function update() {
    await syncWithBackground();
    updateIntervalId = requestAnimationFrame(update);
  }
  updateIntervalId = requestAnimationFrame(update);
}

// Sync state with background service worker
async function syncWithBackground() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getState' });
    if (response && !response.error) {
      state.isRunning = response.isRunning;
      state.timeRemaining = response.timeRemaining;
      state.totalTime = response.totalTime;
      state.phase = response.phase;
      state.mode = response.mode;
      state.sessions = response.sessions;

      updateDisplay();
      updateProgressRing();
      updatePhaseStyles();
      updateSessionDots();
      updatePlayButton();
      container.classList.toggle('running', state.isRunning);

      modeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === state.mode);
      });
    }
  } catch (error) {
    // Background might not be ready yet, ignore error
    console.log('Waiting for background...');
  }
}

// Screen navigation
function showSetupScreen() {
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
    saveBlockedSites();
    renderBlockedSites();
  }

  siteInput.value = '';
}

function removeBlockedSite(site) {
  state.blockedSites = state.blockedSites.filter(s => s !== site);
  saveBlockedSites();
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
  saveTheme();
}

function applyTheme() {
  document.body.classList.toggle('light-theme', state.theme === 'light');
  sunIcon.classList.toggle('hidden', state.theme === 'light');
  moonIcon.classList.toggle('hidden', state.theme === 'dark');
}

// Timer functions - communicate with background
async function toggleTimer() {
  if (state.isRunning) {
    await pauseTimer();
  } else {
    await startTimer();
  }
}

async function startTimer() {
  try {
    await chrome.runtime.sendMessage({ action: 'start' });
  } catch (error) {
    console.error('Error starting timer:', error);
  }
}

async function pauseTimer() {
  try {
    await chrome.runtime.sendMessage({ action: 'pause' });
  } catch (error) {
    console.error('Error pausing timer:', error);
  }
}

async function resetTimer() {
  try {
    await chrome.runtime.sendMessage({ action: 'reset' });
  } catch (error) {
    console.error('Error resetting timer:', error);
  }
}

async function skipPhase() {
  try {
    await chrome.runtime.sendMessage({ action: 'skip' });
  } catch (error) {
    console.error('Error skipping phase:', error);
  }
}

async function setMode(mode) {
  if (state.mode === mode) return;

  try {
    await chrome.runtime.sendMessage({ action: 'setMode', mode: mode });
  } catch (error) {
    console.error('Error setting mode:', error);
  }
}

// UI Updates
function updateDisplay() {
  const minutes = Math.floor(state.timeRemaining / 60);
  const seconds = Math.floor(state.timeRemaining % 60);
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

// State persistence (local-only: blocked sites and theme)
function saveBlockedSites() {
  chrome.storage.local.set({ blockedSites: state.blockedSites });
}

function saveTheme() {
  chrome.storage.local.set({ theme: state.theme });
}

async function loadLocalState() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['blockedSites', 'theme'], (result) => {
      if (result.blockedSites) {
        state.blockedSites = result.blockedSites;
      }
      if (result.theme) {
        state.theme = result.theme;
      }
      resolve();
    });
  });
}

// Cleanup on popup close
window.addEventListener('beforeunload', () => {
  if (updateIntervalId) {
    cancelAnimationFrame(updateIntervalId);
  }
});

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
