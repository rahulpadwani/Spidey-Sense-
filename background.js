// Background service worker for the extension

// Listen for installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Web Scanner extension installed');
});

// Open side panel when extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
  // Open side panel for the current tab
  chrome.sidePanel.open({ tabId: tab.id });
});

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarize') {
    // Process summarization in the background
    // If AI summary is provided, use it; otherwise generate standard summary
    if (request.aiSummary && Array.isArray(request.aiSummary) && request.aiSummary.length > 0) {
      // Use AI-generated summary, but still calculate metrics and takeaways
      summarizeContent(request.data, request.settings, request.aiSummary)
        .then(result => sendResponse({ success: true, data: result }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    } else {
      // Generate standard summary
      summarizeContent(request.data, request.settings)
        .then(result => sendResponse({ success: true, data: result }))
        .catch(error => sendResponse({ success: false, error: error.message }));
    }
    return true; // Keep the message channel open for async response
  }
});

// Summarization function with metrics and chart generation
async function summarizeContent(pageData, settings = {}, aiSummary = null) {
  const { title, content, url, metaDescription } = pageData;
  const originalContent = typeof content === 'string' ? content : '';

  // If AI summary is provided, use it directly
  if (aiSummary && Array.isArray(aiSummary) && aiSummary.length > 0) {
    // Calculate reading metrics
    const wordCount = countWords(originalContent);
    const metrics = calculateMetrics(originalContent, wordCount);
    
    // Generate takeaways from the AI summary or content
    const takeaways = generateTakeaways(aiSummary, content, settings.takeawaysCount || 3);
    
    // Extract chart data if enabled
    let chartData = null;
    if (settings.showCharts !== false) {
      chartData = extractChartData(content);
    }
    
    return {
      summary: aiSummary,
      takeaways: takeaways,
      metrics: metrics,
      chartData: chartData,
      pageInfo: {
        title,
        url,
        wordCount: wordCount,
        sentenceCount: countSentences(originalContent)
      }
    };
  }
  
  // Filter out unwanted patterns that might have been extracted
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
    /^\s*PDF\s*$/i,
    /^IEEE\s+Xplore\s+Full-Text\s+PDF/i
  ];
  
  // Clean content before processing
  const cleanedContent = originalContent.split('\n').filter(line => {
    const trimmed = line.trim();
    return trimmed.length > 0 && !unwantedPatterns.some(pattern => pattern.test(trimmed));
  }).join('\n');
  
  // Improved algorithm: Extract complete sentences with proper punctuation
  // First, try to find sentences ending with proper punctuation
  const sentenceEndings = /([.!?])\s+/g;
  const sentences = [];
  let lastIndex = 0;
  let match;
  
  // Extract sentences with their ending punctuation
  while ((match = sentenceEndings.exec(cleanedContent)) !== null) {
    const sentence = cleanedContent.substring(lastIndex, match.index + 1).trim();
    if (sentence.length >= 20 && sentence.length <= 300) {
      // Ensure it's a complete sentence (starts with capital or number, ends with punctuation)
      if (!unwantedPatterns.some(pattern => pattern.test(sentence))) {
        sentences.push(sentence);
      }
    }
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining content if any
  const remaining = cleanedContent.substring(lastIndex).trim();
  if (remaining.length >= 20 && remaining.length <= 300) {
    // Check if it ends with punctuation or add it
    let finalSentence = remaining;
    if (!/[.!?]$/.test(finalSentence)) {
      finalSentence += '.';
    }
    if (!unwantedPatterns.some(pattern => pattern.test(finalSentence))) {
      sentences.push(finalSentence);
    }
  }
  
  // If no sentences found, try splitting by line breaks and filtering
  let validSentences = sentences;
  if (sentences.length === 0) {
    const lines = cleanedContent.split(/\n+/).map(line => {
      let trimmed = line.trim();
      // Ensure it ends with punctuation
      if (trimmed.length > 0 && !/[.!?]$/.test(trimmed)) {
        trimmed += '.';
      }
      return trimmed;
    }).filter(line => {
      if (line.length < 20 || line.length > 300) return false;
      return !unwantedPatterns.some(pattern => pattern.test(line));
    });
    
    if (lines.length > 0) {
      validSentences = lines;
    } else {
      // Last resort: split by sentence delimiters and reconstruct
      const parts = cleanedContent.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length >= 20 && s.length <= 300);
      validSentences = parts.map(part => {
        if (!/[.!?]$/.test(part)) {
          return part + '.';
        }
        return part;
      }).filter(s => !unwantedPatterns.some(pattern => pattern.test(s)));
    }
  }
  
  // Ensure all sentences are complete (have proper ending)
  validSentences = validSentences.map(sentence => {
    let cleaned = sentence.trim();
    // Remove leading/trailing whitespace and ensure proper ending
    if (!/[.!?]$/.test(cleaned)) {
      cleaned += '.';
    }
    // Ensure it starts properly (capitalize if needed for summary context)
    if (cleaned.length > 0 && /^[a-z]/.test(cleaned)) {
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }
    return cleaned;
  }).filter(s => s.length >= 20 && s.length <= 300);
  
  if (validSentences.length === 0) {
    throw new Error('No meaningful content found on this page. The page may be a PDF viewer or have minimal text content. Please try opening the actual article content instead of the PDF viewer page.');
  }
  
  // Calculate reading metrics
  const wordCount = countWords(originalContent);
  const metrics = calculateMetrics(originalContent, wordCount);
  const sentenceCount = countSentences(cleanedContent || originalContent);
  
  // Simple scoring algorithm for sentence importance
  const scoredSentences = validSentences.map((sentence, index) => {
    let score = 0;
    
    // Position score (earlier sentences are often more important)
    if (index < 3) score += 3;
    else if (index < 10) score += 2;
    
    // Length score (prefer medium-length sentences)
    const words = sentence.split(/\s+/).length;
    if (words >= 10 && words <= 30) score += 2;
    
    // Keyword score (look for important words)
    const importantWords = [
      'important', 'key', 'significant', 'critical', 'essential',
      'main', 'primary', 'major', 'fundamental', 'crucial',
      'research', 'study', 'found', 'shows', 'indicates',
      'according', 'report', 'analysis', 'data', 'result',
      'conclude', 'suggest', 'reveal', 'demonstrate', 'prove'
    ];
    
    const lowerSentence = sentence.toLowerCase();
    importantWords.forEach(word => {
      if (lowerSentence.includes(word)) score += 1;
    });
    
    // Title words score
    const titleWords = title.toLowerCase().split(/\s+/);
    titleWords.forEach(word => {
      if (word.length > 3 && lowerSentence.includes(word)) {
        score += 1;
      }
    });
    
    return { sentence, score, index };
  });
  
  // Sort by score
  scoredSentences.sort((a, b) => b.score - a.score);
  
  // Determine summary count based on settings
  const summaryLengths = {
    short: { min: 3, max: 5 },
    medium: { min: 5, max: 7 },
    long: { min: 8, max: 10 }
  };
  
  const lengthConfig = summaryLengths[settings.summaryLength] || summaryLengths.medium;
  const summaryCount = Math.min(
    lengthConfig.max,
    Math.max(lengthConfig.min, Math.floor(validSentences.length / 10))
  );
  
  // Ensure we have at least some summary points
  const finalSummaryCount = Math.max(3, Math.min(summaryCount, validSentences.length));
  
  // Get top sentences for summary - ensure they form a coherent overview
  // Sort by score first, then take top ones and reorder by original position for coherence
  const topScored = scoredSentences
    .slice(0, Math.min(finalSummaryCount * 2, scoredSentences.length)) // Get more candidates
    .filter(item => {
      const sentence = item.sentence;
      // Filter out unwanted patterns
      if (unwantedPatterns.some(pattern => pattern.test(sentence))) return false;
      // Ensure it's a complete sentence (has subject and predicate indicators)
      const words = sentence.split(/\s+/);
      if (words.length < 8) return false; // Too short to be meaningful
      // Ensure it ends with proper punctuation (already handled above, but double-check)
      if (!/[.!?]$/.test(sentence.trim())) return false;
      return true;
    });
  
  // Sort back to original order to maintain narrative flow for summary
  const topSentences = topScored
    .sort((a, b) => a.index - b.index)
    .slice(0, finalSummaryCount)
    .map(item => {
      let sentence = item.sentence.trim();
      // Ensure proper capitalization and punctuation
      if (!/[.!?]$/.test(sentence)) {
        sentence += '.';
      }
      // Capitalize first letter if needed
      if (sentence.length > 0 && /^[a-z]/.test(sentence)) {
        sentence = sentence.charAt(0).toUpperCase() + sentence.slice(1);
      }
      return sentence;
    });
  
  // Ensure we have at least 3 summary points
  if (topSentences.length === 0 && validSentences.length > 0) {
    const fallbackSentences = validSentences
      .filter(s => {
        if (unwantedPatterns.some(pattern => pattern.test(s))) return false;
        const words = s.split(/\s+/);
        return words.length >= 8 && /[.!?]$/.test(s.trim());
      })
      .slice(0, Math.min(3, validSentences.length))
      .map(s => {
        let cleaned = s.trim();
        if (!/[.!?]$/.test(cleaned)) cleaned += '.';
        if (/^[a-z]/.test(cleaned)) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        return cleaned;
      });
    topSentences.push(...fallbackSentences);
  }
  
  // Final validation: ensure we have meaningful summary points
  if (topSentences.length === 0) {
    throw new Error('Unable to generate summary. The page content may be too minimal or formatted in a way that prevents extraction. Please try opening the full article content.');
  }
  
  // Get key takeaways - prioritize important facts, insights, and lessons
  const takeawaysCount = settings.takeawaysCount || 3;
  
  // Score sentences specifically for takeaways (focus on insights, facts, lessons)
  const takeawaysScored = scoredSentences.map(item => {
    let takeawayScore = item.score;
    const sentence = item.sentence.toLowerCase();
    const words = item.sentence.split(/\s+/);
    
    // Boost score for sentences with insight/lesson indicators
    const insightKeywords = [
      'reveals', 'shows', 'demonstrates', 'indicates', 'suggests', 'proves',
      'important', 'critical', 'essential', 'key', 'significant', 'crucial',
      'finding', 'discovery', 'research', 'study', 'analysis', 'data',
      'conclusion', 'implication', 'impact', 'effect', 'benefit', 'lesson',
      'takeaway', 'remember', 'note', 'consider', 'understand', 'realize'
    ];
    
    insightKeywords.forEach(keyword => {
      if (sentence.includes(keyword)) {
        takeawayScore += 3; // Higher boost for insight keywords
      }
    });
    
    // Prefer sentences with numbers, statistics, or concrete facts
    if (/\d+/.test(item.sentence)) {
      takeawayScore += 2;
    }
    
    // Prefer medium-length sentences for takeaways (15-25 words ideal)
    if (words.length >= 15 && words.length <= 25) {
      takeawayScore += 2;
    }
    
    // Avoid very short or very long sentences
    if (words.length < 10 || words.length > 40) {
      takeawayScore -= 1;
    }
    
    return { ...item, takeawayScore };
  });
  
  // Sort by takeaway score
  takeawaysScored.sort((a, b) => b.takeawayScore - a.takeawayScore);
  
  // Get top takeaways, ensuring they're different from summary
  let takeaways = [];
  const summaryTexts = new Set(topSentences.map(s => s.toLowerCase().trim()));
  
  for (const item of takeawaysScored) {
    if (takeaways.length >= takeawaysCount) break;
    
    const sentence = item.sentence.trim();
    // Filter checks
    if (unwantedPatterns.some(pattern => pattern.test(sentence))) continue;
    if (summaryTexts.has(sentence.toLowerCase().trim())) continue; // Skip if in summary
    if (takeaways.some(t => t.toLowerCase().trim() === sentence.toLowerCase().trim())) continue; // Skip duplicates
    
    // Ensure it's a complete, meaningful sentence
    const words = sentence.split(/\s+/);
    if (words.length < 10 || words.length > 50) continue;
    if (!/[.!?]$/.test(sentence)) continue;
    
    // Format the takeaway
    let takeaway = sentence;
    if (!/[.!?]$/.test(takeaway)) {
      takeaway += '.';
    }
    if (/^[a-z]/.test(takeaway)) {
      takeaway = takeaway.charAt(0).toUpperCase() + takeaway.slice(1);
    }
    
    takeaways.push(takeaway);
  }
  
  // If we don't have enough, look for additional meaningful sentences
  if (takeaways.length < takeawaysCount) {
    const remaining = validSentences
      .filter(s => {
        if (unwantedPatterns.some(pattern => pattern.test(s))) return false;
        if (summaryTexts.has(s.toLowerCase().trim())) return false;
        if (takeaways.some(t => t.toLowerCase().trim() === s.toLowerCase().trim())) return false;
        const words = s.split(/\s+/);
        return words.length >= 10 && words.length <= 50 && /[.!?]$/.test(s.trim());
      })
      .slice(0, takeawaysCount - takeaways.length)
      .map(s => {
        let cleaned = s.trim();
        if (!/[.!?]$/.test(cleaned)) cleaned += '.';
        if (/^[a-z]/.test(cleaned)) cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
        return cleaned;
      });
    
    takeaways.push(...remaining);
  }
  
  // Final validation: ensure we have meaningful takeaways
  if (takeaways.length === 0) {
    // Last resort: use some summary points as takeaways, but format them as insights
    if (topSentences.length > 0) {
      takeaways = topSentences
        .slice(0, Math.min(takeawaysCount, topSentences.length))
        .map(s => {
          // Try to reframe as insight if possible
          let takeaway = s.trim();
          if (!takeaway.toLowerCase().startsWith('this') && 
              !takeaway.toLowerCase().startsWith('the') &&
              !takeaway.toLowerCase().startsWith('a ')) {
            // Already good
          }
          return takeaway;
        });
    } else {
      throw new Error('Unable to generate takeaways. The page content may be too minimal or formatted in a way that prevents extraction.');
    }
  }
  
  // Extract chart data if enabled (use cleaned content for better extraction)
  let chartData = null;
  if (settings.showCharts !== false) {
    chartData = extractChartData(cleanedContent);
  }
  
  return {
    summary: topSentences,
    takeaways: takeaways,
    metrics: metrics,
    chartData: chartData,
    pageInfo: {
      title,
      url,
      wordCount: wordCount,
      sentenceCount: sentenceCount
    }
  };
}

