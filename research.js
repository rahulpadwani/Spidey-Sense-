// Research Session Tracking System

class ResearchTracker {
  constructor() {
    this.currentSession = null;
    this.sessions = [];
    this.sessionTimeout = 30 * 60 * 1000; // 30 minutes of inactivity ends session
    this.lastActivity = Date.now();
    this.sessionTimer = null;
    this.init();
  }

  async init() {
    // Load existing sessions from storage
    const data = await chrome.storage.local.get(['researchSessions', 'currentSession']);
    this.sessions = data.researchSessions || [];
    this.currentSession = data.currentSession || null;
    
    // Reconstruct keywords Set if session exists (storage converts Set to Array)
    if (this.currentSession && this.currentSession.keywords) {
      // If keywords is an array (from storage), convert back to Set
      if (Array.isArray(this.currentSession.keywords)) {
        this.currentSession.keywords = new Set(this.currentSession.keywords);
      } else if (!(this.currentSession.keywords instanceof Set)) {
        // Fallback: ensure it's a Set
        this.currentSession.keywords = new Set();
      }
    }
    
    // Resume session if less than timeout
    if (this.currentSession && (Date.now() - this.currentSession.lastActivity) < this.sessionTimeout) {
      this.startSessionTimer();
    } else if (this.currentSession) {
      this.endSession();
    }
  }

  // Start or continue a session
  async addPageToSession(pageData, report) {
    const now = Date.now();
    
    // Auto-end session if timeout reached
    if (this.currentSession && (now - this.lastActivity) > this.sessionTimeout) {
      await this.endSession();
    }
    
    // Start new session if none exists
    if (!this.currentSession) {
      await this.startNewSession(pageData, report);
    } else {
      // Add to existing session
      await this.addToCurrentSession(pageData, report);
    }
    
    this.lastActivity = now;
    this.currentSession.lastActivity = now;
    await this.save();
    this.startSessionTimer();
  }

  async startNewSession(pageData, report) {
    const topic = this.extractTopic(pageData, report);
    
    this.currentSession = {
      id: Date.now().toString(),
      startTime: Date.now(),
      lastActivity: Date.now(),
      topic: topic,
      pages: [],
      keywords: new Set(),
      totalReadTime: 0
    };
    
    await this.addToCurrentSession(pageData, report);
  }

  async addToCurrentSession(pageData, report) {
    // Ensure keywords is a Set
    if (!this.currentSession.keywords || !(this.currentSession.keywords instanceof Set)) {
      this.currentSession.keywords = new Set();
    }
    
    const pageEntry = {
      timestamp: Date.now(),
      title: pageData.title,
      url: pageData.url,
      summary: report.summary.slice(0, 2), // First 2 points
      takeaways: report.takeaways,
      keywords: this.extractKeywords(pageData.content),
      readTime: report.metrics?.readTime || '0m',
      complexity: report.metrics?.complexity || 'Medium'
    };
    
    this.currentSession.pages.push(pageEntry);
    
    // Update session keywords
    pageEntry.keywords.forEach(kw => this.currentSession.keywords.add(kw));
    
    // Update topic if needed
    if (this.currentSession.pages.length > 1) {
      this.currentSession.topic = this.updateSessionTopic();
    }
    
    // Calculate total read time
    this.currentSession.totalReadTime = this.calculateTotalReadTime();
  }

