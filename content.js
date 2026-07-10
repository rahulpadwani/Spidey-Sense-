// Content script to extract page content

function countWords(text) {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function extractPageContent() {
  // Get page title
  const title = document.title;
  
  // Get page URL
  const url = window.location.href;
  
  // Extract main content from the page
  let content = '';
  
  // Try to find the main article content
  const articleSelectors = [
    'article',
    'main',
    '[role="main"]',
    '.article-content',
    '.post-content',
    '.entry-content',
    '.content',
    '#content'
  ];
  
  let mainContent = null;
  for (const selector of articleSelectors) {
    mainContent = document.querySelector(selector);
    if (mainContent) break;
  }
  
  // If no main content found, use body
  if (!mainContent) {
    mainContent = document.body;
  }
  
  // Clone the element to avoid modifying the actual page
  const clone = mainContent.cloneNode(true);
  
  // Remove unwanted elements
  const unwantedSelectors = [
    'script',
    'style',
    'nav',
    'header',
    'footer',
    'aside',
    '.advertisement',
    '.ads',
    '.social-share',
    '.comments',
    'iframe',
    'noscript'
  ];
  
  unwantedSelectors.forEach(selector => {
    const elements = clone.querySelectorAll(selector);
    elements.forEach(el => el.remove());
  });
  
  // Extract text content
  content = clone.innerText || clone.textContent || '';
  
  // Clean up the content
  content = content
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/\n+/g, '\n') // Replace multiple newlines with single newline
    .trim();
  
  // Filter out common PDF viewer and navigation text patterns
  const unwantedPatterns = [
    /^IEEE\s+Xplore/i,
    /^Full-Text\s+PDF/i,
    /^Download\s+PDF/i,
    /^Print\s+PDF/i,
    /^PDF\s+Download/i,
    /^View\s+PDF/i,
    /^Download\s+Full-Text/i,
    /^Print\s+Article/i,
    /^Cite\s+This/i,
    /^Share\s+This/i,
    /^\s*IEEE\s*$/i,
    /^\s*Xplore\s*$/i,
    /^\s*PDF\s*$/i
  ];
  
  // Clean content by removing unwanted patterns
  content = content.split('\n').filter(line => {
    const trimmed = line.trim();
    if (trimmed.length < 10) return false;
    return !unwantedPatterns.some(pattern => pattern.test(trimmed));
  }).join('\n');
  
  // If content is too short, try alternative extraction methods
  if (content.length < 100) {
    // Try getting text from all visible text nodes
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );
    
    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      const text = node.textContent.trim();
      // More aggressive filtering for navigation/PDF viewer text
      if (text.length > 10 && 
          !text.match(/^(IEEE|Xplore|Full-Text|PDF|Download|Print|View|Cite|Share)/i) &&
          !unwantedPatterns.some(pattern => pattern.test(text))) {
        textNodes.push(text);
      }
    }
    
    if (textNodes.length > 0) {
      content = textNodes.join(' ').substring(0, 10000); // Limit to 10k chars
    }
  }
  
  // Get meta description if available
  const metaDescription = document.querySelector('meta[name="description"]')?.content || '';
  
  // Log extraction results for debugging
  console.log('📄 Content extraction:', {
    title,
    url,
    contentLength: content.length,
    wordCount: countWords(content),
    firstChars: content.substring(0, 200)
  });
  
  return {
    title,
    url,
    content,
    metaDescription,
    wordCount: countWords(content)
  };
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractContent') {
    try {
      const pageData = extractPageContent();
      sendResponse({ success: true, data: pageData });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  } else if (request.action === 'checkAICapabilities') {
    // Check Chrome AI APIs from web page context (where they're available)
    checkAICapabilities().then(capabilities => {
      sendResponse({ success: true, capabilities });
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async
  } else if (request.action === 'generatePrompt') {
    // Generate prompt using Chrome built-in Prompt API from web page context
    console.log('📨 Content script received generatePrompt request:', {
      url: window.location.href,
      hasWindow: typeof window !== 'undefined',
      hasAI: typeof window !== 'undefined' && typeof window.ai !== 'undefined'
    });
    
    generatePromptAPI(request.context, request.userQuery, request.options).then(result => {
      console.log('📤 Content script sending result:', { success: result.success, hasContent: !!result.content });
      sendResponse({ success: true, result });
    }).catch(error => {
      console.error('❌ Content script error:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async
  } else if (request.action === 'enhancedSummarize') {
    // Generate summary using Chrome built-in Summarizer API from web page context
    console.log('📨 Content script received enhancedSummarize request');
    
    enhancedSummarizeAPI(request.pageData, request.settings).then(result => {
      console.log('📤 Content script sending summary result:', { success: result !== null, hasSummary: result?.summary?.length > 0 });
      sendResponse({ success: true, result });
    }).catch(error => {
      console.error('❌ Content script summarize error:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async
  }
  return true; // Keep the message channel open for async response
});

// Check Chrome AI API capabilities from web page context
async function checkAICapabilities() {
  const capabilities = {
    prompt: false,
    summarizer: false,
    writer: false,
    rewriter: false,
    proofreader: false,
    details: {},
    debug: {}
  };

  // Check if window.ai is available in this context
  const aiAvailable = typeof window !== 'undefined' && 
                     typeof window.ai !== 'undefined' && 
                     window.ai !== null;
  
  capabilities.debug.windowExists = typeof window !== 'undefined';
  capabilities.debug.aiExists = typeof window.ai !== 'undefined';
  capabilities.debug.aiAvailable = aiAvailable;

  if (aiAvailable) {
    try {
      // Check Language Model (Prompt API)
      if (typeof window.ai.languageModel !== 'undefined') {
        try {
          const caps = await window.ai.languageModel.capabilities();
          capabilities.prompt = caps.available === 'readily' || caps.available === 'after-download';
          capabilities.details.prompt = caps.available;
        } catch (err) {
          capabilities.details.prompt = `Error: ${err.message}`;
          capabilities.debug.promptError = err.message;
        }
      }
      
      // Check Summarizer
      if (typeof window.ai.summarizer !== 'undefined') {
        try {
          const caps = await window.ai.summarizer.capabilities();
          capabilities.summarizer = caps.available === 'readily' || caps.available === 'after-download';
          capabilities.details.summarizer = caps.available;
        } catch (err) {
          capabilities.details.summarizer = `Error: ${err.message}`;
        }
      }
      
      // Check Writer
      if (typeof window.ai.writer !== 'undefined') {
        try {
          const caps = await window.ai.writer.capabilities();
          capabilities.writer = caps.available === 'readily' || caps.available === 'after-download';
          capabilities.details.writer = caps.available;
        } catch (err) {
          capabilities.details.writer = `Error: ${err.message}`;
        }
      }
      
      // Check Rewriter
      if (typeof window.ai.rewriter !== 'undefined') {
        try {
          const caps = await window.ai.rewriter.capabilities();
          capabilities.rewriter = caps.available === 'readily' || caps.available === 'after-download';
          capabilities.details.rewriter = caps.available;
        } catch (err) {
          capabilities.details.rewriter = `Error: ${err.message}`;
        }
      }
      
      // Check Proofreader
      if (typeof window.ai.proofreader !== 'undefined') {
        try {
          const caps = await window.ai.proofreader.capabilities();
          capabilities.proofreader = caps.available === 'readily' || caps.available === 'after-download';
          capabilities.details.proofreader = caps.available;
        } catch (err) {
          capabilities.details.proofreader = `Error: ${err.message}`;
        }
      }
    } catch (error) {
      capabilities.details.error = error.message;
    }
  } else {
    capabilities.details.error = 'window.ai not available in this context';
  }

  return capabilities;
}

// Generate prompt using Chrome built-in Prompt API (available in web page context)
async function generatePromptAPI(context, userQuery, options = {}) {
  const {
    systemPrompt = 'You are Spidey Sense, an AI research analyst helping users understand web content.',
    temperature = 0.7,
    topK = 40
  } = options;

  // Check if window.ai is available in this context
  console.log('🔍 Checking window.ai availability:', {
    windowExists: typeof window !== 'undefined',
    aiExists: typeof window !== 'undefined' && typeof window.ai !== 'undefined',
    languageModelExists: typeof window !== 'undefined' && typeof window.ai !== 'undefined' && typeof window.ai.languageModel !== 'undefined',
    url: window.location?.href
  });

  if (typeof window === 'undefined' || typeof window.ai === 'undefined' || typeof window.ai.languageModel === 'undefined') {
    console.warn('⚠️ window.ai.languageModel not available, using fallback response');
    // Return a helpful fallback response instead of error
    const fallbackResponse = `I understand you're asking: "${userQuery}".\n\n${context ? `Based on the article context provided, here's what I can tell you:\n\n${context.substring(0, 500)}...` : 'To provide better AI-powered responses, please ensure Chrome AI APIs are enabled in Chrome Dev/Canary with the appropriate flags.'}`;
    
    return {
      success: false,
      error: 'Chrome AI APIs not available on this page. Please enable AI flags in Chrome Dev/Canary.',
      content: fallbackResponse
    };
  }

  try {
    console.log('✅ Attempting to create language model session...');
    const session = await window.ai.languageModel.create({
      systemPrompt: systemPrompt,
      temperature: temperature,
      topK: topK
    });
    
    console.log('✅ Session created, generating prompt...');
    const result = await session.prompt(
      `Context: ${context}\n\nUser Query: ${userQuery}\n\nProvide a helpful response.`
    );
    
    console.log('✅ Prompt API success!');
    return {
      success: true,
      content: result,
      method: 'chrome-builtin-prompt'
    };
  } catch (error) {
    console.error('❌ Prompt API error:', error);
    // Return helpful fallback instead of just error
    const fallbackResponse = `I encountered an issue accessing the AI service: ${error.message}.\n\nHowever, based on your question "${userQuery}", ${context ? `here's some relevant information from the article:\n\n${context.substring(0, 500)}...` : 'please try enabling Chrome AI APIs in Chrome Dev/Canary.'}`;
    
    return {
      success: false,
      error: error.message,
      content: fallbackResponse
    };
  }
}

// Enhanced summarize using Chrome built-in Summarizer API (available in web page context)
async function enhancedSummarizeAPI(pageData, settings) {
  const content = pageData.content || '';
  const title = pageData.title || '';
  
  // Prepare context
  const context = `Title: ${title}\n\nContent:\n${content.substring(0, 3000)}`;
  
  // Check if window.ai is available
  if (typeof window === 'undefined' || typeof window.ai === 'undefined' || typeof window.ai.summarizer === 'undefined') {
    console.warn('⚠️ Summarizer API not available in this context');
    return null; // Return null to use fallback algorithm
  }
  
  try {
    console.log('✅ Attempting to use Summarizer API...');
    const capabilities = await window.ai.summarizer.capabilities();
    
    if (capabilities.available === 'readily' || capabilities.available === 'after-download') {
      const summarizer = await window.ai.summarizer.create({
        type: 'key-points',
        format: 'markdown',
        length: settings.summaryLength || 'medium'
      });
      
      const summary = await summarizer.summarize(context);
      console.log('✅ Summarizer API success!');
      
      // Parse summary into bullet points
      const lines = summary.split('\n').filter(line => {
        const trimmed = line.trim();
        return trimmed.length > 0 && !trimmed.startsWith('#');
      });
      
      // Clean up bullet points and truncate long ones
      const bulletPoints = lines.map(line => {
        let point = line.replace(/^[-*•]\s*/, '').trim();
        
        // Truncate very long points to keep summaries concise
        const maxLength = settings.summaryLength === 'short' ? 150 : settings.summaryLength === 'long' ? 300 : 200;
        if (point.length > maxLength) {
          // Try to truncate at sentence boundary
          const truncated = point.substring(0, maxLength);
          const lastPeriod = truncated.lastIndexOf('.');
          const lastSpace = truncated.lastIndexOf(' ');
          
          if (lastPeriod > maxLength * 0.7) {
            point = truncated.substring(0, lastPeriod + 1);
          } else if (lastSpace > maxLength * 0.7) {
            point = truncated.substring(0, lastSpace) + '...';
          } else {
            point = truncated + '...';
          }
        }
        
        return point;
      }).filter(point => point.length > 20); // Filter out too-short points
      
      // Determine count based on settings
      const summaryCount = settings.summaryLength === 'short' ? 3 : settings.summaryLength === 'long' ? 10 : 7;
      
      return {
        summary: bulletPoints.slice(0, summaryCount),
        method: 'chrome-builtin-summarizer'
      };
    } else {
      console.log('⚠️ Summarizer API not readily available:', capabilities.available);
      return null;
    }
  } catch (error) {
    console.error('❌ Summarizer API error:', error);
    return null; // Return null to use fallback algorithm
  }
}