// Generate takeaways from summary or content - prioritize insights, facts, and lessons
function generateTakeaways(summary, content, count = 3) {
  // Unwanted patterns to filter out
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
    /^\s*PDF\s*$/i,
    /^IEEE\s+Xplore\s+Full-Text\s+PDF/i
  ];
  
  // If summary is provided, extract key insights from it
  if (summary && Array.isArray(summary) && summary.length > 0) {
    // Score summary points for takeaway potential (focus on insights and facts)
    const scoredSummary = summary.map((point, index) => {
      let score = 0;
      const trimmed = point.trim();
      const lower = trimmed.toLowerCase();
      const words = trimmed.split(/\s+/);
      
      // Filter checks
      if (trimmed.length < 15 || trimmed.length > 300) return null;
      if (unwantedPatterns.some(pattern => pattern.test(trimmed))) return null;
      
      // Boost for insight/lesson keywords
      const insightKeywords = [
        'reveals', 'shows', 'demonstrates', 'indicates', 'suggests', 'proves',
        'important', 'critical', 'essential', 'key', 'significant', 'crucial',
        'finding', 'discovery', 'research', 'study', 'analysis', 'data',
        'conclusion', 'implication', 'impact', 'effect', 'benefit', 'lesson',
        'remember', 'note', 'consider', 'understand', 'realize', 'key takeaway'
      ];
      
      insightKeywords.forEach(keyword => {
        if (lower.includes(keyword)) score += 3;
      });
      
      // Boost for numbers/statistics
      if (/\d+/.test(trimmed)) score += 2;
      
      // Prefer medium-length sentences (12-30 words)
      if (words.length >= 12 && words.length <= 30) score += 2;
      
      // Earlier summary points might be more important
      if (index < Math.min(3, summary.length)) score += 1;
      
      return { point: trimmed, score, index };
    }).filter(item => item !== null);
    
    // Sort by score and take top ones
    scoredSummary.sort((a, b) => b.score - a.score);
    
    const takeaways = scoredSummary
      .slice(0, count)
      .map(item => {
        let takeaway = item.point.trim();
        // Remove leading bullet points if present
        takeaway = takeaway.replace(/^[-*•]\s*/, '');
        // Ensure it's a complete sentence with proper punctuation
        if (!/[.!?]$/.test(takeaway)) {
          takeaway += '.';
        }
        // Ensure proper capitalization
        if (/^[a-z]/.test(takeaway)) {
          takeaway = takeaway.charAt(0).toUpperCase() + takeaway.slice(1);
        }
        return takeaway;
      });
    
    // If we have enough takeaways, return them
    if (takeaways.length >= Math.min(2, count)) {
      return takeaways;
    }
    
    // Otherwise, supplement with remaining summary points
    const remaining = summary
      .filter((point, idx) => {
        const trimmed = point.trim();
        if (trimmed.length < 15) return false;
        if (unwantedPatterns.some(pattern => pattern.test(trimmed))) return false;
        // Don't duplicate already selected takeaways
        return !takeaways.some(t => t.toLowerCase().trim() === trimmed.toLowerCase().trim());
      })
      .slice(0, count - takeaways.length)
      .map(point => {
        let takeaway = point.trim().replace(/^[-*•]\s*/, '');
        if (!/[.!?]$/.test(takeaway)) takeaway += '.';
        if (/^[a-z]/.test(takeaway)) takeaway = takeaway.charAt(0).toUpperCase() + takeaway.slice(1);
        return takeaway;
      });
    
    return [...takeaways, ...remaining].slice(0, count);
  }
  
  // Fallback: extract from content using improved scoring for insights
  const sentences = content
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => {
      // Filter by length and unwanted patterns
      if (s.length < 20 || s.length > 300) return false;
      return !unwantedPatterns.some(pattern => pattern.test(s));
    });
  
  if (sentences.length === 0) {
    return ['Content analysis complete.', 'Key information extracted.', 'Summary generated.'];
  }
  
  // Score sentences for takeaways (focus on insights, facts, lessons)
  const scored = sentences.map((sentence, index) => {
    let score = 0;
    const lower = sentence.toLowerCase();
    const words = sentence.split(/\s+/);
    
    // Position scoring
    if (index < 5) score += 3; // Earlier sentences
    if (index < 15) score += 1;
    
    // Length scoring (prefer 12-30 words)
    if (words.length >= 12 && words.length <= 30) score += 2;
    else if (words.length >= 8 && words.length <= 35) score += 1;
    
    // Insight/lesson keywords (higher weight)
    const insightKeywords = [
      'reveals', 'shows', 'demonstrates', 'indicates', 'suggests', 'proves',
      'important', 'critical', 'essential', 'key', 'significant', 'crucial',
      'finding', 'discovery', 'research', 'study', 'analysis', 'data',
      'conclusion', 'implication', 'impact', 'effect', 'benefit', 'lesson',
      'remember', 'note', 'consider', 'understand', 'realize'
    ];
    
    insightKeywords.forEach(word => {
      if (lower.includes(word)) score += 3;
    });
    
    // Boost for numbers/statistics
    if (/\d+/.test(sentence)) score += 2;
    
    return { sentence, score };
  });
  
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count).map(item => {
    let takeaway = item.sentence.trim();
    // Ensure complete sentence with proper punctuation
    if (!/[.!?]$/.test(takeaway)) {
      takeaway += '.';
    }
    // Ensure proper capitalization
    if (/^[a-z]/.test(takeaway)) {
      takeaway = takeaway.charAt(0).toUpperCase() + takeaway.slice(1);
    }
    return takeaway;
  });
}

