// Background service worker for website blocking

// Listen for tab updates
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

        // Only block during active timer sessions
        if (!isTimerActive) return;

        const urlLower = url.toLowerCase();

        for (const site of blockedSites) {
            if (urlLower.includes(site.toLowerCase())) {
                // Redirect to blocked page instead of minimizing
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
