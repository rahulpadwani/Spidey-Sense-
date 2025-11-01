// Translation service using Google Translate API (free endpoint)

class TranslationService {
  constructor() {
    // Using Google Translate's free API endpoint
    this.apiEndpoint = 'https://translate.googleapis.com/translate_a/single';
    this.cache = new Map(); // Cache translations to reduce API calls
  }

  // Detect language of text
  async detectLanguage(text) {
    try {
      const sampleText = text.substring(0, 500); // Use first 500 chars for detection
      const cacheKey = `detect_${sampleText}`;
      
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }
      
      const url = `${this.apiEndpoint}?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(sampleText)}`;
      const response = await fetch(url);
      const data = await response.json();
      
      const detectedLang = data[2] || 'en'; // Detected language code
      this.cache.set(cacheKey, detectedLang);
      
      return detectedLang;
    } catch (error) {
      console.error('Language detection failed:', error);
      return 'en'; // Default to English
    }
  }

  // Translate single text
  async translateText(text, targetLang, sourceLang = 'auto') {
    if (!text || text.trim().length === 0) {
      return text;
    }

    try {
      const cacheKey = `${sourceLang}_${targetLang}_${text}`;
      
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }
      
      const url = `${this.apiEndpoint}?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      
      // Extract translated text from response
      if (data && data[0]) {
        const translatedText = data[0].map(item => item[0]).filter(Boolean).join('');
        this.cache.set(cacheKey, translatedText);
        return translatedText;
      }
      
      return text; // Return original if translation fails
    } catch (error) {
      console.error('Translation failed:', error);
      return text; // Return original text on error
    }
  }

  // Translate array of texts with delay to avoid rate limiting
  async translateBatch(texts, targetLang, sourceLang = 'auto') {
    const translations = [];
    
    for (let i = 0; i < texts.length; i++) {
      const translated = await this.translateText(texts[i], targetLang, sourceLang);
      translations.push(translated);
      
      // Small delay to avoid rate limiting (100ms between requests)
      if (i < texts.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    return translations;
  }

  // Translate entire page content
  async translatePage(pageData, report, targetLang) {
    try {
      // Detect source language
      const sourceText = report.summary[0] || pageData.title;
      const sourceLang = await this.detectLanguage(sourceText);
      
      // If source and target are the same, no need to translate
      if (sourceLang === targetLang) {
        return {
          success: false,
          error: 'Source and target languages are the same'
        };
      }
      
      // Translate all content
      const [translatedTitle, translatedSummary, translatedTakeaways] = await Promise.all([
        this.translateText(pageData.title, targetLang, sourceLang),
        this.translateBatch(report.summary, targetLang, sourceLang),
        this.translateBatch(report.takeaways, targetLang, sourceLang)
      ]);
      
      return {
        success: true,
        sourceLang,
        targetLang,
        original: {
          title: pageData.title,
          summary: report.summary,
          takeaways: report.takeaways
        },
        translated: {
          title: translatedTitle,
          summary: translatedSummary,
          takeaways: translatedTakeaways
        }
      };
    } catch (error) {
      console.error('Page translation failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get supported languages
  getSupportedLanguages() {
    return [
      { code: 'en', name: 'English', flag: '🇬🇧', nativeName: 'English' },
      { code: 'es', name: 'Spanish', flag: '🇪🇸', nativeName: 'Español' },
      { code: 'fr', name: 'French', flag: '🇫🇷', nativeName: 'Français' },
      { code: 'de', name: 'German', flag: '🇩🇪', nativeName: 'Deutsch' },
      { code: 'zh-CN', name: 'Chinese (Simplified)', flag: '🇨🇳', nativeName: '中文' },
      { code: 'zh-TW', name: 'Chinese (Traditional)', flag: '🇹🇼', nativeName: '繁體中文' },
      { code: 'ja', name: 'Japanese', flag: '🇯🇵', nativeName: '日本語' },
      { code: 'ko', name: 'Korean', flag: '🇰🇷', nativeName: '한국어' },
      { code: 'pt', name: 'Portuguese', flag: '🇵🇹', nativeName: 'Português' },
      { code: 'ru', name: 'Russian', flag: '🇷🇺', nativeName: 'Русский' },
      { code: 'ar', name: 'Arabic', flag: '🇸🇦', nativeName: 'العربية' },
      { code: 'hi', name: 'Hindi', flag: '🇮🇳', nativeName: 'हिन्दी' },
      { code: 'it', name: 'Italian', flag: '🇮🇹', nativeName: 'Italiano' },
      { code: 'nl', name: 'Dutch', flag: '🇳🇱', nativeName: 'Nederlands' },
      { code: 'pl', name: 'Polish', flag: '🇵🇱', nativeName: 'Polski' },
      { code: 'tr', name: 'Turkish', flag: '🇹🇷', nativeName: 'Türkçe' },
      { code: 'vi', name: 'Vietnamese', flag: '🇻🇳', nativeName: 'Tiếng Việt' },
      { code: 'th', name: 'Thai', flag: '🇹🇭', nativeName: 'ไทย' },
      { code: 'id', name: 'Indonesian', flag: '🇮🇩', nativeName: 'Bahasa Indonesia' },
      { code: 'sv', name: 'Swedish', flag: '🇸🇪', nativeName: 'Svenska' }
    ];
  }

  // Get language name by code
  getLanguageName(code) {
    const lang = this.getSupportedLanguages().find(l => l.code === code);
    return lang ? lang.name : code;
  }

  // Get language native name by code
  getLanguageNativeName(code) {
    const lang = this.getSupportedLanguages().find(l => l.code === code);
    return lang ? lang.nativeName : code;
  }

  // Clear cache
  clearCache() {
    this.cache.clear();
  }

  // Get cache size
  getCacheSize() {
    return this.cache.size;
  }
}

// Export for use in popup.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TranslationService;
}

