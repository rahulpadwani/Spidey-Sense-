// Google AI APIs Integration Service for Spidey Sense

class GoogleAIService {
  constructor() {
    // Check for Chrome built-in AI APIs
    // Note: In extension contexts, window.ai should be available when flags are enabled
    this.hasBuiltInAI = typeof window !== 'undefined' && 
                        typeof window.ai !== 'undefined' &&
                        window.ai !== null;
    
    // Log for debugging
    if (typeof window !== 'undefined') {
      console.log('🔍 Chrome AI API Detection:', {
        windowExists: typeof window !== 'undefined',
        aiExists: typeof window.ai !== 'undefined',
        aiValue: typeof window.ai !== 'undefined' ? window.ai : 'undefined',
        location: window.location?.href || 'extension context'
      });
      
      // Try to access window.ai properties for debugging
      if (typeof window.ai !== 'undefined') {
        console.log('🔍 window.ai properties:', Object.keys(window.ai || {}));
      }
    }
  }

  // ============================================
  // PROMPT API - Generate dynamic prompts
  // ============================================
  async generatePrompt(context, userQuery, options = {}) {
    const {
      systemPrompt = 'You are Spidey Sense, an AI research analyst helping users understand web content.',
      temperature = 0.7,
      topK = 40
    } = options;

    if (this.hasBuiltInAI && typeof window.ai.languageModel !== 'undefined') {
      try {
        const session = await window.ai.languageModel.create({
          systemPrompt: systemPrompt,
          temperature: temperature,
          topK: topK
        });
        
        const result = await session.prompt(
          `Context: ${context}\n\nUser Query: ${userQuery}\n\nProvide a helpful response.`
        );
        
        return {
          success: true,
          content: result,
          method: 'chrome-builtin-prompt'
        };
      } catch (error) {
        console.error('Built-in Prompt API failed:', error);
      }
    }
    
    return {
      success: false,
      error: 'Prompt API not available. Use Chrome Dev/Canary with AI flags enabled.',
      content: this.fallbackPrompt(context, userQuery)
    };
  }

  // ============================================
  // SUMMARIZER API - Distill complex information
  // ============================================
  async summarizeContent(text, options = {}) {
    const {
      type = 'key-points', // 'key-points', 'tl;dr', 'headline', 'teaser'
      length = 'medium',   // 'short', 'medium', 'long'
      format = 'markdown'
    } = options;

    // Try Chrome built-in Summarizer API first
    if (this.hasBuiltInAI && typeof window.ai.summarizer !== 'undefined') {
      try {
        const capabilities = await window.ai.summarizer.capabilities();
        
        if (capabilities.available === 'readily') {
          const summarizer = await window.ai.summarizer.create({
            type: type,
            format: format,
            length: length
          });
          
          const summary = await summarizer.summarize(text);
          
          return {
            success: true,
            summary: summary,
            method: 'chrome-builtin-summarizer'
          };
        } else if (capabilities.available === 'after-download') {
          console.log('Summarizer API available after model download');
        }
      } catch (error) {
        console.error('Built-in Summarizer API failed:', error);
      }
    }

    // Final fallback to custom summarization
    return {
      success: true,
      summary: this.fallbackSummarize(text, length),
      method: 'fallback-algorithm'
    };
  }

  // ============================================
  // WRITER API - Create original content
  // ============================================
  async generateContent(prompt, options = {}) {
    const {
      tone = 'neutral',      // 'formal', 'casual', 'neutral'
      length = 'medium',     // 'short', 'medium', 'long'
      format = 'plain-text'  // 'plain-text', 'markdown'
    } = options;

    // Try Chrome built-in Writer API
    if (this.hasBuiltInAI && typeof window.ai.writer !== 'undefined') {
      try {
        const capabilities = await window.ai.writer.capabilities();
        
        if (capabilities.available === 'readily') {
          const writer = await window.ai.writer.create({
            tone: tone,
            length: length,
            format: format
          });
          
          const content = await writer.write(prompt);
          
          return {
            success: true,
            content: content,
            method: 'chrome-builtin-writer'
          };
        }
      } catch (error) {
        console.error('Built-in Writer API failed:', error);
      }
    }

    return {
      success: false,
      error: 'Writer API not available. Use Chrome Dev/Canary with AI flags enabled.'
    };
  }