// Calculate reading metrics
function calculateMetrics(content, wordCount) {
  // Average adult reading speed: 200-250 words per minute
  // Using 200 wpm for a more conservative/realistic estimate
  const readingSpeedWPM = 200;
  
  // Calculate read time in seconds first for precision
  const readTimeSeconds = Math.round((wordCount / readingSpeedWPM) * 60);
  
  // Convert to minutes (keep decimal precision)
  const readTimeMinutes = wordCount / readingSpeedWPM;
  
  // Format read time based on duration
  let readTime;
  if (readTimeSeconds < 30) {
    readTime = '< 1 min';
  } else if (readTimeMinutes < 1) {
    readTime = '< 1 min';
  } else if (readTimeMinutes < 1.5) {
    readTime = '1 min';
  } else if (readTimeMinutes < 2) {
    readTime = '1.5 mins';
  } else if (readTimeMinutes < 10) {
    // Show with half-minute precision for 2-10 minutes
    const roundedMinutes = Math.round(readTimeMinutes * 2) / 2;
    if (roundedMinutes % 1 === 0) {
      readTime = `${Math.round(roundedMinutes)} mins`;
    } else {
      readTime = `${roundedMinutes} mins`;
    }
  } else {
    // Round to nearest minute for longer articles
    readTime = `${Math.round(readTimeMinutes)} mins`;
  }
  
  // Calculate time saved (assuming summary takes 20% of original time)
  const summaryReadTimeMinutes = readTimeMinutes * 0.2;
  const timeSavedMinutes = readTimeMinutes - summaryReadTimeMinutes;
  
  // Format time saved
  let timeSaved;
  if (timeSavedMinutes < 1) {
    timeSaved = '< 1 min';
  } else if (timeSavedMinutes < 2) {
    timeSaved = '1 min';
  } else if (timeSavedMinutes < 10) {
    const roundedSaved = Math.round(timeSavedMinutes * 2) / 2;
    if (roundedSaved % 1 === 0) {
      timeSaved = `${Math.round(roundedSaved)} mins`;
    } else {
      timeSaved = `${roundedSaved} mins`;
    }
  } else {
    timeSaved = `${Math.round(timeSavedMinutes)} mins`;
  }
  
  // Calculate complexity (returns object with category and score)
  const complexityResult = calculateComplexity(content, wordCount);
  
  // Format complexity for display: "Easy (85/100)" or "Medium (65/100)"
  const complexity = `${complexityResult.category} (${complexityResult.score}/100)`;
  
  return {
    readTime,
    timeSaved,
    complexity,
    complexityDetails: complexityResult // Keep detailed info for reference
  };
}

