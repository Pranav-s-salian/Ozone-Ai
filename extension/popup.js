// OzoneAI Popup - Routes images to /analyze/image, text to /analyze/report
// DEBUG LOGGING ENABLED

let currentChatId = Date.now().toString();
let messages = [];
let isTyping = false;

const API_URL = 'http://localhost:8000';

console.log('[OzoneAI Popup] Initializing...');
console.log('[OzoneAI Popup] API URL:', API_URL);

const messagesContainer = document.getElementById('messagesContainer');
const emptyState = document.getElementById('emptyState');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const newChatBtn = document.getElementById('newChatBtn');
const historyBtn = document.getElementById('historyBtn');
const dropZone = document.getElementById('dropZone');

// Load chat
function loadChat() {
  console.log('[OzoneAI Popup] Loading chat from storage...');
  chrome.storage.local.get(['currentChat'], (result) => {
    if (result.currentChat?.messages?.length > 0) {
      messages = result.currentChat.messages;
      currentChatId = result.currentChat.id;
      console.log('[OzoneAI Popup] Loaded', messages.length, 'messages');
      renderMessages();
    } else {
      console.log('[OzoneAI Popup] No existing chat found');
    }
  });
  
  // Check for pending analysis from context menu
  chrome.storage.local.get(['pendingAnalysis'], (result) => {
    if (result.pendingAnalysis) {
      console.log('[OzoneAI Popup] Found pending analysis:', result.pendingAnalysis);
      const { content, type } = result.pendingAnalysis;
      chrome.storage.local.remove('pendingAnalysis');
      
      if (type === 'image') {
        console.log('[OzoneAI Popup] Pending is IMAGE, routing to /analyze/image');
        addMessage('user', 'Analyzing image...', content);
        sendImageAnalysis(content);
      } else {
        console.log('[OzoneAI Popup] Pending is TEXT, routing to /analyze/report');
        addMessage('user', content);
        sendTextAnalysis(content);
      }
    }
  });
}

