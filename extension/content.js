// OzoneAI Content Script - Routes images to /analyze/image, text to /analyze/report
// DEBUG LOGGING ENABLED

const API_URL = 'http://localhost:8000';

let isEnabled = true;
let draggedContent = null;
let floatingChatbot = null;
let dropOverlay = null;

console.log('[OzoneAI Content] Script loaded on:', window.location.href);
console.log('[OzoneAI Content] API URL:', API_URL);

// Check if extension is enabled
chrome.storage.local.get(['extensionEnabled'], (result) => {
  isEnabled = result.extensionEnabled !== false;
  console.log('[OzoneAI Content] Extension enabled:', isEnabled);
  if (isEnabled) {
    showIndicator();
    createDropOverlay();
  }
});

// Listen for messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[OzoneAI Content] Received message:', message.type);
  
  if (message.type === 'EXTENSION_TOGGLED') {
    isEnabled = message.enabled;
    console.log('[OzoneAI Content] Extension toggled:', isEnabled);
    if (isEnabled) {
      showIndicator();
      createDropOverlay();
    } else {
      hideIndicator();
      hideFloatingChatbot();
    }
  }
  
  if (message.type === 'GET_SELECTION') {
    const selection = window.getSelection().toString().trim();
    console.log('[OzoneAI Content] Selection requested, found:', selection?.substring(0, 100));
    sendResponse({
      selection: selection || null,
      metadata: { url: window.location.href, title: document.title }
    });
    return true;
  }
});

function showIndicator() {
  if (document.getElementById('ozoneai-indicator')) return;
  
  console.log('[OzoneAI Content] Showing indicator');
  const indicator = document.createElement('div');
  indicator.id = 'ozoneai-indicator';
  indicator.innerHTML = '● OzoneAI Active';
  document.body.appendChild(indicator);
  
  setTimeout(() => {
    indicator.style.opacity = '0';
    indicator.style.transition = 'opacity 0.3s';
    setTimeout(() => indicator.remove(), 300);
  }, 2500);
}

function hideIndicator() {
  const indicator = document.getElementById('ozoneai-indicator');
  if (indicator) indicator.remove();
}

function createDropOverlay() {
  if (dropOverlay) return;
  
  console.log('[OzoneAI Content] Creating drop overlay');
  dropOverlay = document.createElement('div');
  dropOverlay.id = 'ozoneai-drop-overlay';
  dropOverlay.innerHTML = '<div class="drop-hint">Drop to <span>analyze</span> with OzoneAI</div>';
  document.body.appendChild(dropOverlay);
}