// Calculate article complexity
function calculateComplexity(content, wordCount) {
  // Average sentence length
  const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length === 0) {
    return { category: 'Medium', score: 50 };
  }
  
  const avgSentenceLength = wordCount / sentences.length;
  
  // Count complex words (3+ syllables, rough estimate)
  const words = content.toLowerCase().split(/\s+/);
  const complexWords = words.filter(word => estimateSyllables(word) >= 3).length;
  const complexWordRatio = complexWords / wordCount;
  
  // Calculate Flesch Reading Ease approximation
  // Score: 90-100 = Very Easy, 60-70 = Standard, 0-30 = Very Difficult
  let fleschScore = 206.835 - (1.015 * avgSentenceLength) - (84.6 * complexWordRatio);
  
  // Clamp score to 0-100 range
  fleschScore = Math.max(0, Math.min(100, Math.round(fleschScore)));
  
  // Categorize complexity
  let category;
  if (fleschScore >= 80) {
    category = 'Easy';
  } else if (fleschScore >= 60) {
    category = 'Medium';
  } else if (fleschScore >= 40) {
    category = 'Hard';
  } else {
    category = 'Expert';
  }
  
  return { category, score: fleschScore };
}

// Estimate syllables in a word (rough approximation)
function estimateSyllables(word) {
  word = word.toLowerCase().trim();
  if (word.length <= 3) return 1;
  
  // Count vowel groups
  const vowels = word.match(/[aeiouy]+/g);
  let syllables = vowels ? vowels.length : 1;
  
  // Adjust for silent e
  if (word.endsWith('e')) syllables--;
  
  // Minimum 1 syllable
  return Math.max(1, syllables);
}