  // ============================================
  // REWRITER API - Improve content
  // ============================================
  async rewriteContent(text, options = {}) {
    const {
      tone = 'as-is',        // 'more-formal', 'more-casual', 'as-is'
      length = 'as-is',      // 'shorter', 'longer', 'as-is'
      format = 'plain-text'
    } = options;

    // Try Chrome built-in Rewriter API
    if (this.hasBuiltInAI && typeof window.ai.rewriter !== 'undefined') {
      try {
        const capabilities = await window.ai.rewriter.capabilities();
        
        if (capabilities.available === 'readily') {
          const rewriter = await window.ai.rewriter.create({
            tone: tone,
            length: length,
            format: format
          });
          
          const rewritten = await rewriter.rewrite(text);
          
          return {
            success: true,
            content: rewritten,
            original: text,
            method: 'chrome-builtin-rewriter'
          };
        }
      } catch (error) {
        console.error('Built-in Rewriter API failed:', error);
      }
    }

    return {
      success: false,
      error: 'Rewriter API not available. Use Chrome Dev/Canary with AI flags enabled.',
      content: text,
      original: text
    };
  }

  // ============================================
  // PROOFREADER API - Correct grammar
  // ============================================
  async proofreadContent(text) {
    // Try Chrome built-in Proofreader API (currently experimental)
    if (this.hasBuiltInAI && typeof window.ai.proofreader !== 'undefined') {
      try {
        const capabilities = await window.ai.proofreader.capabilities();
        
        if (capabilities.available === 'readily') {
          const proofreader = await window.ai.proofreader.create();
          const corrections = await proofreader.proofread(text);
          
          return {
            success: true,
            original: text,
            corrected: corrections.correctedText || text,
            suggestions: corrections.suggestions || [],
            method: 'chrome-builtin-proofreader'
          };
        }
      } catch (error) {
        console.error('Built-in Proofreader API failed:', error);
      }
    }

    // Basic fallback - return original
    return {
      success: true,
      original: text,
      corrected: text,
      suggestions: [],
      method: 'fallback',
      note: 'Proofreader API not available. Text returned unchanged.'
    };
  }


  // ============================================
  // ENHANCED: Use AI for better summarization
  // ============================================
  async enhancedSummarize(pageData, settings) {
    const content = pageData.content || '';
    const title = pageData.title || '';
    
    // Prepare context
    const context = `Title: ${title}\n\nContent:\n${content.substring(0, 3000)}`;
    
    // Try to use Summarizer API
    const summaryResult = await this.summarizeContent(context, {
      type: 'key-points',
      length: settings.summaryLength || 'medium',
      format: 'markdown'
    });
    
    if (summaryResult.success) {
      // Parse summary into bullet points
      const lines = summaryResult.summary.split('\n').filter(line => {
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
      
      // Determine count based on settings - FIX: short should be 3, not 5
      const summaryCount = settings.summaryLength === 'short' ? 3 : settings.summaryLength === 'long' ? 10 : 7;
      
      return {
        summary: bulletPoints.slice(0, summaryCount),
        method: summaryResult.method
      };
    }
    
    return null;
  }

  // ============================================
  // ENHANCED: AI-powered key takeaways
  // ============================================
  async generateTakeaways(summary, count = 3) {
    const summaryText = Array.isArray(summary) ? summary.join(' ') : summary;
    
    const prompt = `Based on this summary, generate exactly ${count} key takeaways. Each takeaway should be concise and actionable:\n\n${summaryText}\n\nProvide ${count} numbered takeaways:`;
    
    const result = await this.generateContent(prompt, {
      tone: 'neutral',
      length: 'short',
      format: 'plain-text'
    });
    
    if (result.success) {
      // Parse numbered takeaways
      const lines = result.content.split('\n').filter(line => {
        return line.trim().match(/^\d+[.)]/);
      });
      
      const takeaways = lines.map(line => {
        return line.replace(/^\d+[.)]\s*/, '').trim();
      }).filter(t => t.length > 0);
      
      return takeaways.slice(0, count);
    }
    
    return null;
  }

  // ============================================
  // FALLBACK METHODS
  // ============================================
  fallbackPrompt(context, query) {
    return `Based on the context provided, here's my response to "${query}":\n\n${context.substring(0, 300)}...\n\nNote: This is a basic response. For better AI-powered responses, use Chrome Dev/Canary with AI flags enabled.`;
  }

