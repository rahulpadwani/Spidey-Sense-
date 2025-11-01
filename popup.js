// Popup script for handling user interactions

let currentReport = null;
let currentPageData = null;
let chartInstance = null;
let researchTracker = null;
let knowledgeMapChart = null;
let i18n = null;
let translationService = null;
let googleAI = null;
let currentTranslation = null;
let settings = {
  summaryLength: 'medium',
  takeawaysCount: 3,
  showCharts: true,
  showMetrics: true
};

// Initialize services
if (typeof ResearchTracker !== 'undefined') {
  researchTracker = new ResearchTracker();
}
if (typeof I18n !== 'undefined') {
  i18n = new I18n();
}
if (typeof TranslationService !== 'undefined') {
  translationService = new TranslationService();
}
if (typeof GoogleAIService !== 'undefined') {
  googleAI = new GoogleAIService();
  console.log('Google AI Service initialized:', googleAI.getStatusMessage());
}

// DOM elements
const scanBtn = document.getElementById('scanBtn');
const researchBtn = document.getElementById('researchBtn');
const settingsBtn = document.getElementById('settingsBtn');
const closeSettings = document.getElementById('closeSettings');
const closeResearch = document.getElementById('closeResearch');
const settingsPanel = document.getElementById('settingsPanel');
const researchPanel = document.getElementById('researchPanel');
const loader = document.getElementById('loader');
const error = document.getElementById('error');
const results = document.getElementById('results');
const summaryList = document.getElementById('summaryList');
const takeawaysList = document.getElementById('takeawaysList');
const exportTxtBtn = document.getElementById('exportTxtBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');
const copyBtn = document.getElementById('copyBtn');
// Chat elements are now only in results section (chatSectionResults)

// Settings elements
const summaryLengthSelect = document.getElementById('summaryLength');
const takeawaysCountSelect = document.getElementById('takeawaysCount');
const showChartsCheckbox = document.getElementById('showCharts');
const showMetricsCheckbox = document.getElementById('showMetrics');

// Event listeners
scanBtn.addEventListener('click', scanPage);
researchBtn.addEventListener('click', openResearchPanel);
settingsBtn.addEventListener('click', () => {
  // Hide results and research panel when opening settings
  results.classList.add('hidden');
  researchPanel.classList.add('hidden');
  settingsPanel.classList.remove('hidden');
});
closeSettings.addEventListener('click', () => settingsPanel.classList.add('hidden'));
closeResearch.addEventListener('click', () => researchPanel.classList.add('hidden'));
exportTxtBtn.addEventListener('click', exportAsTxt);
exportPdfBtn.addEventListener('click', exportAsPdf);
copyBtn.addEventListener('click', copyToClipboard);
// Setup toggle for results chat section
const toggleChatResults = document.getElementById('toggleChatResults');
if (toggleChatResults) {
  toggleChatResults.addEventListener('click', () => toggleChatWindow('results'));
}
// Chat event listeners are now set up in setupChatEventListeners() when chat is opened

// Research panel event listeners
document.getElementById('endSessionBtn')?.addEventListener('click', endCurrentSession);
document.getElementById('exportSessionBtn')?.addEventListener('click', exportCurrentSession);
document.getElementById('exportMapBtn')?.addEventListener('click', exportKnowledgeMap);
document.getElementById('exportReportBtn')?.addEventListener('click', exportResearchReport);

// Research tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const tab = e.target.dataset.tab;
    switchResearchTab(tab);
  });
});

// Translation event listeners
document.getElementById('translateBtn')?.addEventListener('click', translateCurrentPage);
document.getElementById('targetLanguageSelect')?.addEventListener('change', (e) => {
  if (e.target.value && currentReport) {
    translateCurrentPage();
  }
});

// Translation toggle buttons
document.getElementById('showOriginalBtn')?.addEventListener('click', () => showOriginalContent());
document.getElementById('showTranslationBtn')?.addEventListener('click', () => showTranslatedContent());

// UI language selector
document.getElementById('uiLanguage')?.addEventListener('change', async (e) => {
  if (i18n) {
    await i18n.setLanguage(e.target.value);
  }
});

// Google AI Settings event listeners
const checkAIStatusBtn = document.getElementById('checkAIStatus');
const aiStatusDisplay = document.getElementById('aiStatusDisplay');

// Check AI APIs status
if (checkAIStatusBtn && aiStatusDisplay) {
  checkAIStatusBtn.addEventListener('click', async () => {
    if (!googleAI) {
      aiStatusDisplay.style.display = 'block';
      aiStatusDisplay.innerHTML = '<span style="color: #ef4444;">❌ Google AI Service not loaded</span>';
      return;
    }
    
    aiStatusDisplay.style.display = 'block';
    aiStatusDisplay.innerHTML = '<div style="text-align: center;"><span>🔄 Checking APIs...</span></div>';
    
    try {
      // Try to check APIs from web page context (where they're actually available)
      let status;
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
          // Check from web page context
          const response = await chrome.tabs.sendMessage(tab.id, { action: 'checkAICapabilities' });
          if (response && response.success) {
            status = response.capabilities;
          } else {
            // Fallback to extension context check
            status = await googleAI.checkAvailability();
          }
        } else {
          // Chrome internal page, use extension context
          status = await googleAI.checkAvailability();
        }
      } catch (err) {
        // Fallback to extension context check
        console.log('Could not check from web page context, using extension context:', err);
        status = await googleAI.checkAvailability();
      }
      
      let html = '<div style="line-height: 2;">';
      html += '<div style="font-weight: bold; margin-bottom: 8px; color: #667eea;">📊 API Status:</div>';
      html += `<div>${status.prompt ? '✅' : '❌'} Prompt API ${status.details.prompt ? `(${status.details.prompt})` : ''}</div>`;
      html += `<div>${status.summarizer ? '✅' : '❌'} Summarizer API ${status.details.summarizer ? `(${status.details.summarizer})` : ''}</div>`;
      html += `<div>${status.writer ? '✅' : '❌'} Writer API ${status.details.writer ? `(${status.details.writer})` : ''}</div>`;
      html += `<div>${status.rewriter ? '✅' : '❌'} Rewriter API ${status.details.rewriter ? `(${status.details.rewriter})` : ''}</div>`;
      html += `<div>${status.proofreader ? '✅' : '❌'} Proofreader API ${status.details.proofreader ? `(${status.details.proofreader})` : ''}</div>`;
      
      // Show debug info if APIs are not available
      if (!status.prompt && !status.summarizer && !status.writer && !status.rewriter && !status.proofreader) {
        html += '<div style="margin-top: 12px; padding: 8px; background: #fef3c7; border-radius: 4px; color: #92400e; font-size: 11px;">';
        html += '⚠️ No Chrome AI APIs available.<br><br>';
        
        if (status.details.error) {
          html += `<strong>Error:</strong> ${status.details.error}<br><br>`;
        }
        
        html += '<strong>Debug Info:</strong><br>';
        html += `• window.ai exists: ${status.debug.aiExists ? 'Yes' : 'No'}<br>`;
        html += `• hasBuiltInAI: ${status.debug.hasBuiltInAI ? 'Yes' : 'No'}<br>`;
        
        if (status.debug.promptError) {
          html += `• Prompt API: ${status.debug.promptError}<br>`;
        }
        if (status.debug.summarizerError) {
          html += `• Summarizer API: ${status.debug.summarizerError}<br>`;
        }
        
        html += '<br><strong>To fix:</strong><br>';
        html += '1. Use Chrome Dev or Canary (version 127+)<br>';
        html += '2. Enable AI flags in chrome://flags<br>';
        html += '3. Restart Chrome completely<br>';
        html += '4. Reload this extension';
        html += '</div>';
      }
      
      html += '</div>';
      
      aiStatusDisplay.innerHTML = html;
    } catch (error) {
      aiStatusDisplay.innerHTML = `<span style="color: #ef4444;">❌ Error: ${error.message}</span>`;
    }
  });
}