// Extract data for charts
function extractChartData(content) {
  // Look for numerical data in the content with improved patterns
  const patterns = [
    // Pattern: "X is Y%" or "X: Y%" or "X was Y%"
    /(\w+(?:\s+\w+){0,3})\s+(?:is|was|are|were|at|:|equals|reached|stands|at)\s+(\d+(?:\.\d+)?)\s*%/gi,
    // Pattern: "Y% of X" or "Y% X" or "Y percent"
    /(\d+(?:\.\d+)?)\s*%\s+(?:of\s+)?(\w+(?:\s+\w+){0,2})/gi,
    // Pattern: "X: Y million/billion/thousand"
    /(\w+(?:\s+\w+){0,2})\s+(?:is|was|are|were|at|:|equals)\s+(\d+(?:\.\d+)?)\s+(million|billion|thousand|trillion)/gi,
    // Pattern: "X increased/decreased by Y%" or "X rose/fell to Y%"
    /(\w+(?:\s+\w+){0,2})\s+(?:increased|decreased|rose|fell|dropped|grew|changed)\s+(?:by|to)\s+(\d+(?:\.\d+)?)\s*%/gi,
    // Pattern: "X out of Y" or "X/Y" with numbers
    /(\w+(?:\s+\w+){0,2})\s+(?:out\s+of|of|in)\s+(\d+(?:,\d{3})*(?:\.\d+)?)/gi,
    // Pattern: "X per Y" (rates, ratios)
    /(\d+(?:\.\d+)?)\s+per\s+(\w+(?:\s+\w+)?)/gi,
    // Pattern: Numbers with units in parentheses: "X (Y%)" or "X (Y million)"
    /(\w+(?:\s+\w+){0,2})\s*\((\d+(?:\.\d+)?)\s*(?:%|million|billion|thousand|percent)\)/gi,
  ];
  
  const dataPoints = [];
  const seenLabels = new Set(); // Avoid duplicates
  
  // Extract percentages and numbers
  patterns.forEach(pattern => {
    let match;
    // Reset regex lastIndex for each pattern
    pattern.lastIndex = 0;
    while ((match = pattern.exec(content)) !== null && dataPoints.length < 15) {
      let label, value;
      
      // Handle different pattern structures
      if (match[3]) {
        // Pattern with third group (like million/billion)
        label = match[1].trim();
        value = parseFloat(match[2]);
        if (match[3] === 'million') value *= 1000000;
        else if (match[3] === 'billion') value *= 1000000000;
        else if (match[3] === 'thousand') value *= 1000;
        else if (match[3] === 'trillion') value *= 1000000000000;
      } else if (match[2] && match[1]) {
        // Standard two-group pattern
        // Check if first group is number (percentage pattern) or label
        if (/^\d/.test(match[1])) {
          // First group is number (percentage pattern like "50% of X")
          value = parseFloat(match[1]);
          label = match[2].trim();
        } else {
          // First group is label
          label = match[1].trim();
          value = parseFloat(match[2]);
        }
      } else {
        continue;
      }
      
      // Clean up label
      label = label.replace(/[^a-zA-Z0-9\s]/g, '').trim();
      if (label.length > 40) label = label.substring(0, 37) + '...';
      
      // Skip if label is too short, value is invalid, or we've seen this combination
      if (label.length < 2 || isNaN(value) || value <= 0) continue;
      
      const key = `${label.toLowerCase()}_${value}`;
      if (seenLabels.has(key)) continue; // Skip duplicates
      seenLabels.add(key);
      
      dataPoints.push({ label, value });
    }
  });
  
  // Alternative: Look for lists with numbers (more flexible pattern)
  const listPatterns = [
    /(?:^|\n)\s*[\d•\-]\.\s+([^:\n]+):\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:%|million|billion|thousand)?/gmi,
    /(?:^|\n)\s*[-•]\s+([^:\n]+):\s*(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:%|million|billion|thousand)?/gmi,
    /(\w+(?:\s+\w+){0,2})\s*–\s*(\d+(?:\.\d+)?)\s*%/gi, // Dash separator
  ];
  
  listPatterns.forEach(listPattern => {
    let listMatch;
    listPattern.lastIndex = 0;
    while ((listMatch = listPattern.exec(content)) !== null && dataPoints.length < 15) {
      let label = listMatch[1]?.trim();
      let value = parseFloat((listMatch[2] || '').replace(/,/g, ''));
      
      if (label && !isNaN(value) && value > 0) {
        label = label.replace(/[^a-zA-Z0-9\s]/g, '').trim();
        if (label.length > 40) label = label.substring(0, 37) + '...';
        
        const key = `${label.toLowerCase()}_${value}`;
        if (!seenLabels.has(key) && label.length >= 2) {
          seenLabels.add(key);
          dataPoints.push({ label, value });
        }
      }
    }
  });
  
  // If we found numerical data (at least 2 points), create chart
  if (dataPoints.length >= 2) {
    // Remove duplicates and sort by value (descending)
    const uniqueDataPoints = [];
    const seen = new Set();
    dataPoints.forEach(dp => {
      const key = dp.label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        uniqueDataPoints.push(dp);
      }
    });
    
    // Sort by value descending and take top 6
    uniqueDataPoints.sort((a, b) => b.value - a.value);
    const topData = uniqueDataPoints.slice(0, 6);
    
    // Determine if values are percentages or absolute numbers
    const hasPercent = topData.some(d => d.value <= 100 && content.includes(d.label + ' ' + d.value + '%'));
    
    return {
      type: 'bar',
      labels: topData.map(d => d.label),
      values: topData.map(d => d.value),
      datasetLabel: 'Values',
      description: `Found ${topData.length} numerical data points in the article`,
      chartTitle: 'Article Statistics',
      xAxisLabel: 'Categories',
      yAxisLabel: hasPercent ? 'Percentage (%)' : 'Value'
    };
  }
  
  // Fallback: Generate keyword frequency chart when no numerical data is found
  return generateKeywordFrequencyChart(content);
}

