// Get the blocked site from URL params
const params = new URLSearchParams(window.location.search);
const site = params.get('site');
if (site) {
    document.getElementById('blockedSite').textContent = site + ' is blocked';
}

// Close the tab when button is clicked
document.getElementById('closeBtn').addEventListener('click', () => {
    chrome.tabs.getCurrent((tab) => {
        chrome.tabs.remove(tab.id);
    });
});