// Settings listeners
summaryLengthSelect.addEventListener('change', (e) => {
  settings.summaryLength = e.target.value;
  saveSettings();
});
takeawaysCountSelect.addEventListener('change', (e) => {
  settings.takeawaysCount = parseInt(e.target.value);
  saveSettings();
});
showChartsCheckbox.addEventListener('change', (e) => {
  settings.showCharts = e.target.checked;
  saveSettings();
});
showMetricsCheckbox.addEventListener('change', (e) => {
  settings.showMetrics = e.target.checked;
  saveSettings();
});

// Load settings
function loadSettings() {
  chrome.storage.local.get(['settings'], (result) => {
    if (result.settings) {
      settings = result.settings;
      summaryLengthSelect.value = settings.summaryLength;
      takeawaysCountSelect.value = settings.takeawaysCount;
      showChartsCheckbox.checked = settings.showCharts;
      showMetricsCheckbox.checked = settings.showMetrics;
    }
  });
}

// Save settings
function saveSettings() {
  chrome.storage.local.set({ settings });
}

// Main scan function
async function scanPage() {
  try {
    // Close research panel and settings panel if open to show scan results
    researchPanel.classList.add('hidden');
    settingsPanel.classList.add('hidden');
    showLoader();
    hideError();
    hideResults();
    
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab) {
      throw new Error('No active tab found');
    }
    
    // Check if it's a valid URL
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      throw new Error('Cannot scan Chrome internal pages');
    }
    
    // Try to inject content script if not already present
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content.js']
      });
    } catch (injectionError) {
      // Content script might already be injected, continue
      console.log('Content script injection attempt:', injectionError.message);
    }
    
    // Wait a moment for script to initialize
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Extract content from the page
    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, { action: 'extractContent' });
    } catch (msgError) {
      throw new Error('Please refresh the page and try again.');
    }
    
    if (!response.success) {
      throw new Error(response.error || 'Failed to extract page content');
    }
    
    currentPageData = response.data;
    
    // Validate extracted content
    console.log('📄 Extracted content:', {
      title: currentPageData.title,
      contentLength: currentPageData.content?.length || 0,
      wordCount: currentPageData.wordCount || 0,
      preview: currentPageData.content?.substring(0, 200) || 'No content'
    });
    
    // Check if content is meaningful
    if (!currentPageData.content || currentPageData.content.trim().length < 50) {
      console.warn('⚠️ Very little content extracted. This might be a PDF viewer or dynamic page.');
      // Don't throw error, let it try to summarize what it has
    }
    
    // Try Google AI enhanced summarization first (from web page context)
    let aiEnhanced = false;
    if (googleAI) {
      try {
        // Try to use Summarizer API from web page context where window.ai is available
        let enhancedResult = null;
        
        try {
          // Ensure content script is injected
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
          });
          await new Promise(resolve => setTimeout(resolve, 100));
          
          // Try to get enhanced summary from web page context
          const response = await chrome.tabs.sendMessage(tab.id, {
            action: 'enhancedSummarize',
            pageData: currentPageData,
            settings: settings
          });
          
          if (response && response.success && response.result) {
            enhancedResult = response.result;
            console.log('✅ Got enhanced summary from web page context');
          }
        } catch (pageContextError) {
          console.log('⚠️ Could not use web page context for summarization:', pageContextError);
          // Fallback to extension context (won't work but try anyway)
          enhancedResult = await googleAI.enhancedSummarize(currentPageData, settings);
        }
        
        if (enhancedResult && enhancedResult.summary && enhancedResult.summary.length > 0) {
          // Use AI-generated summary
          const summaryResponse = await chrome.runtime.sendMessage({
            action: 'summarize',
            data: currentPageData,
            settings: settings,
            aiSummary: enhancedResult.summary
          });
          
          if (summaryResponse.success) {
            currentReport = summaryResponse.data;
            currentReport.aiMethod = enhancedResult.method || 'chrome-builtin-summarizer';
            aiEnhanced = true;
            console.log('✅ Using AI-enhanced summary');
          }
        }
      } catch (aiError) {
        console.log('AI enhancement failed, using standard algorithm:', aiError);
      }
    }
    
    // Fallback to standard summarization if AI didn't work
    if (!aiEnhanced) {
      const summaryResponse = await chrome.runtime.sendMessage({
        action: 'summarize',
        data: currentPageData,
        settings: settings
      });
      
      if (!summaryResponse.success) {
        throw new Error(summaryResponse.error || 'Failed to generate summary');
      }
      
      currentReport = summaryResponse.data;
    }
    
    displayResults(currentReport);
    
  } catch (err) {
    showError(err.message);
  } finally {
    hideLoader();
  }
}

// Display results in the UI
function displayResults(report) {
  console.log('📊 Displaying results:', {
    hasSummary: !!report.summary,
    summaryLength: report.summary?.length,
    summaryType: Array.isArray(report.summary),
    hasTakeaways: !!report.takeaways,
    takeawaysLength: report.takeaways?.length,
    takeawaysType: Array.isArray(report.takeaways),
    report: report
  });
  
  // Clear previous results
  summaryList.innerHTML = '';
  takeawaysList.innerHTML = '';
  const chatMessagesResults = document.getElementById('chatMessagesResults');
  if (chatMessagesResults) chatMessagesResults.innerHTML = '';
  
  // Display metrics
  if (settings.showMetrics && report.metrics) {
    document.getElementById('timeSaved').textContent = report.metrics.timeSaved;
    document.getElementById('complexity').textContent = report.metrics.complexity;
    document.getElementById('readTime').textContent = report.metrics.readTime;
    document.getElementById('metricsSection').classList.remove('hidden');
  } else {
    document.getElementById('metricsSection').classList.add('hidden');
  }
  
  // Validate and display summary bullets
  if (report.summary && Array.isArray(report.summary) && report.summary.length > 0) {
    report.summary.forEach(point => {
      if (point && typeof point === 'string' && point.trim().length > 0) {
        const li = document.createElement('li');
        li.textContent = point.trim();
        summaryList.appendChild(li);
      }
    });
  } else {
    console.error('❌ Invalid summary data:', report.summary);
    const li = document.createElement('li');
    li.textContent = 'No summary available. Please try scanning again.';
    li.style.color = '#ef4444';
    summaryList.appendChild(li);
  }
  
  // Validate and display takeaways
  if (report.takeaways && Array.isArray(report.takeaways) && report.takeaways.length > 0) {
    report.takeaways.forEach(takeaway => {
      if (takeaway && typeof takeaway === 'string' && takeaway.trim().length > 0) {
        const li = document.createElement('li');
        li.textContent = takeaway.trim();
        takeawaysList.appendChild(li);
      }
    });
  } else {
    console.error('❌ Invalid takeaways data:', report.takeaways);
    const li = document.createElement('li');
    li.textContent = 'No takeaways available. Please try scanning again.';
    li.style.color = '#ef4444';
    takeawaysList.appendChild(li);
  }
  
  // Display chart if data exists
  if (settings.showCharts && report.chartData) {
    displayChart(report.chartData);
  } else {
    document.getElementById('chartSection').classList.add('hidden');
  }
  
  // Show results
  results.classList.remove('hidden');
  
  // Show context indicator if article context is available (results chat section only)
  const contextIndicatorResults = document.getElementById('contextIndicatorResults');
  
  if (report) {
    useArticleContext = true;
    
    if (contextIndicatorResults) {
      contextIndicatorResults.classList.remove('hidden');
      contextIndicatorResults.classList.remove('disabled');
      contextIndicatorResults.querySelector('.context-text').textContent = 'Using article context';
      const toggleContextBtnResults = document.getElementById('toggleContextBtnResults');
      if (toggleContextBtnResults) {
        toggleContextBtnResults.textContent = '✓';
      }
    }
  }
  
  // Add to research session if tracker is available
  if (researchTracker && currentPageData) {
    researchTracker.addPageToSession(currentPageData, report);
    updateResearchBadge();
  }
  
  // Save to storage
  chrome.storage.local.set({ lastReport: report });
}

