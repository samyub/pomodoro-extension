// Background service worker for Pomodoro timer and website blocking

// Timer modes configuration
const MODES = {
    quick: { focus: 25 * 60, break: 5 * 60 },
    deep: { focus: 50 * 60, break: 10 * 60 }
};

// Timer state stored in memory
let timerState = {
    isRunning: false,
    startTime: null,         // When timer was started (timestamp)
    pausedTimeRemaining: null, // Time remaining when paused (seconds)
    totalTime: MODES.quick.focus,
    phase: 'focus',
    mode: 'quick',
    sessions: 0
};

// Load state on startup
chrome.runtime.onStartup.addListener(initializeState);
chrome.runtime.onInstalled.addListener(initializeState);

async function initializeState() {
    await loadTimerState();

    // If timer was running, check if it should have completed
    if (timerState.isRunning && timerState.startTime) {
        const remaining = calculateTimeRemaining();
        if (remaining <= 0) {
            await handleTimerComplete();
        } else {
            // Set up completion alarm
            scheduleCompletionAlarm(remaining);
        }
    }
}

// Calculate current time remaining
function calculateTimeRemaining() {
    if (!timerState.isRunning) {
        return timerState.pausedTimeRemaining ?? timerState.totalTime;
    }

    const elapsed = Math.floor((Date.now() - timerState.startTime) / 1000);
    const startingTime = timerState.pausedTimeRemaining ?? timerState.totalTime;
    return Math.max(0, startingTime - elapsed);
}

// Schedule an alarm for when timer completes
function scheduleCompletionAlarm(secondsRemaining) {
    chrome.alarms.clear('timerComplete');
    if (secondsRemaining > 0) {
        chrome.alarms.create('timerComplete', {
            delayInMinutes: secondsRemaining / 60
        });
    }
}

// Handle alarm (timer completion)
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'timerComplete') {
        const remaining = calculateTimeRemaining();
        if (remaining <= 0 && timerState.isRunning) {
            await handleTimerComplete();
        }
    }
});

// Load timer state from storage
async function loadTimerState() {
    try {
        const result = await chrome.storage.local.get(['timerData']);

        if (result.timerData) {
            const saved = result.timerData;
            timerState.isRunning = saved.isRunning || false;
            timerState.startTime = saved.startTime || null;
            timerState.pausedTimeRemaining = saved.pausedTimeRemaining ?? null;
            timerState.totalTime = saved.totalTime || MODES.quick.focus;
            timerState.phase = saved.phase || 'focus';
            timerState.mode = saved.mode || 'quick';
            timerState.sessions = saved.sessions || 0;
        }
    } catch (error) {
        console.error('Error loading timer state:', error);
    }
}

// Save timer state to storage
async function saveTimerState() {
    await chrome.storage.local.set({
        timerData: {
            isRunning: timerState.isRunning,
            startTime: timerState.startTime,
            pausedTimeRemaining: timerState.pausedTimeRemaining,
            totalTime: timerState.totalTime,
            phase: timerState.phase,
            mode: timerState.mode,
            sessions: timerState.sessions
        },
        isTimerActive: timerState.isRunning && timerState.phase === 'focus'
    });
}

// Start the timer
async function startTimer() {
    timerState.isRunning = true;
    timerState.startTime = Date.now();
    // pausedTimeRemaining stays as is (the time we're counting down from)

    if (timerState.pausedTimeRemaining === null) {
        timerState.pausedTimeRemaining = timerState.totalTime;
    }

    await saveTimerState();
    scheduleCompletionAlarm(timerState.pausedTimeRemaining);
}

// Pause the timer
async function pauseTimer() {
    if (timerState.isRunning) {
        timerState.pausedTimeRemaining = calculateTimeRemaining();
        timerState.isRunning = false;
        timerState.startTime = null;

        chrome.alarms.clear('timerComplete');
        await saveTimerState();
    }
}

// Reset the timer
async function resetTimer() {
    await pauseTimer();
    timerState.pausedTimeRemaining = timerState.totalTime;
    await saveTimerState();
}

// Skip to next phase
async function skipPhase() {
    await pauseTimer();
    switchPhase();
    await saveTimerState();
}

// Handle timer completion
async function handleTimerComplete() {
    timerState.isRunning = false;
    timerState.startTime = null;
    chrome.alarms.clear('timerComplete');

    // Show notification
    const title = timerState.phase === 'focus' ? '🍅 Focus Complete!' : '☕ Break Over!';
    const body = timerState.phase === 'focus'
        ? 'Great work! Time for a break.'
        : 'Ready to focus again?';

    chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: title,
        message: body,
        priority: 2
    });

    // Update sessions if focus phase completed
    if (timerState.phase === 'focus') {
        timerState.sessions = Math.min(timerState.sessions + 1, 4);
        if (timerState.sessions >= 4) {
            timerState.sessions = 0;
        }
    }

    // Switch phase
    switchPhase();
    await saveTimerState();
}

// Switch between focus and break phases
function switchPhase() {
    const modeConfig = MODES[timerState.mode];

    if (timerState.phase === 'focus') {
        timerState.phase = 'break';
        timerState.totalTime = modeConfig.break;
    } else {
        timerState.phase = 'focus';
        timerState.totalTime = modeConfig.focus;
    }

    timerState.pausedTimeRemaining = timerState.totalTime;
}

// Set timer mode
async function setMode(mode) {
    await pauseTimer();
    timerState.mode = mode;
    timerState.phase = 'focus';
    timerState.totalTime = MODES[mode].focus;
    timerState.pausedTimeRemaining = timerState.totalTime;
    await saveTimerState();
}

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    handleMessage(message).then(sendResponse);
    return true; // Keep channel open for async response
});

async function handleMessage(message) {
    switch (message.action) {
        case 'getState':
            return {
                isRunning: timerState.isRunning,
                timeRemaining: calculateTimeRemaining(),
                totalTime: timerState.totalTime,
                phase: timerState.phase,
                mode: timerState.mode,
                sessions: timerState.sessions
            };

        case 'start':
            await startTimer();
            return { success: true };

        case 'pause':
            await pauseTimer();
            return { success: true };

        case 'reset':
            await resetTimer();
            return { success: true };

        case 'skip':
            await skipPhase();
            return { success: true };

        case 'setMode':
            await setMode(message.mode);
            return { success: true };

        default:
            return { error: 'Unknown action' };
    }
}

// Website blocking functionality
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'loading' && tab.url) {
        checkBlockedSite(tabId, tab.url);
    }
});

// Check if URL is blocked
async function checkBlockedSite(tabId, url) {
    try {
        // Don't check our own blocked page
        if (url.includes('blocked.html')) return;

        const result = await chrome.storage.local.get(['blockedSites', 'isTimerActive']);
        const blockedSites = result.blockedSites || [];
        const isTimerActive = result.isTimerActive || false;

        // Only block during active focus sessions
        if (!isTimerActive) return;

        const urlLower = url.toLowerCase();

        for (const site of blockedSites) {
            if (urlLower.includes(site.toLowerCase())) {
                // Redirect to blocked page
                const blockedPageUrl = chrome.runtime.getURL('blocked.html') + '?site=' + encodeURIComponent(site);
                chrome.tabs.update(tabId, { url: blockedPageUrl });

                // Show notification
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: 'icons/icon128.png',
                    title: '🍅 Stay Focused!',
                    message: `${site} is blocked during your Pomodoro session.`,
                    priority: 2
                });

                break;
            }
        }
    } catch (error) {
        console.error('Error checking blocked site:', error);
    }
}