  fallbackSummarize(text, length) {
    // Simple sentence extraction
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    const count = length === 'short' ? 3 : length === 'long' ? 7 : 5;
    
    // Score sentences by position and length
    const scored = sentences.map((sentence, index) => {
      const positionScore = 1 - (index / sentences.length);
      const lengthScore = Math.min(sentence.length / 100, 1);
      return {
        sentence: sentence.trim(),
        score: positionScore * 0.6 + lengthScore * 0.4
      };
    });
    
    // Sort by score and take top sentences
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, count).map(s => s.sentence).join(' ');
  }

  // ============================================
  // API AVAILABILITY CHECK
  // ============================================
  async checkAvailability() {
    const status = {
      prompt: false,
      summarizer: false,
      writer: false,
      rewriter: false,
      proofreader: false,
      details: {},
      debug: {}
    };

    // Enhanced detection - check if window.ai exists
    const aiAvailable = typeof window !== 'undefined' && 
                        typeof window.ai !== 'undefined' && 
                        window.ai !== null;
    
    status.debug.windowExists = typeof window !== 'undefined';
    status.debug.aiExists = typeof window.ai !== 'undefined';
    status.debug.hasBuiltInAI = this.hasBuiltInAI;
    status.debug.aiAvailable = aiAvailable;

    if (aiAvailable) {
      try {
        // Check Language Model (Prompt API) first
        if (typeof window.ai.languageModel !== 'undefined') {
          try {
            const caps = await window.ai.languageModel.capabilities();
            status.prompt = caps.available === 'readily' || caps.available === 'after-download';
            status.details.prompt = caps.available;
            status.debug.promptError = null;
          } catch (err) {
            status.details.prompt = `Error: ${err.message}`;
            status.debug.promptError = err.message;
            console.error('Prompt API check error:', err);
          }
        } else {
          status.debug.promptError = 'languageModel not defined';
        }
        
        // Check Summarizer
        if (typeof window.ai.summarizer !== 'undefined') {
          try {
            const caps = await window.ai.summarizer.capabilities();
            status.summarizer = caps.available === 'readily' || caps.available === 'after-download';
            status.details.summarizer = caps.available;
            status.debug.summarizerError = null;
          } catch (err) {
            status.details.summarizer = `Error: ${err.message}`;
            status.debug.summarizerError = err.message;
            console.error('Summarizer API check error:', err);
          }
        } else {
          status.debug.summarizerError = 'summarizer not defined';
        }
        
        // Check Writer
        if (typeof window.ai.writer !== 'undefined') {
          try {
            const caps = await window.ai.writer.capabilities();
            status.writer = caps.available === 'readily' || caps.available === 'after-download';
            status.details.writer = caps.available;
            status.debug.writerError = null;
          } catch (err) {
            status.details.writer = `Error: ${err.message}`;
            status.debug.writerError = err.message;
            console.error('Writer API check error:', err);
          }
        } else {
          status.debug.writerError = 'writer not defined';
        }
        
        // Check Rewriter
        if (typeof window.ai.rewriter !== 'undefined') {
          try {
            const caps = await window.ai.rewriter.capabilities();
            status.rewriter = caps.available === 'readily' || caps.available === 'after-download';
            status.details.rewriter = caps.available;
            status.debug.rewriterError = null;
          } catch (err) {
            status.details.rewriter = `Error: ${err.message}`;
            status.debug.rewriterError = err.message;
            console.error('Rewriter API check error:', err);
          }
        } else {
          status.debug.rewriterError = 'rewriter not defined';
        }
        
        // Check Proofreader
        if (typeof window.ai.proofreader !== 'undefined') {
          try {
            const caps = await window.ai.proofreader.capabilities();
            status.proofreader = caps.available === 'readily' || caps.available === 'after-download';
            status.details.proofreader = caps.available;
            status.debug.proofreaderError = null;
          } catch (err) {
            status.details.proofreader = `Error: ${err.message}`;
            status.debug.proofreaderError = err.message;
            console.error('Proofreader API check error:', err);
          }
        } else {
          status.debug.proofreaderError = 'proofreader not defined';
        }
      } catch (error) {
        console.error('Error checking AI capabilities:', error);
        status.details.error = error.message;
        status.debug.generalError = error.message;
      }
    } else {
      status.details.error = 'window.ai is not available. Make sure you are using Chrome Dev/Canary with AI flags enabled.';
      status.debug.error = 'window.ai not accessible';
    }

    return status;
  }

  // ============================================
  // IMAGE ANALYSIS - Not available without API
  // ============================================
  async analyzeImageWithText(textPrompt, imageBase64, articleContext = '') {
    return '❌ Image analysis is not available. Chrome built-in AI APIs do not support image analysis yet. This feature may be available in future Chrome versions.';
  }

  // ============================================
  // UTILITY: Get API status message
  // ============================================
  getStatusMessage() {
    if (this.hasBuiltInAI) {
      return '✓ Chrome AI APIs detected';
    } else {
      return '⚠ Chrome AI APIs not available. Use Chrome Dev/Canary with AI flags enabled for best results.';
    }
  }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GoogleAIService;
}