// Display chart
function displayChart(chartData) {
  const chartSection = document.getElementById('chartSection');
  const canvas = document.getElementById('dataChart');
  const description = document.getElementById('chartDescription');
  
  if (!chartData || !chartData.labels || chartData.labels.length === 0) {
    chartSection.classList.add('hidden');
    return;
  }
  
  // Destroy previous chart if exists
  if (chartInstance) {
    chartInstance.destroy();
  }
  
  // Set canvas dimensions for better control
  canvas.style.width = '100%';
  canvas.style.height = '250px';
  canvas.height = 250;
  
  // Create new chart
  const ctx = canvas.getContext('2d');
  chartInstance = new Chart(ctx, {
    type: chartData.type || 'bar',
    data: {
      labels: chartData.labels,
      datasets: [{
        label: chartData.datasetLabel || 'Data',
        data: chartData.values,
        backgroundColor: 'rgba(102, 126, 234, 0.6)',
        borderColor: 'rgba(102, 126, 234, 1)',
        borderWidth: 1.5,
        barThickness: 'flex',
        maxBarThickness: 40
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2,
      plugins: {
        legend: {
          display: false
        },
        title: {
          display: true,
          text: chartData.chartTitle || 'Data from Article',
          font: {
            size: 14,
            weight: 'bold'
          },
          color: '#667eea'
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: chartData.xAxisLabel || 'Categories',
            font: {
              size: 11,
              weight: 'bold'
            },
            color: '#666'
          },
          ticks: {
            font: {
              size: 9
            },
            maxRotation: 45,
            minRotation: 0
          }
        },
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: chartData.yAxisLabel || 'Values',
            font: {
              size: 11,
              weight: 'bold'
            },
            color: '#666'
          },
          ticks: {
            font: {
              size: 9
            }
          }
        }
      },
      layout: {
        padding: {
          top: 10,
          bottom: 10,
          left: 5,
          right: 5
        }
      }
    }
  });
  
  description.textContent = chartData.description || 'Data extracted from the article';
  chartSection.classList.remove('hidden');
}

// ============================================
// CHAT WITH SPIDEY - AI RESEARCH ASSISTANT
// ============================================

let chatHistory = [];
let useArticleContext = true;
let currentChatImage = null;
let currentChatImageData = null;

// Chat functionality - only for results section now
function toggleChatWindow(location = 'results') {
  const containerId = 'chatContainerResults';
  const toggleId = 'toggleChatResults';
  
  const container = document.getElementById(containerId);
  const toggle = document.getElementById(toggleId);
  
  if (!container || !toggle) return;
  
  const isHidden = container.classList.contains('hidden');
  if (isHidden) {
    container.classList.remove('hidden');
    toggle.textContent = 'Hide';
    
    // Initialize chat event listeners when first shown
    if (!window.chatInitialized) {
      console.log('🕷️ Initializing chat for the first time...');
      setupChatEventListeners();
      window.chatInitialized = true;
    }
  } else {
    container.classList.add('hidden');
    toggle.textContent = 'Show';
  }
}

// Setup all chat event listeners - only for results section now
function setupChatEventListeners() {
  console.log('🕷️ Setting up chat event listeners...');
  
  const suffix = 'Results';
  const sendChatBtn = document.getElementById(`sendChatBtn${suffix}`);
  const chatInput = document.getElementById(`chatInput${suffix}`);
  const charCounter = document.getElementById(`charCounter${suffix}`);
  const clearChatBtn = document.getElementById(`clearChatBtn${suffix}`);
  const toggleContextBtn = document.getElementById(`toggleContextBtn${suffix}`);
  const attachImageBtn = document.getElementById(`attachImageBtn${suffix}`);
  const imageInput = document.getElementById(`imageInput${suffix}`);
  const removeImageBtn = document.getElementById(`removeImageBtn${suffix}`);
  const chatSection = document.getElementById('chatSectionResults');
  
  // Send button
  if (sendChatBtn) {
    sendChatBtn.addEventListener('click', () => sendMessage(suffix));
  }
  
  // Enter key to send and character counter
  if (chatInput) {
    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(suffix);
      }
    });
    
    chatInput.addEventListener('input', () => {
      if (charCounter) {
        const length = chatInput.value.length;
        charCounter.textContent = `${length} / 4000`;
        charCounter.style.color = length > 3800 ? '#ef4444' : '#9ca3af';
      }
    });
  }
  
  // Clear chat
  clearChatBtn?.addEventListener('click', () => clearChat(suffix));
  
  // Toggle context
  toggleContextBtn?.addEventListener('click', toggleContext);
  
  // Attach image
  if (attachImageBtn && imageInput) {
    attachImageBtn.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', handleImageSelect);
  }
  
  // Remove image
  removeImageBtn?.addEventListener('click', clearChatImage);
  
  // Drag and drop
  if (chatSection) {
    chatSection.addEventListener('dragover', handleDragOver);
    chatSection.addEventListener('dragleave', handleDragLeave);
    chatSection.addEventListener('drop', handleDrop);
  }
  
  // Suggested questions
  const container = document.getElementById(`chatContainer${suffix}`);
  if (container) {
    container.querySelectorAll('.suggested-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (chatInput) {
          chatInput.value = btn.dataset.question;
          sendMessage(suffix);
        }
      });
    });
  }
  
  console.log('✅ Chat event listeners setup complete');
}

