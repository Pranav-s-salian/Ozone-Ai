// OzoneAI Background Service Worker
console.log('OzoneAI background service worker started');

// Initialize extension state
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ 
    extensionEnabled: true,
    droppedItems: []
  });
  console.log('OzoneAI extension installed');
});

// Listen for messages
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Handle content dropped
  if (request.type === 'CONTENT_DROPPED' || request.action === 'contentDropped') {
    const content = request.data || request.content;
    console.log('Content dropped:', content);
    
    // Store in history
    chrome.storage.local.get(['droppedItems'], (result) => {
      const items = result.droppedItems || [];
      items.unshift({
        ...content,
        timestamp: Date.now()
      });
      
      if (items.length > 50) items.length = 50;
      chrome.storage.local.set({ droppedItems: items });
    });
    
    sendResponse({ success: true });
  }
  
  // Handle selection request from popup
  if (request.type === 'GET_SELECTION') {
    // Forward to content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_SELECTION' }, sendResponse);
      }
    });
    return true;
  }
  
  return true;
});

// Context menu for selected text
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'ozoneai-analyze',
    title: 'Analyze with OzoneAI',
    contexts: ['selection', 'link', 'image']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'ozoneai-analyze') {
    let content = info.selectionText || info.linkUrl || info.srcUrl;
    
    // Send to popup
    chrome.storage.local.set({ 
      pendingAnalysis: {
        content,
        type: info.selectionText ? 'text' : (info.linkUrl ? 'link' : 'image'),
        timestamp: Date.now()
      }
    });
    
    // Open popup
    chrome.action.openPopup();
  }
});