  extractTopic(pageData, report) {
    // Extract topic from title or first takeaway
    const title = pageData.title.toLowerCase();
    const takeaway = report.takeaways[0]?.toLowerCase() || '';
    
    // Common topic keywords
    const topics = {
      'artificial intelligence': ['ai', 'artificial intelligence', 'machine learning', 'deep learning', 'neural network'],
      'web development': ['javascript', 'react', 'vue', 'angular', 'html', 'css', 'frontend', 'backend'],
      'data science': ['data', 'analytics', 'statistics', 'python', 'pandas', 'numpy'],
      'blockchain': ['blockchain', 'cryptocurrency', 'bitcoin', 'ethereum', 'crypto'],
      'cloud computing': ['cloud', 'aws', 'azure', 'gcp', 'serverless'],
      'cybersecurity': ['security', 'hacking', 'encryption', 'vulnerability', 'cyber'],
      'mobile development': ['ios', 'android', 'mobile', 'app development', 'swift', 'kotlin'],
      'devops': ['devops', 'docker', 'kubernetes', 'ci/cd', 'deployment'],
    };
    
    for (const [topic, keywords] of Object.entries(topics)) {
      for (const keyword of keywords) {
        if (title.includes(keyword) || takeaway.includes(keyword)) {
          return topic.charAt(0).toUpperCase() + topic.slice(1);
        }
      }
    }
    
    // Fallback: use first meaningful word from title
    const words = pageData.title.split(' ').filter(w => w.length > 4);
    return words[0] || 'General Research';
  }

  updateSessionTopic() {
    // Find most common keywords across pages
    const keywordCounts = {};
    this.currentSession.pages.forEach(page => {
      page.keywords.forEach(kw => {
        keywordCounts[kw] = (keywordCounts[kw] || 0) + 1;
      });
    });
    
    const sorted = Object.entries(keywordCounts).sort((a, b) => b[1] - a[1]);
    if (sorted.length > 0) {
      return sorted[0][0].charAt(0).toUpperCase() + sorted[0][0].slice(1);
    }
    
    return this.currentSession.topic;
  }