function createFloatingChatbot() {
  if (floatingChatbot) return floatingChatbot;
  
  console.log('[OzoneAI Content] Creating floating chatbot');
  const chatbot = document.createElement('div');
  chatbot.id = 'ozoneai-floating-chatbot';
  chatbot.innerHTML = `
    <div class="chatbot-header">
      <div class="chatbot-logo">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="12" r="10"/>
        </svg>
        <span>OzoneAI</span>
      </div>
      <div class="chatbot-actions">
        <button class="chatbot-close" id="chatbot-close">×</button>
      </div>
    </div>
    <div class="chatbot-messages" id="chatbot-messages">
      <div class="chatbot-empty">
        <div class="empty-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>
        <h3>Drag & Drop to Analyze</h3>
        <p>Text • Links • Images • Posts</p>
        <div class="empty-hint">✨ Auto-sends on drop</div>
      </div>
    </div>
    <div class="chatbot-input-container">
      <div class="chatbot-input-wrapper" id="chatbot-drop-zone">
        <textarea 
          class="chatbot-input" 
          id="chatbot-input" 
          placeholder="Drop content or type..."
          rows="1"
        ></textarea>
        <button class="chatbot-send" id="chatbot-send" disabled>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(chatbot);
  floatingChatbot = chatbot;
  
  document.getElementById('chatbot-close').addEventListener('click', hideFloatingChatbot);
  
  const input = document.getElementById('chatbot-input');
  const sendBtn = document.getElementById('chatbot-send');
  const dropZone = document.getElementById('chatbot-drop-zone');
  
  input.addEventListener('input', () => {
    sendBtn.disabled = !input.value.trim();
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 80) + 'px';
  });
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!sendBtn.disabled) sendChatMessage();
    }
  });
  
  sendBtn.addEventListener('click', sendChatMessage);
  
  // Drop zone - AUTO SEND
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });
  
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });
  
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    console.log('[OzoneAI Content] Drop on chatbot input zone');
    handleDropAndSend(e);
  });
  
  return chatbot;
}

function showFloatingChatbot() {
  console.log('[OzoneAI Content] Showing floating chatbot');
  const chatbot = createFloatingChatbot();
  chatbot.style.display = 'flex';
  setTimeout(() => chatbot.classList.add('visible'), 10);
}

function hideFloatingChatbot() {
  console.log('[OzoneAI Content] Hiding floating chatbot');
  if (floatingChatbot) {
    floatingChatbot.classList.remove('visible');
    setTimeout(() => { floatingChatbot.style.display = 'none'; }, 300);
  }
}

function addChatMessage(role, content, imageUrl = null) {
  console.log('[OzoneAI Content] Adding chat message:', { role, contentLength: content?.length, hasImage: !!imageUrl });
  
  const messagesContainer = document.getElementById('chatbot-messages');
  const empty = messagesContainer.querySelector('.chatbot-empty');
  if (empty) empty.remove();
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `chatbot-message ${role}`;
  
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  let contentHtml = '';
  if (imageUrl) {
    contentHtml = `
      <div class="message-image-preview">
        <img src="${imageUrl}" alt="Image" onerror="this.style.display='none'" />
      </div>
      ${content ? `<div class="message-text">${escapeHtml(content)}</div>` : ''}
    `;
  } else {
    contentHtml = escapeHtml(content).replace(/\n/g, '<br>');
  }
  
  messageDiv.innerHTML = `
    <div class="message-avatar">${role === 'assistant' ? '◉' : '●'}</div>
    <div class="message-content">
      ${contentHtml}
      <div class="message-time">${time}</div>
    </div>
  `;
  
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showTypingIndicator() {
  console.log('[OzoneAI Content] Showing typing indicator');
  const messagesContainer = document.getElementById('chatbot-messages');
  
  const typingDiv = document.createElement('div');
  typingDiv.className = 'chatbot-message assistant';
  typingDiv.id = 'typing-indicator';
  typingDiv.innerHTML = `
    <div class="message-avatar">◉</div>
    <div class="message-content">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>
  `;
  
  messagesContainer.appendChild(typingDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function hideTypingIndicator() {
  console.log('[OzoneAI Content] Hiding typing indicator');
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.remove();
}

// Send IMAGE to /analyze/image endpoint
async function sendImageAnalysis(imageData) {
  console.log('[OzoneAI Content] ========== IMAGE ANALYSIS ==========');
  console.log('[OzoneAI Content] Image data type:', typeof imageData);
  console.log('[OzoneAI Content] Image data length:', imageData?.length);
  console.log('[OzoneAI Content] Image data preview:', imageData?.substring(0, 100));
  console.log('[OzoneAI Content] Endpoint:', `${API_URL}/analyze/image`);
  
  showTypingIndicator();
  
  try {
    console.log('[OzoneAI Content] Sending POST request...');
    const startTime = Date.now();
    
    const response = await fetch(`${API_URL}/analyze/image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageData, store_in_neo4j: true })
    });
    
    const elapsed = Date.now() - startTime;
    console.log('[OzoneAI Content] Response in', elapsed, 'ms, status:', response.status);
    
    hideTypingIndicator();
    
    if (response.ok) {
      const data = await response.json();
      console.log('[OzoneAI Content] Response keys:', Object.keys(data));
      console.log('[OzoneAI Content] Extracted text:', data.extracted_text?.substring(0, 200));
      
      let report = formatReport(data);
      if (data.extracted_text) {
        report += `\n\n📝 Extracted:\n"${data.extracted_text.substring(0, 200)}..."`;
      }
      addChatMessage('assistant', report);
    } else {
      const error = await response.text();
      console.error('[OzoneAI Content] Image analysis failed:', error);
      addChatMessage('assistant', '⚠️ Image analysis failed.');
    }
  } catch (err) {
    hideTypingIndicator();
    console.error('[OzoneAI Content] Image analysis error:', err);
    addChatMessage('assistant', '⚠️ Could not connect to server.');
  }
  
  console.log('[OzoneAI Content] ========== END IMAGE ANALYSIS ==========');
}