// Send message - only for results section now
async function sendMessage(suffix = 'Results') {
  const chatInput = document.getElementById(`chatInput${suffix}`);
  if (!chatInput) return;
  
  const message = chatInput.value.trim();
  
  if (!message && !currentChatImageData) return;
  
  // Add user message
  if (message) {
    addMessage('user', message, currentChatImageData, suffix);
    chatHistory.push({
      role: 'user',
      content: message,
      hasImage: !!currentChatImageData
    });
  }
  
  // Clear input
  chatInput.value = '';
  const charCounter = document.getElementById(`charCounter${suffix}`);
  if (charCounter) charCounter.textContent = '0 / 4000';
  
  // Show typing indicator
  const typingId = showTypingIndicator(suffix);
  
  try {
    // Get research mode
    const researchModeSelect = document.getElementById(`researchMode${suffix}`);
    const mode = researchModeSelect ? researchModeSelect.value : 'general';
    
    // Generate response
    const response = await generateResearchResponse(message, mode);
    
    // Remove typing indicator
    removeTypingIndicator(typingId);
    
    // Add bot response
    addMessage('bot', response, null, suffix);
    chatHistory.push({
      role: 'assistant',
      content: response
    });
    
    // Clear image after sending
    if (currentChatImageData) {
      clearChatImage();
    }
    
  } catch (error) {
    removeTypingIndicator(typingId);
    let errorMessage = '❌ Sorry, I encountered an error. ';
    
    if (!googleAI) {
      errorMessage += 'Please enable Chrome AI APIs in Settings → Chrome Built-in AI Settings. Make sure you are using Chrome Dev/Canary with AI flags enabled.';
    } else if (error.message) {
      errorMessage += `Error: ${error.message}`;
    } else {
      errorMessage += 'Please try again or check your AI configuration in Settings.';
    }
    
    addMessage('bot', errorMessage, null, suffix);
    console.error('Chat error:', error);
  }
}

// Generate research-focused response
async function generateResearchResponse(userMessage, mode) {
  if (!googleAI) {
    console.error('❌ Google AI Service not initialized');
    return '⚠️ Chrome AI APIs are not available. Please:\n\n1. Use Chrome Dev or Canary (version 127+)\n2. Enable AI flags in chrome://flags:\n   • prompt-api-for-gemini-nano\n   • summarization-api-for-gemini-nano\n   • writer-api-for-gemini-nano\n3. Restart Chrome completely\n4. Reload this extension\n\nThen check Settings → Chrome Built-in AI Settings to verify.';
  }
  
  // Build system prompt based on research mode
  let systemPrompt = `You are Spidey, an AI research analyst specializing in academic and professional research. `;
  
  switch (mode) {
    case 'general':
      systemPrompt += `Help with general research questions, methodologies, and academic inquiry. Provide thoughtful, well-reasoned responses.`;
      break;
    case 'article':
      systemPrompt += `Analyze the scanned article in depth, providing academic insights, critical analysis, and research perspectives.`;
      break;
    case 'image':
      systemPrompt += `Analyze images in detail, extracting data, identifying patterns, and providing research insights from visual information.`;
      break;
    case 'comparative':
      systemPrompt += `Compare and contrast concepts, identify similarities and differences, and provide comparative analysis with research rigor.`;
      break;
    case 'summary':
      systemPrompt += `Provide clear, concise summaries with academic rigor, highlighting key points, implications, and research significance.`;
      break;
    case 'citation':
      systemPrompt += `Help with citations, references, and academic writing conventions. Suggest sources, structure, and proper citation formats.`;
      break;
  }
  
  // Build context from article and chat history
  let contextParts = [];
  
  // Add article context if enabled
  if (useArticleContext && currentReport) {
    contextParts.push(`ARTICLE CONTEXT:\nTitle: ${currentPageData?.title || 'Unknown'}\n`);
    contextParts.push(`Summary: ${currentReport.summary?.join(' ') || ''}\n`);
    contextParts.push(`Key Takeaways: ${currentReport.takeaways?.join(' ') || ''}`);
  }
  
  // Add chat history for context
  if (chatHistory.length > 1) {
    const recentHistory = chatHistory.slice(-4); // Last 4 messages
    let historyText = 'Recent conversation:\n';
    recentHistory.forEach(msg => {
      historyText += `${msg.role === 'user' ? 'User' : 'Spidey'}: ${msg.content.substring(0, 200)}\n`;
    });
    contextParts.push(historyText);
  }
  
  const context = contextParts.join('\n\n');
  
  // Handle image if present
  if (currentChatImageData) {
    const articleContextForImage = useArticleContext && currentReport ? 
      `${currentPageData?.title || ''} - ${currentReport.summary?.join(' ').substring(0, 500) || ''}` : '';
    return await googleAI.analyzeImageWithText(userMessage, currentChatImageData, articleContextForImage);
  }
  
  // Use Prompt API for text responses
  // Try to use Chrome built-in API from web page context first (where it's actually available)
  let result;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    console.log('🌐 Current tab:', { url: tab?.url, id: tab?.id });
    
    if (tab && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
      console.log('✅ Valid web page, attempting to use Prompt API from content script...');
      
      // Ensure content script is injected
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
        // Wait a moment for script to initialize
        await new Promise(resolve => setTimeout(resolve, 200));
        console.log('✅ Content script injected');
      } catch (injectionError) {
        // Content script might already be injected, continue
        console.log('⚠️ Content script injection:', injectionError.message);
      }
      
      // Use API from web page context where window.ai is available
      console.log('📤 Sending generatePrompt message to content script...');
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'generatePrompt',
        context: context,
        userQuery: userMessage,
        options: {
          systemPrompt: systemPrompt,
          temperature: 0.7,
          topK: 40
        }
      });
      
      console.log('📥 Received response from content script:', { 
        success: response?.success, 
        hasResult: !!response?.result,
        resultSuccess: response?.result?.success 
      });
      
      if (response && response.success && response.result) {
        result = response.result;
        if (result.success) {
          console.log('✅ Used Chrome built-in Prompt API from web page context');
        } else {
          console.log('⚠️ Prompt API call failed:', result.error || 'Unknown error');
          // result already contains fallback content, use it
        }
      } else {
        // Fallback to extension context (may not work)
        console.log('⚠️ Could not call API from web page context, trying extension context');
        result = await googleAI.generatePrompt(context, userMessage, {
          systemPrompt: systemPrompt,
          temperature: 0.7,
          topK: 40
        });
      }
    } else {
      // Chrome internal page, try extension context
      console.log('⚠️ Chrome internal page, using extension context (may not work)');
      result = await googleAI.generatePrompt(context, userMessage, {
        systemPrompt: systemPrompt,
        temperature: 0.7,
        topK: 40
      });
    }
  } catch (err) {
    // Fallback to extension context
    console.log('⚠️ Could not use web page context for Prompt API, using extension context:', err);
    result = await googleAI.generatePrompt(context, userMessage, {
      systemPrompt: systemPrompt,
      temperature: 0.7,
      topK: 40
    });
  }
  
  if (result.success) {
    return result.content;
  } else {
    // Show the fallback content if available, otherwise show error
    if (result.content) {
      return result.content;
    }
    return result.error || 'Unable to generate response. Please enable Chrome AI APIs in Settings (Chrome Dev/Canary with AI flags enabled) and make sure you are on a web page.';
  }
}