function renderMessages() {
  console.log('[OzoneAI Popup] Rendering', messages.length, 'messages');
  if (messages.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }
  
  emptyState.style.display = 'none';
  
  messagesContainer.innerHTML = messages.map(msg => {
    const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    let contentHtml = '';
    if (msg.imageUrl) {
      contentHtml = `<div class="message-image-preview"><img src="${msg.imageUrl}" alt="Image" /></div>`;
      if (msg.content && msg.content !== 'Analyzing image...') {
        contentHtml += `<div>${escapeHtml(msg.content)}</div>`;
      }
    } else {
      contentHtml = escapeHtml(msg.content).replace(/\n/g, '<br>');
    }

    return `
      <div class="message ${msg.role}">
        <div class="message-avatar">${msg.role === 'assistant' ? '◉' : '●'}</div>
        <div class="message-content">
          ${contentHtml}
          <div class="message-time">${time}</div>
        </div>
      </div>
    `;
  }).join('');
  
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showTyping() {
  if (isTyping) return;
  isTyping = true;
  console.log('[OzoneAI Popup] Showing typing indicator');
  
  const typingDiv = document.createElement('div');
  typingDiv.className = 'message assistant';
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

function hideTyping() {
  isTyping = false;
  console.log('[OzoneAI Popup] Hiding typing indicator');
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.remove();
}

function addMessage(role, content, imageUrl = null) {
  console.log('[OzoneAI Popup] Adding message:', { role, contentLength: content?.length, hasImage: !!imageUrl });
  messages.push({ role, content, imageUrl, timestamp: Date.now() });
  saveChat();
  renderMessages();
}

function saveChat() {
  chrome.storage.local.set({ 
    currentChat: { id: currentChatId, messages, lastUpdated: Date.now() }
  });
  
  chrome.storage.local.get(['chatHistory'], (result) => {
    const history = result.chatHistory || [];
    const idx = history.findIndex(c => c.id === currentChatId);
    const chat = { id: currentChatId, messages, lastUpdated: Date.now() };
    
    if (idx >= 0) history[idx] = chat;
    else history.unshift(chat);
    
    chrome.storage.local.set({ chatHistory: history.slice(0, 50) });
  });
}

// Send IMAGE to /analyze/image endpoint
async function sendImageAnalysis(imageData) {
  console.log('[OzoneAI Popup] ========== IMAGE ANALYSIS ==========');
  console.log('[OzoneAI Popup] Image data type:', typeof imageData);
  console.log('[OzoneAI Popup] Image data length:', imageData?.length);
  console.log('[OzoneAI Popup] Image data preview:', imageData?.substring(0, 100));
  console.log('[OzoneAI Popup] Endpoint:', `${API_URL}/analyze/image`);
  
  showTyping();
  
  try {
    console.log('[OzoneAI Popup] Sending POST request to /analyze/image...');
    const startTime = Date.now();
    
    const response = await fetch(`${API_URL}/analyze/image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageData, store_in_neo4j: true })
    });
    
    const elapsed = Date.now() - startTime;
    console.log('[OzoneAI Popup] Response received in', elapsed, 'ms');
    console.log('[OzoneAI Popup] Response status:', response.status);
    console.log('[OzoneAI Popup] Response ok:', response.ok);
    
    hideTyping();
    
    if (response.ok) {
      const data = await response.json();
      console.log('[OzoneAI Popup] Response data keys:', Object.keys(data));
      console.log('[OzoneAI Popup] Has analysis:', !!data.analysis);
      console.log('[OzoneAI Popup] Has report:', !!data.report);
      console.log('[OzoneAI Popup] Has extracted_text:', !!data.extracted_text);
      if (data.extracted_text) {
        console.log('[OzoneAI Popup] Extracted text preview:', data.extracted_text.substring(0, 200));
      }
      
      let report = formatReport(data);
      
      if (data.extracted_text) {
        report += `\n\n📝 Extracted Text:\n"${data.extracted_text.substring(0, 300)}${data.extracted_text.length > 300 ? '...' : ''}"`;
      }
      
      addMessage('assistant', report);
    } else {
      const error = await response.text();
      console.error('[OzoneAI Popup] Image analysis failed:', error);
      addMessage('assistant', `⚠️ Image analysis failed: ${error}`);
    }
  } catch (err) {
    hideTyping();
    console.error('[OzoneAI Popup] Image analysis error:', err);
    console.error('[OzoneAI Popup] Error name:', err.name);
    console.error('[OzoneAI Popup] Error message:', err.message);
    addMessage('assistant', '⚠️ Could not connect to image analysis service. Make sure the server is running.');
  }
  
  console.log('[OzoneAI Popup] ========== END IMAGE ANALYSIS ==========');
}

// Send TEXT to /analyze/report endpoint
async function sendTextAnalysis(content) {
  console.log('[OzoneAI Popup] ========== TEXT ANALYSIS ==========');
  console.log('[OzoneAI Popup] Content length:', content?.length);
  console.log('[OzoneAI Popup] Content preview:', content?.substring(0, 200));
  console.log('[OzoneAI Popup] Endpoint:', `${API_URL}/analyze/report`);
  
  showTyping();
  
  try {
    console.log('[OzoneAI Popup] Sending POST request to /analyze/report...');
    const startTime = Date.now();
    
    const response = await fetch(`${API_URL}/analyze/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: content, store_in_neo4j: true })
    });
    
    const elapsed = Date.now() - startTime;
    console.log('[OzoneAI Popup] Response received in', elapsed, 'ms');
    console.log('[OzoneAI Popup] Response status:', response.status);
    console.log('[OzoneAI Popup] Response ok:', response.ok);
    
    hideTyping();
    
    if (response.ok) {
      const data = await response.json();
      console.log('[OzoneAI Popup] Response data keys:', Object.keys(data));
      console.log('[OzoneAI Popup] Has analysis:', !!data.analysis);
      console.log('[OzoneAI Popup] Has report:', !!data.report);
      
      addMessage('assistant', formatReport(data));
    } else {
      const error = await response.text();
      console.error('[OzoneAI Popup] Text analysis failed:', error);
      addMessage('assistant', '⚠️ Analysis service unavailable. Please try again.');
    }
  } catch (err) {
    hideTyping();
    console.error('[OzoneAI Popup] Text analysis error:', err);
    console.error('[OzoneAI Popup] Error name:', err.name);
    console.error('[OzoneAI Popup] Error message:', err.message);
    addMessage('assistant', '⚠️ Could not connect to analysis service. Make sure the server is running.');
  }
  
  console.log('[OzoneAI Popup] ========== END TEXT ANALYSIS ==========');
}

