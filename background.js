// Background service worker for Recipe Extractor

// Create context menu on installation
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "extractRecipe",
    title: "Extract Recipe",
    contexts: ["selection"],
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "extractRecipe" && info.selectionText) {
    // Store the selected text with autoProcess flag
    chrome.storage.local.set({
      pendingRecipe: {
        text: info.selectionText,
        url: tab.url,
        timestamp: Date.now(),
        autoProcess: true,
      },
    });

    // Set badge to indicate there's a pending recipe
    chrome.action.setBadgeText({ text: "1" });
    chrome.action.setBadgeBackgroundColor({ color: "#4285f4" });

    // Note: chrome.action.openPopup() doesn't work from background in MV3
    // User needs to click the extension icon to open popup
  }
});

// Listen for messages from popup requesting the pending recipe
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getPendingRecipe") {
    chrome.storage.local.get(["pendingRecipe"], (result) => {
      if (result.pendingRecipe) {
        // Check if it's recent (within last 60 seconds)
        const age = Date.now() - result.pendingRecipe.timestamp;
        if (age < 60000) {
          sendResponse({ success: true, data: result.pendingRecipe });
          // Clear badge
          chrome.action.setBadgeText({ text: "" });
          // Clear stored data after retrieving
          chrome.storage.local.remove(["pendingRecipe"]);
        } else {
          // Expired, clear it
          chrome.storage.local.remove(["pendingRecipe"]);
          chrome.action.setBadgeText({ text: "" });
          sendResponse({ success: false });
        }
      } else {
        sendResponse({ success: false });
      }
    });
    return true; // Keep channel open for async response
  }
});