// Format chat content for better readability
function formatChatContent(content) {
  if (!content) return '';
  
  // Escape HTML to prevent XSS
  const escapeHtml = (text) => {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  };
  
  let formatted = escapeHtml(content);
  
  // Replace newlines with <br> tags
  formatted = formatted.replace(/\n/g, '<br>');
  
  // Format bullet points (lines starting with •, -, or *)
  formatted = formatted.replace(/^[\s]*[•\-\*]\s+(.+)$/gm, '<span style="display: block; margin-left: 16px; margin-top: 4px;">• $1</span>');
  
  // Format numbered lists
  formatted = formatted.replace(/^[\s]*(\d+)[\.\)]\s+(.+)$/gm, '<span style="display: block; margin-left: 16px; margin-top: 4px;">$1. $2</span>');
  
  // Format section headers (lines in ALL CAPS or with colons)
  formatted = formatted.replace(/^([A-Z][A-Z\s]+):/gm, '<strong style="display: block; margin-top: 12px; margin-bottom: 4px; color: inherit;">$1:</strong>');
  
  // Wrap in paragraph
  return `<p style="margin: 0; padding: 0;">${formatted}</p>`;
}

// Add message to chat
function addMessage(role, content, imageData = null, suffix = '') {
  const chatMessages = document.getElementById(`chatMessages${suffix}`);
  if (!chatMessages) return;
  
  const messageDiv = document.createElement('div');
  messageDiv.className = `chat-message ${role}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? '👤' : '🕷️';
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  
  if (imageData && role === 'user') {
    const img = document.createElement('img');
    img.src = imageData;
    img.alt = 'Uploaded image';
    contentDiv.appendChild(img);
  }
  
  // Format content with better line breaks and structure
  const formattedContent = formatChatContent(content);
  contentDiv.innerHTML = formattedContent;
  
  messageDiv.appendChild(avatar);
  messageDiv.appendChild(contentDiv);
  
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Show typing indicator
function showTypingIndicator(suffix = '') {
  const chatMessages = document.getElementById(`chatMessages${suffix}`);
  if (!chatMessages) return null;
  
  const id = `typing-${Date.now()}-${suffix}`;
  const messageDiv = document.createElement('div');
  messageDiv.id = id;
  messageDiv.className = 'chat-message bot';
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = '🕷️';
  
  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';
  
  const typingDiv = document.createElement('div');
  typingDiv.className = 'typing-indicator';
  typingDiv.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
  
  contentDiv.appendChild(typingDiv);
  messageDiv.appendChild(avatar);
  messageDiv.appendChild(contentDiv);
  
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  
  return id;
}

function removeTypingIndicator(id) {
  if (!id) return;
  const element = document.getElementById(id);
  if (element) element.remove();
}

// Clear chat - only for results section now
function clearChat(suffix = 'Results') {
  const chatMessages = document.getElementById(`chatMessages${suffix}`);
  
  if (confirm('Clear chat history?')) {
    chatHistory = [];
    
    // Clear chat section
    if (chatMessages) {
      chatMessages.innerHTML = '';
      const welcomeMsg = chatMessages.querySelector('.welcome-message');
      if (welcomeMsg) {
        chatMessages.innerHTML = welcomeMsg.outerHTML;
      } else {
        // Recreate welcome message if not found
        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'chat-message bot welcome-message';
        welcomeDiv.innerHTML = `
          <div class="message-avatar">🕷️</div>
          <div class="message-content">
            <h3>Welcome! I'm Spidey, your AI Research Analyst</h3>
            <p>I can help you with research questions, data analysis, and more!</p>
          </div>
        `;
        chatMessages.appendChild(welcomeDiv);
      }
    }
  }
}

// Toggle context
function toggleContext() {
  const contextIndicator = document.getElementById('contextIndicator');
  const contextIndicatorResults = document.getElementById('contextIndicatorResults');
  const toggleContextBtn = document.getElementById('toggleContextBtn');
  const toggleContextBtnResults = document.getElementById('toggleContextBtnResults');
  
  useArticleContext = !useArticleContext;
  
  // Update both context indicators
  [contextIndicator, contextIndicatorResults].forEach(indicator => {
    if (indicator) {
      if (useArticleContext) {
        indicator.classList.remove('disabled');
        indicator.querySelector('.context-text').textContent = 'Using article context';
      } else {
        indicator.classList.add('disabled');
        indicator.querySelector('.context-text').textContent = 'Context disabled';
      }
    }
  });
  
  if (toggleContextBtn) {
    toggleContextBtn.textContent = useArticleContext ? '✓' : '✕';
  }
  if (toggleContextBtnResults) {
    toggleContextBtnResults.textContent = useArticleContext ? '✓' : '✕';
  }
}

// Image handling
function handleImageSelect(e) {
  const file = e.target.files[0];
  if (file && file.type.startsWith('image/')) {
    loadChatImage(file);
  }
}

function loadChatImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    currentChatImageData = e.target.result;
    currentChatImage = file;
    const imagePreview = document.getElementById('imagePreviewResults');
    const imageFileName = document.getElementById('imageFileNameResults');
    const imageUploadArea = document.getElementById('imageUploadAreaResults');
    
    if (imagePreview) imagePreview.src = currentChatImageData;
    if (imageFileName) imageFileName.textContent = file.name;
    if (imageUploadArea) imageUploadArea.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function clearChatImage() {
  currentChatImage = null;
  currentChatImageData = null;
  const imageUploadArea = document.getElementById('imageUploadAreaResults');
  const imageInput = document.getElementById('imageInputResults');
  if (imageUploadArea) imageUploadArea.classList.add('hidden');
  if (imageInput) imageInput.value = '';
}

// Drag and drop
function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  const dropZone = document.getElementById('dropZoneResults');
  if (dropZone) dropZone.classList.add('active');
}

function handleDragLeave(e) {
  e.preventDefault();
  e.stopPropagation();
  const dropZone = document.getElementById('dropZoneResults');
  const chatSection = document.getElementById('chatSectionResults');
  if (e.target === chatSection && dropZone) {
    dropZone.classList.remove('active');
  }
}

function handleDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  const dropZone = document.getElementById('dropZoneResults');
  if (dropZone) dropZone.classList.remove('active');
  
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    loadChatImage(file);
  }
}

// Backward compatibility - keep old function names
function sendChatMessage() {
  sendMessage();
}

function addChatMessage(type, text) {
  addMessage(type === 'assistant' ? 'bot' : 'user', text);
}

function generateChatResponse(question) {
  // Legacy function - now handled by generateResearchResponse
  return "I'm Spidey, your AI research analyst. Ask me anything about the article or upload an image for analysis!";
}

// Export as TXT
function exportAsTxt() {
  if (!currentReport) return;
  
  const { pageInfo, summary, takeaways, metrics, chartData } = currentReport;
  
  let txtContent = '';
  txtContent += '='.repeat(60) + '\n';
  txtContent += 'WEB PAGE SUMMARY REPORT\n';
  txtContent += '='.repeat(60) + '\n\n';
  txtContent += `Title: ${pageInfo.title}\n`;
  txtContent += `URL: ${pageInfo.url}\n`;
  txtContent += `Word Count: ${pageInfo.wordCount}\n`;
  
  if (metrics) {
    txtContent += `Read Time: ${metrics.readTime}\n`;
    txtContent += `Time Saved: ${metrics.timeSaved}\n`;
    txtContent += `Complexity: ${metrics.complexity}\n`;
  }
  
  txtContent += `Generated: ${new Date().toLocaleString()}\n\n`;
  txtContent += '='.repeat(60) + '\n';
  txtContent += 'SUMMARY\n';
  txtContent += '='.repeat(60) + '\n\n';
  
  summary.forEach((point, index) => {
    txtContent += `${index + 1}. ${point}\n\n`;
  });
  
  txtContent += '\n' + '='.repeat(60) + '\n';
  txtContent += 'KEY TAKEAWAYS\n';
  txtContent += '='.repeat(60) + '\n\n';
  
  takeaways.forEach((takeaway, index) => {
    txtContent += `${index + 1}. ${takeaway}\n\n`;
  });
  
  // Add chart data if available
  if (chartData && chartData.labels && chartData.labels.length > 0) {
    txtContent += '\n' + '='.repeat(60) + '\n';
    txtContent += 'DATA VISUALIZATION\n';
    txtContent += '='.repeat(60) + '\n\n';
    txtContent += `${chartData.chartTitle || 'Article Statistics'}\n`;
    txtContent += `X-Axis: ${chartData.xAxisLabel || 'Categories'}\n`;
    txtContent += `Y-Axis: ${chartData.yAxisLabel || 'Values'}\n\n`;
    
    chartData.labels.forEach((label, index) => {
      const value = chartData.values[index];
      const bar = '█'.repeat(Math.min(Math.round(value / 5), 30)); // Visual bar
      txtContent += `${label}: ${value} ${bar}\n`;
    });
    
    txtContent += `\n${chartData.description || 'Data extracted from article'}\n`;
  }
  
  downloadFile(txtContent, `web-summary-${Date.now()}.txt`, 'text/plain');
}

// Export as PDF
function exportAsPdf() {
  if (!currentReport) return;
  
  const { pageInfo, summary, takeaways, metrics, chartData } = currentReport;
  
  // Get jsPDF from global scope
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  let yPos = 20;
  const lineHeight = 7;
  const pageWidth = 180;
  
  // Title
  doc.setFontSize(18);
  doc.setTextColor(102, 126, 234);
  doc.text('Web Page Summary Report', 20, yPos);
  yPos += 15;
  
  // Page info
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`Title: ${pageInfo.title}`, 20, yPos);
  yPos += lineHeight;
  doc.text(`URL: ${pageInfo.url}`, 20, yPos);
  yPos += lineHeight;
  doc.text(`Word Count: ${pageInfo.wordCount}`, 20, yPos);
  yPos += lineHeight;
  
  if (metrics) {
    doc.text(`Read Time: ${metrics.readTime} | Time Saved: ${metrics.timeSaved} | Complexity: ${metrics.complexity}`, 20, yPos);
    yPos += lineHeight;
  }
  
  doc.text(`Generated: ${new Date().toLocaleString()}`, 20, yPos);
  yPos += 12;
  
  // Summary section
  doc.setFontSize(14);
  doc.setTextColor(102, 126, 234);
  doc.text('Summary', 20, yPos);
  yPos += 10;
  
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  
  summary.forEach((point, index) => {
    const lines = doc.splitTextToSize(`${index + 1}. ${point}`, pageWidth);
    lines.forEach(line => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(line, 20, yPos);
      yPos += lineHeight;
    });
    yPos += 3;
  });
  
  yPos += 5;
  
  // Takeaways section
  doc.setFontSize(14);
  doc.setTextColor(102, 126, 234);
  doc.text('Key Takeaways', 20, yPos);
  yPos += 10;
  
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  
  takeaways.forEach((takeaway, index) => {
    const lines = doc.splitTextToSize(`${index + 1}. ${takeaway}`, pageWidth);
    lines.forEach(line => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(line, 20, yPos);
      yPos += lineHeight;
    });
    yPos += 3;
  });
  
  // Add chart data if available
  if (chartData && chartData.labels && chartData.labels.length > 0) {
    yPos += 10;
    
    // Check if we need a new page
    if (yPos > 220) {
      doc.addPage();
      yPos = 20;
    }
    
    // Chart section header
    doc.setFontSize(14);
    doc.setTextColor(102, 126, 234);
    doc.text('Data Visualization', 20, yPos);
    yPos += 10;
    
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    
    // Chart info
    doc.setFont(undefined, 'bold');
    doc.text(`${chartData.chartTitle || 'Article Statistics'}`, 20, yPos);
    yPos += lineHeight;
    
    doc.setFont(undefined, 'normal');
    doc.text(`X-Axis: ${chartData.xAxisLabel || 'Categories'} | Y-Axis: ${chartData.yAxisLabel || 'Values'}`, 20, yPos);
    yPos += lineHeight + 3;
    
    // Chart data points
    chartData.labels.forEach((label, index) => {
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }
      
      const value = chartData.values[index];
      // Create visual bar with rectangles
      const barWidth = Math.min((value / Math.max(...chartData.values)) * 80, 80);
      
      doc.text(`${label}:`, 20, yPos);
      doc.text(`${value}`, 120, yPos);
      
      // Draw colored bar
      doc.setFillColor(102, 126, 234);
      doc.rect(130, yPos - 3, barWidth, 4, 'F');
      
      yPos += lineHeight;
    });
    
    yPos += 5;
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text(chartData.description || 'Data extracted from article', 20, yPos);
  }
  
  // Save PDF
  doc.save(`web-summary-${Date.now()}.pdf`);
}

// Copy to clipboard
async function copyToClipboard() {
  if (!currentReport) return;
  
  const { pageInfo, summary, takeaways, metrics, chartData } = currentReport;
  
  let text = `📄 ${pageInfo.title}\n`;
  text += `🔗 ${pageInfo.url}\n\n`;
  
  if (metrics) {
    text += `⏱️ ${metrics.timeSaved} saved | 📖 ${metrics.readTime} read time | 📊 ${metrics.complexity} complexity\n\n`;
  }
  
  text += `📝 SUMMARY:\n`;
  summary.forEach((point, index) => {
    text += `${index + 1}. ${point}\n`;
  });
  text += `\n💡 KEY TAKEAWAYS:\n`;
  takeaways.forEach((takeaway, index) => {
    text += `${index + 1}. ${takeaway}\n`;
  });
  
  // Add chart data if available
  if (chartData && chartData.labels && chartData.labels.length > 0) {
    text += `\n📊 DATA VISUALIZATION:\n`;
    text += `${chartData.chartTitle || 'Article Statistics'}\n`;
    text += `${chartData.xAxisLabel || 'Categories'} vs ${chartData.yAxisLabel || 'Values'}\n\n`;
    
    chartData.labels.forEach((label, index) => {
      const value = chartData.values[index];
      const bar = '▓'.repeat(Math.min(Math.round(value / 5), 20));
      text += `${label}: ${value} ${bar}\n`;
    });
    
    text += `\n${chartData.description || 'Data extracted from article'}\n`;
  }
  
  try {
    await navigator.clipboard.writeText(text);
    
    // Show feedback
    const originalText = copyBtn.innerHTML;
    copyBtn.innerHTML = '<span class="btn-icon">✅</span> Copied!';
    copyBtn.style.background = '#10b981';
    copyBtn.style.color = 'white';
    copyBtn.style.borderColor = '#10b981';
    
    setTimeout(() => {
      copyBtn.innerHTML = originalText;
      copyBtn.style.background = '';
      copyBtn.style.color = '';
      copyBtn.style.borderColor = '';
    }, 2000);
  } catch (err) {
    showError('Failed to copy to clipboard');
  }
}

// Helper function to download files
function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// UI helper functions
function showLoader() {
  loader.classList.remove('hidden');
}

function hideLoader() {
  loader.classList.add('hidden');
}

function showError(message) {
  error.textContent = '⚠️ ' + message;
  error.classList.remove('hidden');
}

function hideError() {
  error.classList.add('hidden');
}

function hideResults() {
  results.classList.add('hidden');
}

// Research Functions
function openResearchPanel() {
  // Hide results section when opening research panel
  results.classList.add('hidden');
  researchPanel.classList.remove('hidden');
  updateResearchStats();
  renderCurrentSession();
  renderSessionsHistory();
}

function switchResearchTab(tabName) {
  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  
  // Update tab content
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  document.getElementById(`${tabName}${tabName === 'current' ? 'SessionTab' : tabName === 'history' ? 'Tab' : 'Tab'}`).classList.add('active');
  
  // Load content based on tab
  if (tabName === 'map') {
    renderKnowledgeMap();
  } else if (tabName === 'history') {
    renderSessionsHistory();
  }
}

function updateResearchStats() {
  if (!researchTracker) return;
  
  const session = researchTracker.getCurrentSession();
  const allSessions = researchTracker.getAllSessions();
  
  document.getElementById('currentSessionPages').textContent = session ? session.pages.length : 0;
  document.getElementById('currentSessionTime').textContent = session ? researchTracker.getSessionDuration() + 'm' : '0m';
  document.getElementById('totalSessions').textContent = allSessions.length;
}

function updateResearchBadge() {
  if (!researchTracker) return;
  const session = researchTracker.getCurrentSession();
  if (session && session.pages.length > 0) {
    researchBtn.style.position = 'relative';
    if (!researchBtn.querySelector('.badge')) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.style.cssText = 'position:absolute;top:-4px;right:-4px;background:#ef4444;color:white;border-radius:50%;width:18px;height:18px;font-size:10px;display:flex;align-items:center;justify-content:center;font-weight:700;';
      badge.textContent = session.pages.length;
      researchBtn.appendChild(badge);
    } else {
      researchBtn.querySelector('.badge').textContent = session.pages.length;
    }
  }
}

function renderCurrentSession() {
  if (!researchTracker) return;
  
  const session = researchTracker.getCurrentSession();
  const timeline = document.getElementById('sessionTimeline');
  const topicSpan = document.getElementById('sessionTopic').querySelector('span');
  
  if (!session || session.pages.length === 0) {
    timeline.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-text">Start scanning pages to begin a research session</div></div>';
    topicSpan.textContent = 'Not detected yet';
    return;
  }
  
  topicSpan.textContent = session.topic;
  timeline.innerHTML = '';
  
  session.pages.forEach((page, index) => {
    const item = document.createElement('div');
    item.className = 'timeline-item';
    
    const time = document.createElement('div');
    time.className = 'timeline-time';
    time.textContent = new Date(page.timestamp).toLocaleTimeString();
    
    const title = document.createElement('div');
    title.className = 'timeline-title';
    title.textContent = `${index + 1}. ${page.title}`;
    
    const summary = document.createElement('div');
    summary.className = 'timeline-summary';
    summary.textContent = page.summary[0] || page.takeaways[0];
    
    // Removed keywords/tags display - no longer showing scan output in research session
    
    item.appendChild(time);
    item.appendChild(title);
    item.appendChild(summary);
    timeline.appendChild(item);
  });
}

function renderSessionsHistory() {
  if (!researchTracker) return;
  
  const sessions = researchTracker.getAllSessions();
  const listContainer = document.getElementById('sessionsList');
  
  if (sessions.length === 0) {
    listContainer.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🗂️</div><div class="empty-state-text">No completed research sessions yet</div></div>';
    return;
  }
  
  listContainer.innerHTML = '';
  
  sessions.forEach(session => {
    const card = document.createElement('div');
    card.className = 'session-card';
    
    const duration = Math.round(session.duration / (1000 * 60));
    const date = new Date(session.startTime).toLocaleDateString();
    
    card.innerHTML = `
      <div class="session-card-header">
        <div class="session-card-title">${session.topic}</div>
        <div class="session-card-date">${date}</div>
      </div>
      <div class="session-card-stats">
        <span>📄 ${session.pages.length} pages</span>
        <span>⏱️ ${duration}m</span>
      </div>
      <div class="session-card-topic">${session.summary?.text || 'Research session completed'}</div>
    `;
    
    card.addEventListener('click', () => viewSession(session));
    listContainer.appendChild(card);
  });
}

function renderKnowledgeMap() {
  if (!researchTracker) return;
  
  const mapData = researchTracker.generateKnowledgeMap();
  const canvas = document.getElementById('knowledgeMap');
  
  if (!mapData || mapData.nodes.length === 0) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '14px Arial';
    ctx.fillStyle = '#999';
    ctx.textAlign = 'center';
    ctx.fillText('No knowledge map available yet', canvas.width / 2, canvas.height / 2);
    return;
  }
  
  // Destroy previous chart
  if (knowledgeMapChart) {
    knowledgeMapChart.destroy();
  }
  
  // Create network visualization using Chart.js (simplified)
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw simple node graph
  const width = canvas.width;
  const height = canvas.height;
  const nodes = mapData.nodes;
  
  // Position nodes in a flow
  nodes.forEach((node, i) => {
    const x = 50 + (width - 100) * (i / (nodes.length - 1 || 1));
    const y = height / 2 + (Math.sin(i) * 50);
    node.x = x;
    node.y = y;
  });
  
  // Draw links
  ctx.strokeStyle = '#667eea';
  ctx.lineWidth = 2;
  mapData.links.forEach(link => {
    const source = nodes[link.source];
    const target = nodes[link.target];
    ctx.beginPath();
    ctx.moveTo(source.x, source.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
  });
  
  // Draw nodes
  nodes.forEach((node, i) => {
    ctx.fillStyle = '#667eea';
    ctx.beginPath();
    ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(i + 1, node.x, node.y);
    
    // Draw title
    ctx.fillStyle = '#333';
    ctx.font = '11px Arial';
    ctx.fillText(node.title, node.x, node.y + 35, 100);
  });
  
  // Update legend
  const legend = document.getElementById('mapLegend');
  legend.innerHTML = '<h4 style="margin:0 0 8px 0;">Learning Path:</h4>';
  nodes.forEach((node, i) => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `
      <div class="legend-color" style="background:#667eea">${i + 1}</div>
      <span>${node.title}</span>
    `;
    legend.appendChild(item);
  });
}

async function endCurrentSession() {
  if (!researchTracker) return;
  
  await researchTracker.endSession();
  updateResearchStats();
  renderCurrentSession();
  renderSessionsHistory();
  
  // Remove badge
  const badge = researchBtn.querySelector('.badge');
  if (badge) badge.remove();
  
  alert('Research session ended and saved to history!');
}

function exportCurrentSession() {
  if (!researchTracker) return;
  
  const session = researchTracker.getCurrentSession();
  if (!session) {
    alert('No active session to export');
    return;
  }
  
  const text = researchTracker.exportSessionAsText(session);
  downloadFile(text, `research-session-${Date.now()}.txt`, 'text/plain');
}

function exportKnowledgeMap() {
  if (!researchTracker) return;
  
  const session = researchTracker.getCurrentSession();
  if (!session) {
    alert('No active session to export');
    return;
  }
  
  const mindMap = researchTracker.exportMindMap(session);
  downloadFile(mindMap, `knowledge-map-${Date.now()}.md`, 'text/markdown');
}

function exportResearchReport() {
  if (!researchTracker) return;
  
  const session = researchTracker.getCurrentSession();
  if (!session) {
    alert('No active session to export');
    return;
  }
  
  // Generate comprehensive report
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  
  let yPos = 20;
  const lineHeight = 7;
  
  // Title
  doc.setFontSize(18);
  doc.setTextColor(102, 126, 234);
  doc.text('Research Session Report', 20, yPos);
  yPos += 15;
  
  // Session info
  doc.setFontSize(12);
  doc.setTextColor(0, 0, 0);
  doc.text(`Topic: ${session.topic}`, 20, yPos);
  yPos += lineHeight;
  doc.text(`Duration: ${researchTracker.getSessionDuration()} minutes`, 20, yPos);
  yPos += lineHeight;
  doc.text(`Pages Explored: ${session.pages.length}`, 20, yPos);
  yPos += 12;
  
  // Learning path
  doc.setFontSize(14);
  doc.setTextColor(102, 126, 234);
  doc.text('Learning Path', 20, yPos);
  yPos += 10;
  
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  
  session.pages.forEach((page, index) => {
    if (yPos > 260) {
      doc.addPage();
      yPos = 20;
    }
    
    doc.setFont(undefined, 'bold');
    doc.text(`${index + 1}. ${page.title.substring(0, 60)}`, 20, yPos);
    yPos += lineHeight;
    
    doc.setFont(undefined, 'normal');
    doc.text(`   Keywords: ${page.keywords.join(', ')}`, 20, yPos);
    yPos += lineHeight;
    doc.text(`   ${page.takeaways[0]?.substring(0, 80) || 'N/A'}`, 20, yPos);
    yPos += lineHeight + 3;
  });
  
  doc.save(`research-report-${Date.now()}.pdf`);
}

function viewSession(session) {
  // Switch to current tab and show this session
  alert(`Viewing session: ${session.topic}\nPages: ${session.pages.length}\nDuration: ${Math.round(session.duration / (1000 * 60))}m`);
}

// Translation Functions
async function translateCurrentPage() {
  if (!translationService || !currentReport || !currentPageData) {
    showError('No content to translate');
    return;
  }

  const targetLang = document.getElementById('targetLanguageSelect').value;
  if (!targetLang) {
    showError('Please select a target language');
    return;
  }

  const translationSection = document.getElementById('translationSection');
  translationSection.classList.add('translating');
  
  try {
    const result = await translationService.translatePage(currentPageData, currentReport, targetLang);
    
    if (!result.success) {
      showError(result.error || 'Translation failed');
      return;
    }
    
    currentTranslation = result;
    displayTranslation(result);
    
  } catch (error) {
    showError('Translation failed: ' + error.message);
  } finally {
    translationSection.classList.remove('translating');
  }
}

function displayTranslation(translation) {
  const translatedContent = document.getElementById('translatedContent');
  const translatedSummaryList = document.getElementById('translatedSummaryList');
  const translatedTakeawaysList = document.getElementById('translatedTakeawaysList');
  const translationInfo = document.getElementById('translationInfo');
  
  // Clear previous content
  translatedSummaryList.innerHTML = '';
  translatedTakeawaysList.innerHTML = '';
  
  // Show translation info
  const sourceLangName = translationService.getLanguageName(translation.sourceLang);
  const targetLangName = translationService.getLanguageName(translation.targetLang);
  translationInfo.textContent = `${sourceLangName} → ${targetLangName}`;
  
  // Display translated summary
  translation.translated.summary.forEach(point => {
    const li = document.createElement('li');
    li.textContent = point;
    translatedSummaryList.appendChild(li);
  });
  
  // Display translated takeaways
  translation.translated.takeaways.forEach(takeaway => {
    const li = document.createElement('li');
    li.textContent = takeaway;
    translatedTakeawaysList.appendChild(li);
  });
  
  // Show translated content
  translatedContent.classList.remove('hidden');
  
  // Set translation view to active
  showTranslatedContent();
}

function showOriginalContent() {
  if (!currentTranslation) return;
  
  const translatedSummaryList = document.getElementById('translatedSummaryList');
  const translatedTakeawaysList = document.getElementById('translatedTakeawaysList');
  const showOriginalBtn = document.getElementById('showOriginalBtn');
  const showTranslationBtn = document.getElementById('showTranslationBtn');
  
  // Clear and show original
  translatedSummaryList.innerHTML = '';
  translatedTakeawaysList.innerHTML = '';
  
  currentTranslation.original.summary.forEach(point => {
    const li = document.createElement('li');
    li.textContent = point;
    translatedSummaryList.appendChild(li);
  });
  
  currentTranslation.original.takeaways.forEach(takeaway => {
    const li = document.createElement('li');
    li.textContent = takeaway;
    translatedTakeawaysList.appendChild(li);
  });
  
  // Update button states
  showOriginalBtn.classList.add('active');
  showTranslationBtn.classList.remove('active');
}

function showTranslatedContent() {
  if (!currentTranslation) return;
  
  const translatedSummaryList = document.getElementById('translatedSummaryList');
  const translatedTakeawaysList = document.getElementById('translatedTakeawaysList');
  const showOriginalBtn = document.getElementById('showOriginalBtn');
  const showTranslationBtn = document.getElementById('showTranslationBtn');
  
  // Clear and show translation
  translatedSummaryList.innerHTML = '';
  translatedTakeawaysList.innerHTML = '';
  
  currentTranslation.translated.summary.forEach(point => {
    const li = document.createElement('li');
    li.textContent = point;
    translatedSummaryList.appendChild(li);
  });
  
  currentTranslation.translated.takeaways.forEach(takeaway => {
    const li = document.createElement('li');
    li.textContent = takeaway;
    translatedTakeawaysList.appendChild(li);
  });
  
  // Update button states
  showOriginalBtn.classList.remove('active');
  showTranslationBtn.classList.add('active');
}

// Load cached data and settings when popup opens
document.addEventListener('DOMContentLoaded', async () => {
  loadSettings();
  
  // Load UI language first
  if (i18n) {
    await i18n.loadLanguage();
    i18n.updateUI();
    
    // Set UI language dropdown
    const uiLangSelect = document.getElementById('uiLanguage');
    if (uiLangSelect) {
      uiLangSelect.value = i18n.getCurrentLanguage();
    }
  }
  
  // Load last report
  chrome.storage.local.get(['lastReport'], (result) => {
    if (result.lastReport) {
      currentReport = result.lastReport;
      displayResults(currentReport);
    }
  });
  
  // Update research badge if there's an active session
  if (researchTracker) {
    setTimeout(updateResearchBadge, 100);
  }
  
  // Chat event listeners will be initialized when chat is first opened
  console.log('📋 Popup loaded. Chat will initialize when opened.');
});