  extractKeywords(content) {
    // Extract meaningful keywords from content
    const text = content.toLowerCase();
    const words = text.split(/\W+/);
    
    // Filter common words and keep meaningful ones
    const stopWords = new Set(['the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'with', 'to', 'for', 'of', 'as', 'by', 'that', 'this', 'it', 'from', 'they', 'we', 'are', 'was', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can']);
    
    const meaningfulWords = words.filter(w => 
      w.length > 4 && 
      !stopWords.has(w) && 
      /^[a-z]+$/.test(w)
    );
    
    // Count frequency
    const freq = {};
    meaningfulWords.forEach(w => {
      freq[w] = (freq[w] || 0) + 1;
    });
    
    // Return top 5 keywords
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  calculateTotalReadTime() {
    let total = 0;
    this.currentSession.pages.forEach(page => {
      const match = page.readTime.match(/(\d+)/);
      if (match) {
        total += parseInt(match[1]);
      }
    });
    return total;
  }

  async endSession() {
    if (!this.currentSession) return;
    
    this.currentSession.endTime = Date.now();
    this.currentSession.duration = this.currentSession.endTime - this.currentSession.startTime;
    this.currentSession.keywords = Array.from(this.currentSession.keywords);
    
    // Generate session summary
    this.currentSession.summary = this.generateSessionSummary();
    
    // Save to sessions array
    this.sessions.unshift(this.currentSession);
    
    // Keep only last 50 sessions
    if (this.sessions.length > 50) {
      this.sessions = this.sessions.slice(0, 50);
    }
    
    this.currentSession = null;
    this.stopSessionTimer();
    await this.save();
  }

  generateSessionSummary() {
    const pages = this.currentSession.pages.length;
    const duration = Math.round(this.currentSession.duration / (1000 * 60)); // minutes
    const topic = this.currentSession.topic;
    const keywords = this.currentSession.keywords.slice(0, 5);
    
    return {
      text: `You spent ${duration} minutes researching ${topic}. Explored ${pages} pages covering: ${keywords.join(', ')}.`,
      insights: this.extractSessionInsights(),
      learningPath: this.generateLearningPath()
    };
  }

  extractSessionInsights() {
    // Collect all takeaways from session
    const allTakeaways = [];
    this.currentSession.pages.forEach(page => {
      allTakeaways.push(...page.takeaways);
    });
    
    // Return top 5 unique insights
    return [...new Set(allTakeaways)].slice(0, 5);
  }

  generateLearningPath() {
    // Create A → B → C path showing research progression
    return this.currentSession.pages.map((page, index) => ({
      step: index + 1,
      title: page.title,
      keywords: page.keywords.slice(0, 3)
    }));
  }

  startSessionTimer() {
    this.stopSessionTimer();
    this.sessionTimer = setInterval(() => {
      const inactive = Date.now() - this.lastActivity;
      if (inactive > this.sessionTimeout) {
        this.endSession();
      }
    }, 60000); // Check every minute
  }

  stopSessionTimer() {
    if (this.sessionTimer) {
      clearInterval(this.sessionTimer);
      this.sessionTimer = null;
    }
  }

  async save() {
    await chrome.storage.local.set({
      researchSessions: this.sessions,
      currentSession: this.currentSession
    });
  }

  getCurrentSession() {
    return this.currentSession;
  }

  getAllSessions() {
    return this.sessions;
  }

  getSessionDuration() {
    if (!this.currentSession) return 0;
    return Math.round((Date.now() - this.currentSession.startTime) / (1000 * 60)); // minutes
  }

  // Generate knowledge map data
  generateKnowledgeMap() {
    if (!this.currentSession || this.currentSession.pages.length === 0) {
      return null;
    }
    
    const nodes = [];
    const links = [];
    
    // Create nodes for each page
    this.currentSession.pages.forEach((page, index) => {
      nodes.push({
        id: index,
        title: page.title.substring(0, 40) + (page.title.length > 40 ? '...' : ''),
        keywords: page.keywords,
        timestamp: page.timestamp
      });
      
      // Create links based on shared keywords
      if (index > 0) {
        const prevPage = this.currentSession.pages[index - 1];
        const sharedKeywords = page.keywords.filter(kw => prevPage.keywords.includes(kw));
        
        links.push({
          source: index - 1,
          target: index,
          strength: sharedKeywords.length,
          keywords: sharedKeywords
        });
      }
    });
    
    return { nodes, links };
  }

  // Export functions
  exportSessionAsText(session) {
    const s = session || this.currentSession;
    if (!s) return '';
    
    let text = '';
    text += '='.repeat(60) + '\n';
    text += 'RESEARCH SESSION REPORT\n';
    text += '='.repeat(60) + '\n\n';
    text += `Topic: ${s.topic}\n`;
    const sessionEnd = s.endTime ?? Date.now();
    const durationMinutes = Math.round((sessionEnd - s.startTime) / (1000 * 60));
    text += `Duration: ${durationMinutes} minutes\n`;
    text += `Pages Explored: ${s.pages.length}\n`;
    text += `Date: ${new Date(s.startTime).toLocaleString()}\n\n`;
    
    if (s.summary) {
      text += '='.repeat(60) + '\n';
      text += 'SUMMARY\n';
      text += '='.repeat(60) + '\n\n';
      text += s.summary.text + '\n\n';
    }
    
    text += '='.repeat(60) + '\n';
    text += 'LEARNING PATH\n';
    text += '='.repeat(60) + '\n\n';
    
    s.pages.forEach((page, index) => {
      text += `${index + 1}. ${page.title}\n`;
      text += `   ${new Date(page.timestamp).toLocaleTimeString()}\n`;
      text += `   Keywords: ${page.keywords.join(', ')}\n`;
      text += `   Key Point: ${page.takeaways[0] || 'N/A'}\n\n`;
    });
    
    if (s.summary && s.summary.insights) {
      text += '\n' + '='.repeat(60) + '\n';
      text += 'KEY INSIGHTS\n';
      text += '='.repeat(60) + '\n\n';
      
      s.summary.insights.forEach((insight, index) => {
        text += `${index + 1}. ${insight}\n\n`;
      });
    }
    
    return text;
  }

  exportMindMap(session) {
    const s = session || this.currentSession;
    if (!s) return '';
    
    // Simple mind map in text format
    let map = `# ${s.topic}\n\n`;
    
    s.pages.forEach((page, index) => {
      const indent = '  '.repeat(index + 1);
      map += `${indent}- ${page.title}\n`;
      page.keywords.forEach(kw => {
        map += `${indent}  * ${kw}\n`;
      });
    });
    
    return map;
  }
}

// Export for use in popup.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ResearchTracker;
}