// Send TEXT to /analyze/report endpoint
async function sendTextAnalysis(content) {
  console.log('[OzoneAI Content] ========== TEXT ANALYSIS ==========');
  console.log('[OzoneAI Content] Content length:', content?.length);
  console.log('[OzoneAI Content] Content preview:', content?.substring(0, 200));
  console.log('[OzoneAI Content] Endpoint:', `${API_URL}/analyze/report`);
  
  showTypingIndicator();
  
  try {
    console.log('[OzoneAI Content] Sending POST request...');
    const startTime = Date.now();
    
    const response = await fetch(`${API_URL}/analyze/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: content, store_in_neo4j: true })
    });
    
    const elapsed = Date.now() - startTime;
    console.log('[OzoneAI Content] Response in', elapsed, 'ms, status:', response.status);
    
    hideTypingIndicator();
    
    if (response.ok) {
      const data = await response.json();
      console.log('[OzoneAI Content] Response keys:', Object.keys(data));
      addChatMessage('assistant', formatReport(data));
    } else {
      const error = await response.text();
      console.error('[OzoneAI Content] Text analysis failed:', error);
      addChatMessage('assistant', '⚠️ Analysis service unavailable.');
    }
  } catch (err) {
    hideTypingIndicator();
    console.error('[OzoneAI Content] Text analysis error:', err);
    addChatMessage('assistant', '⚠️ Could not connect to server.');
  }
  
  console.log('[OzoneAI Content] ========== END TEXT ANALYSIS ==========');
}

function formatReport(data) {
  const analysis = data.analysis;
  let msg = '📊 Analysis Complete\n\n';
  
  if (!analysis) {
    return data.report || data.error || 'Analysis completed.';
  }
  
  if (analysis?.final_verdict) {
    const v = analysis.final_verdict;
    const emoji = v.overall_score >= 70 ? '✅' : v.overall_score >= 40 ? '⚠️' : '❌';
    msg += `${emoji} Verdict: ${v.status || 'Unknown'}\n`;
    msg += `📈 Score: ${v.overall_score || 0}/100\n`;
    if (v.summary_statement) {
      msg += `\n${v.summary_statement.substring(0, 180)}...`;
    }
  }
  
  return msg;
}

function isImageUrl(url) {
  const result = /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url) || 
         url.startsWith('data:image/');
  console.log('[OzoneAI Content] isImageUrl:', url?.substring(0, 50), '->', result);
  return result;
}

async function sendChatMessage() {
  const input = document.getElementById('chatbot-input');
  const content = input.value.trim();
  if (!content) return;
  
  console.log('[OzoneAI Content] User typed:', content.substring(0, 100));
  
  input.value = '';
  input.style.height = 'auto';
  document.getElementById('chatbot-send').disabled = true;
  
  if (isImageUrl(content)) {
    addChatMessage('user', 'Analyzing image...', content);
    await sendImageAnalysis(content);
  } else {
    addChatMessage('user', content);
    await sendTextAnalysis(content);
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Capture content from element
function captureContent(element) {
  console.log('[OzoneAI Content] Capturing content from:', element.tagName);
  
  const selection = window.getSelection().toString().trim();
  if (selection) {
    console.log('[OzoneAI Content] Found selection:', selection.substring(0, 100));
    return { type: 'text', content: selection };
  }
  
  if (element.tagName === 'IMG') {
    console.log('[OzoneAI Content] Element is IMG:', element.src?.substring(0, 100));
    return { type: 'image', content: element.src, metadata: { alt: element.alt } };
  }
  
  if (element.tagName === 'A' || element.closest('a')) {
    const link = element.tagName === 'A' ? element : element.closest('a');
    const img = link.querySelector('img');
    if (img) {
      console.log('[OzoneAI Content] Link contains IMG:', img.src?.substring(0, 100));
      return { type: 'image', content: img.src, metadata: { alt: img.alt } };
    }
    console.log('[OzoneAI Content] Element is link:', link.href?.substring(0, 100));
    return { type: 'link', content: link.href, metadata: { text: link.textContent.trim() } };
  }
  
  const post = element.closest('article, [role="article"], .post');
  if (post) {
    const images = Array.from(post.querySelectorAll('img')).map(img => img.src).filter(Boolean);
    console.log('[OzoneAI Content] Found post with', images.length, 'images');
    if (images.length > 0) {
      return { type: 'image', content: images[0], metadata: { additionalImages: images.slice(1) } };
    }
    return { type: 'text', content: post.textContent.trim().substring(0, 800) };
  }
  
  if (element.textContent?.trim()) {
    console.log('[OzoneAI Content] Using element text:', element.textContent.substring(0, 100));
    return { type: 'text', content: element.textContent.trim().substring(0, 500) };
  }
  
  console.log('[OzoneAI Content] No content captured');
  return null;
}

// Handle drop and AUTO SEND with proper routing
async function handleDropAndSend(e) {
  console.log('[OzoneAI Content] ========== HANDLING DROP ==========');
  console.log('[OzoneAI Content] Dragged content:', draggedContent);
  console.log('[OzoneAI Content] Files:', e.dataTransfer?.files?.length);
  console.log('[OzoneAI Content] Types:', Array.from(e.dataTransfer?.types || []));
  
  let content = draggedContent;
  
  // Handle file drops (images)
  if (e.dataTransfer?.files?.length > 0) {
    const file = e.dataTransfer.files[0];
    console.log('[OzoneAI Content] File dropped:', file.name, file.type, file.size);
    
    if (file.type.startsWith('image/')) {
      console.log('[OzoneAI Content] Reading file as base64...');
      const reader = new FileReader();
      reader.onload = async (event) => {
        const imgData = event.target.result;
        console.log('[OzoneAI Content] Base64 length:', imgData.length);
        addChatMessage('user', 'Analyzing image...', imgData);
        await sendImageAnalysis(imgData);
      };
      reader.readAsDataURL(file);
      draggedContent = null;
      if (dropOverlay) dropOverlay.classList.remove('visible');
      return;
    }
  }
  
  // Handle HTML with images
  const html = e.dataTransfer?.getData('text/html');
  console.log('[OzoneAI Content] HTML data length:', html?.length);
  
  if (html) {
    const imgMatch = html.match(/<img[^>]+src="([^"]+)"/i);
    if (imgMatch?.[1]) {
      const imageUrl = imgMatch[1];
      console.log('[OzoneAI Content] Found image in HTML:', imageUrl.substring(0, 100));
      addChatMessage('user', 'Analyzing image...', imageUrl);
      await sendImageAnalysis(imageUrl);
      draggedContent = null;
      if (dropOverlay) dropOverlay.classList.remove('visible');
      return;
    }
  }
  
  // Handle text/URL from dataTransfer
  const text = e.dataTransfer?.getData('text/plain');
  const url = e.dataTransfer?.getData('text/uri-list');
  console.log('[OzoneAI Content] text/plain:', text?.substring(0, 100));
  console.log('[OzoneAI Content] text/uri-list:', url?.substring(0, 100));
  
  if (!content) {
    const data = url || text;
    if (data) {
      if (isImageUrl(data)) {
        content = { type: 'image', content: data };
      } else {
        content = { type: 'text', content: data };
      }
    }
  }
  
  // Route based on content type
  if (content) {
    console.log('[OzoneAI Content] Final content type:', content.type);
    console.log('[OzoneAI Content] Final content preview:', content.content?.substring(0, 100));
    
    if (content.type === 'image') {
      addChatMessage('user', 'Analyzing image...', content.content);
      await sendImageAnalysis(content.content);
    } else {
      addChatMessage('user', content.content);
      await sendTextAnalysis(content.content);
    }
    
    chrome.runtime.sendMessage({ type: 'CONTENT_DROPPED', data: content });
  } else {
    console.log('[OzoneAI Content] No content to process');
  }
  
  draggedContent = null;
  if (dropOverlay) dropOverlay.classList.remove('visible');
  console.log('[OzoneAI Content] ========== END DROP ==========');
}

// Drag events
document.addEventListener('dragstart', (e) => {
  if (!isEnabled) return;
  
  console.log('[OzoneAI Content] ========== DRAG START ==========');
  console.log('[OzoneAI Content] Target:', e.target.tagName);
  
  draggedContent = captureContent(e.target);
  console.log('[OzoneAI Content] Captured:', draggedContent);
  
  setTimeout(() => {
    if (draggedContent) {
      console.log('[OzoneAI Content] Showing chatbot for drag');
      showFloatingChatbot();
      if (dropOverlay) dropOverlay.classList.add('visible');
    }
  }, 100);
});

document.addEventListener('dragover', (e) => {
  if (!isEnabled) return;
  
  if (e.clientX > window.innerWidth - 80) {
    showFloatingChatbot();
  }
  
  const chatbot = document.getElementById('ozoneai-floating-chatbot');
  if (chatbot?.contains(e.target)) {
    e.preventDefault();
    chatbot.classList.add('drag-over');
  }
});

document.addEventListener('dragend', () => {
  console.log('[OzoneAI Content] Drag ended');
  draggedContent = null;
  if (dropOverlay) dropOverlay.classList.remove('visible');
  
  const chatbot = document.getElementById('ozoneai-floating-chatbot');
  if (chatbot) chatbot.classList.remove('drag-over');
});

document.addEventListener('drop', (e) => {
  if (!isEnabled) return;
  
  console.log('[OzoneAI Content] Drop event on:', e.target.tagName);
  
  const chatbot = document.getElementById('ozoneai-floating-chatbot');
  if (chatbot?.contains(e.target)) {
    e.preventDefault();
    handleDropAndSend(e);
    chatbot.classList.remove('drag-over');
  }
  
  if (dropOverlay) dropOverlay.classList.remove('visible');
});

document.addEventListener('dragleave', (e) => {
  const chatbot = document.getElementById('ozoneai-floating-chatbot');
  if (chatbot && e.target === chatbot) {
    chatbot.classList.remove('drag-over');
  }
});

console.log('[OzoneAI Content] Script initialization complete');