function formatReport(data) {
  const analysis = data.analysis;
  let msg = '📊 Analysis Complete\n\n';
  
  if (!analysis) {
    console.log('[OzoneAI Popup] No analysis in response, using report/error');
    return data.report || data.error || 'Analysis completed but no results available.';
  }
  
  if (analysis?.final_verdict) {
    const v = analysis.final_verdict;
    const emoji = v.overall_score >= 70 ? '✅' : v.overall_score >= 40 ? '⚠️' : '❌';
    msg += `${emoji} Verdict: ${v.status || 'Unknown'}\n`;
    msg += `📈 Score: ${v.overall_score || 0}/100\n`;
    if (v.summary_statement) {
      msg += `\n${v.summary_statement.substring(0, 200)}${v.summary_statement.length > 200 ? '...' : ''}`;
    }
  }
  
  if (analysis?.content_analysis?.credibility_score?.rating_text) {
    msg += `\n\n🔍 Credibility: ${analysis.content_analysis.credibility_score.rating_text}`;
  }
  
  if (analysis?.content_analysis?.political_bias?.rating) {
    msg += `\n⚖️ Bias: ${analysis.content_analysis.political_bias.rating}`;
  }
  
  return msg;
}

async function sendMessage() {
  const content = messageInput.value.trim();
  if (!content) return;
  
  console.log('[OzoneAI Popup] User typed message:', content.substring(0, 100));
  
  addMessage('user', content);
  messageInput.value = '';
  messageInput.style.height = 'auto';
  sendBtn.disabled = true;
  
  // Check if it's an image URL
  const isImage = isImageUrl(content);
  console.log('[OzoneAI Popup] Is image URL:', isImage);
  
  if (isImage) {
    await sendImageAnalysis(content);
  } else {
    await sendTextAnalysis(content);
  }
}

function isImageUrl(url) {
  const result = /\.(jpg|jpeg|png|gif|webp|bmp)(\?.*)?$/i.test(url) || 
         url.startsWith('data:image/');
  console.log('[OzoneAI Popup] isImageUrl check:', url?.substring(0, 50), '->', result);
  return result;
}

// New chat
newChatBtn.addEventListener('click', () => {
  console.log('[OzoneAI Popup] New chat clicked');
  currentChatId = Date.now().toString();
  messages = [];
  emptyState.style.display = 'flex';
  messagesContainer.innerHTML = '';
  messagesContainer.appendChild(emptyState);
  messageInput.value = '';
  saveChat();
});

// History
historyBtn.addEventListener('click', () => {
  console.log('[OzoneAI Popup] History clicked');
  chrome.storage.local.get(['chatHistory'], (result) => {
    const history = result.chatHistory || [];
    console.log('[OzoneAI Popup] Chat history count:', history.length);
    if (history.length === 0) {
      alert('No chat history yet');
    } else {
      const titles = history.slice(0, 10).map((chat, i) => 
        `${i + 1}. ${new Date(chat.lastUpdated).toLocaleString()} (${chat.messages.length} msgs)`
      ).join('\n');
      alert('Recent Chats:\n\n' + titles);
    }
  });
});

// Input handling
messageInput.addEventListener('input', () => {
  sendBtn.disabled = !messageInput.value.trim();
  messageInput.style.height = 'auto';
  messageInput.style.height = Math.min(messageInput.scrollHeight, 80) + 'px';
});

messageInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!sendBtn.disabled) sendMessage();
  }
});

sendBtn.addEventListener('click', sendMessage);