// Generate keyword frequency chart as fallback when no numerical data is found
function generateKeywordFrequencyChart(content) {
  // Extract top keywords (most frequent meaningful words)
  const words = content.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 4); // Only words longer than 4 characters
  
  const wordFreq = {};
  words.forEach(word => {
    // Skip common stop words and common verbs/articles
    const stopWords = [
      'the', 'that', 'this', 'with', 'from', 'have', 'were', 'been', 'they', 
      'what', 'their', 'there', 'about', 'which', 'would', 'these', 'other', 
      'after', 'first', 'years', 'could', 'being', 'should', 'those', 'during', 
      'where', 'while', 'before', 'world', 'every', 'never', 'still', 'might', 
      'under', 'great', 'since', 'until', 'again', 'without', 'through', 
      'between', 'among', 'around', 'within', 'against', 'across', 'behind', 
      'beyond', 'during', 'except', 'inside', 'outside', 'throughout', 'toward', 
      'towards', 'beneath', 'beside', 'besides', 'research', 'study', 'studies',
      'people', 'person', 'thing', 'things', 'something', 'someone', 'sometimes',
      'always', 'usually', 'really', 'actually', 'however', 'therefore', 'because'
    ];
    
    if (!stopWords.includes(word) && !/^\d+$/.test(word)) {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    }
  });
  
  // Get top keywords (at least 2, up to 6)
  const topKeywords = Object.entries(wordFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .filter(([word, count]) => count >= 2) // Only include words that appear at least twice
    .map(([word, count]) => ({ 
      word: word.charAt(0).toUpperCase() + word.slice(1), 
      count 
    }));
  
  // If we have at least 2 keywords, create keyword frequency chart
  if (topKeywords.length >= 2) {
    return {
      type: 'bar',
      labels: topKeywords.map(k => k.word),
      values: topKeywords.map(k => k.count),
      datasetLabel: 'Frequency',
      description: `Top ${topKeywords.length} most frequent keywords in the article`,
      chartTitle: 'Article Keywords',
      xAxisLabel: 'Keywords',
      yAxisLabel: 'Frequency'
    };
  }
  
  // If we don't have enough keywords, return null to hide chart
  return null;
}

function countWords(text) {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function countSentences(text) {
  if (!text) return 0;
  return text
    .split(/[.!?]+/)
    .map(segment => segment.trim())
    .filter(Boolean)
    .length;
}