// Drag and drop - AUTO SEND with proper routing
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', async (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  
  console.log('[OzoneAI Popup] ========== DROP EVENT ==========');
  console.log('[OzoneAI Popup] Files count:', e.dataTransfer.files.length);
  console.log('[OzoneAI Popup] Types:', Array.from(e.dataTransfer.types));
  
  // Handle files (images)
  if (e.dataTransfer.files.length > 0) {
    const file = e.dataTransfer.files[0];
    console.log('[OzoneAI Popup] File dropped:', file.name, file.type, file.size);
    
    if (file.type.startsWith('image/')) {
      console.log('[OzoneAI Popup] File is IMAGE, reading as base64...');
      const reader = new FileReader();
      reader.onload = async (event) => {
        const imageData = event.target.result;
        console.log('[OzoneAI Popup] Base64 image length:', imageData.length);
        addMessage('user', 'Analyzing image...', imageData);
        await sendImageAnalysis(imageData);
      };
      reader.readAsDataURL(file);
      return;
    }
  }
  
  // Handle text/URL
  const text = e.dataTransfer.getData('text/plain');
  const url = e.dataTransfer.getData('text/uri-list');
  const html = e.dataTransfer.getData('text/html');
  
  console.log('[OzoneAI Popup] text/plain:', text?.substring(0, 100));
  console.log('[OzoneAI Popup] text/uri-list:', url?.substring(0, 100));
  console.log('[OzoneAI Popup] text/html length:', html?.length);
  
  // Check if it's an image URL from HTML
  if (html) {
    const imgMatch = html.match(/<img[^>]+src="([^"]+)"/i);
    if (imgMatch && imgMatch[1]) {
      const imgUrl = imgMatch[1];
      console.log('[OzoneAI Popup] Found image in HTML:', imgUrl.substring(0, 100));
      addMessage('user', 'Analyzing image...', imgUrl);
      await sendImageAnalysis(imgUrl);
      return;
    }
  }
  
  // Check if URL is an image
  const content = url || text;
  if (content) {
    const isImage = isImageUrl(content);
    console.log('[OzoneAI Popup] Content is image:', isImage);
    
    if (isImage) {
      addMessage('user', 'Analyzing image...', content);
      await sendImageAnalysis(content);
    } else {
      addMessage('user', content);
      await sendTextAnalysis(content);
    }
  } else {
    console.log('[OzoneAI Popup] No content found in drop');
  }
  
  console.log('[OzoneAI Popup] ========== END DROP EVENT ==========');
});

// Listen for content from content script
chrome.runtime.onMessage.addListener(async (message) => {
  console.log('[OzoneAI Popup] Received message:', message.type);
  
  if (message.type === 'CONTENT_DROPPED') {
    const { data } = message;
    console.log('[OzoneAI Popup] Content dropped from page:', data.type);
    
    if (data.type === 'image') {
      addMessage('user', 'Analyzing image...', data.content);
      await sendImageAnalysis(data.content);
    } else {
      addMessage('user', data.content);
      await sendTextAnalysis(data.content);
    }
  }
  
  if (message.type === 'SELECTION_TEXT') {
    console.log('[OzoneAI Popup] Selection text received:', message.text?.substring(0, 100));
    addMessage('user', message.text);
    await sendTextAnalysis(message.text);
  }
});

// Request selection from active tab
function requestSelection() {
  console.log('[OzoneAI Popup] Requesting selection from active tab...');
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs?.[0]) {
      console.log('[OzoneAI Popup] No active tab found');
      return;
    }
    console.log('[OzoneAI Popup] Active tab:', tabs[0].url);
    
    chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_SELECTION' }, async (response) => {
      if (chrome.runtime.lastError) {
        console.log('[OzoneAI Popup] Selection request error:', chrome.runtime.lastError.message);
        return;
      }
      if (response?.selection) {
        console.log('[OzoneAI Popup] Got selection:', response.selection.substring(0, 100));
        addMessage('user', response.selection);
        await sendTextAnalysis(response.selection);
      } else {
        console.log('[OzoneAI Popup] No selection found');
      }
    });
  });
}

// Initialize
console.log('[OzoneAI Popup] Starting initialization...');
loadChat();
requestSelection();
console.log('[OzoneAI Popup] Initialization complete');
