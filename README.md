# 🕷️ Spidey Sense : My Research Analyst

An AI-powered research analyst that scans webpages to generate reports and insights, and tracks your research journey.

## Powered by Google AI 🤖

Spidey Sense leverages cutting-edge Google AI APIs to provide superior content analysis:

- **✨ Prompt API** - Generate dynamic user prompts with multimodal support for image and audio input
- **📝 Summarizer API** - Distill complex information into clear insights
- **✍️ Writer API** - Create original and engaging text
- **🔄 Rewriter API** - Improve content with alternative options
- **✅ Proofreader API** - Correct grammar mistakes with ease

> **Note**: Chrome's built-in AI APIs are used when available (Chrome Dev/Canary with flags enabled). Falls back to Google Gemini API or custom algorithms.

## Features

### Core Features

#### 🤖 AI-Powered Analysis (NEW in v3.0!)
**Google AI Integration** - 5 powerful APIs for superior content analysis:
- **Prompt API** - Dynamic AI prompts with multimodal support
- **Summarizer API** - AI-distilled summaries of complex content
- **Writer API** - Generate original content on demand
- **Rewriter API** - Improve and restyle existing content
- **Proofreader API** - Automatic grammar and spelling correction

**Smart Fallback System** - Chrome Built-in AI → Gemini API → Custom Algorithms

#### 📊 Research & Analysis
✨ **Smart Content Extraction** - Automatically identifies and extracts main article content
📝 **AI-Enhanced Summaries** - Generate 3-10 bullet points powered by Google AI
💡 **Intelligent Takeaways** - AI-generated key insights from content
⏱️ **Reading Metrics** - Time saved, article complexity, and read time estimates
📊 **AI-Generated Charts** - Automatic data visualization from article statistics

#### 🌐 Global Features
🌍 **Translation & Multi-Language** - Translate to 20+ languages, UI in 5 languages
💬 **Chat with Spidey** - Interactive AI assistant powered by Google AI
🗣️ **Multi-Language UI** - Complete interface in your language

#### 🧠 Research Tools
🔬 **Research Session Tracking** - Automatically tracks your research journey
🗺️ **Visual Knowledge Maps** - See how you got from Topic A → Topic Z
📚 **Session History** - Review and export past research sessions

#### 📤 Export & Sharing
💾 **Multiple Export Options** - Export as TXT, PDF, Mind Map, or copy to clipboard
📋 **Rich Reports** - Include AI insights, metrics, charts, and translations

#### ⚙️ Experience
🎨 **Modern UI** - Beautiful gradient design with smooth animations
⚙️ **Customizable Settings** - Personalize your AI experience
⚡ **Fast & Efficient** - AI-accelerated processing with smart caching
🔌 **Flexible Operation** - Works with or without internet (AI features need connection)

## Installation

### From Source (Developer Mode)

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right corner)
4. Click "Load unpacked"
5. Select the `webscanner` folder
6. The extension icon should appear in your toolbar

### Creating Icons (Optional)

The extension requires icons in three sizes: 16x16, 48x48, and 128x128 pixels. You can:

1. Create your own icons and place them in the `icons/` folder as:
   - `icon16.png`
   - `icon48.png`
   - `icon128.png`

2. Or use an online icon generator with this emoji: 📄

## Usage

### Basic Usage
1. Navigate to any web page or article you want to summarize
2. Click the Spidey Sense extension icon in your toolbar
3. Click the "🔍 Scan This Page" button
4. Wait a few seconds for AI-powered analysis to complete
5. View your AI-enhanced summary, key takeaways, and metrics

### Configuring Google AI (Optional)

**For Best Results:**

**Option 1: Chrome Built-in AI (Recommended)**
1. Use Chrome Dev or Canary (version 127+)
2. Enable AI flags:
   - Go to `chrome://flags`
   - Enable: `#optimization-guide-on-device-model`
   - Enable: `#prompt-api-for-gemini-nano`
   - Enable: `#summarization-api-for-gemini-nano`
3. Restart Chrome
4. Click "Check AI APIs Status" in settings to verify

**Option 2: Google Gemini API (Fallback)**
1. Get a free API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click Settings (⚙️) in Spidey Sense
3. Scroll to "Google AI Settings"
4. Paste your API key
5. Click "Check AI APIs Status" to verify

> **Note**: Without AI configuration, Spidey Sense uses custom algorithms (still works great!).

### Advanced Features

**Customize Settings**
- Click the ⚙️ Settings button
- Adjust summary length (Short/Medium/Long)
- Choose number of takeaways (2/3/5)
- Toggle charts and metrics display
- Select interface language (EN, ES, FR, DE, ZH)

**Translate Content**
- Scan any article
- Scroll to "Translate Page" section
- Select target language from 20+ options
- Click "Translate" button
- Toggle between original and translated views

**Chat with Spidey**
- Click "Show" on the chat section
- Ask questions about the article
- Get instant answers based on content

**View Data Visualization**
- Charts automatically appear if numerical data is found
- See statistics and percentages visualized

**Export Options**
- **Export as TXT** - Download a formatted text file
- **Export as PDF** - Beautiful PDF report with all data
- **Copy to Clipboard** - Quick copy for pasting elsewhere

## How It Works

### Content Extraction
The extension uses intelligent selectors to find the main article content, filtering out navigation, ads, and other non-essential elements.

### Summarization Algorithm
The built-in algorithm scores sentences based on:
- Position in the article (earlier = more important)
- Sentence length (medium-length preferred)
- Presence of important keywords
- Relevance to the page title

No external APIs or internet connection required!

## File Structure

```
webscanner/
├── manifest.json       # Extension configuration
├── popup.html         # Extension popup interface
├── popup.css          # Popup styling
├── popup.js           # Popup logic and interactions
├── content.js         # Content extraction script
├── background.js      # Background service worker
├── icons/             # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md          # This file
```

## Permissions

The extension requires the following permissions:

- **activeTab** - To access content of the current tab when you click scan
- **scripting** - To inject content extraction script
- **storage** - To cache the last report between popup sessions

## Limitations

- Cannot scan Chrome internal pages (chrome://, chrome-extension://)
- Works best with article-style content (news, blogs, documentation)
- Summarization quality depends on content structure
- Very short pages may not generate meaningful summaries

## Troubleshooting

### "Cannot scan Chrome internal pages"
This is a security restriction. The extension cannot access Chrome's internal pages or other extension pages.

### "No meaningful content found"
The page may not have enough text content, or the content structure is unusual. Try a different page.

### Extension not working
1. Check that the extension is enabled in `chrome://extensions/`
2. Try reloading the extension
3. Refresh the target web page
4. Check the browser console for errors

## Privacy

This extension:
- ✅ Processes all content locally in your browser
- ✅ Does not send data to external servers
- ✅ Does not track your browsing activity
- ✅ Does not require login or account creation
- ✅ Is completely free and open source

## Version History

**v3.0.0** (Current) - Spidey Sense Release 🕷️
- ✅ **Major Rebrand**: Now "Spidey Sense : My Research Analyst"
- ✅ **Google AI Integration**: 5 powerful AI APIs
  - Prompt API with multimodal support
  - Summarizer API for enhanced summaries
  - Writer API for content generation
  - Rewriter API for content improvement
  - Proofreader API for grammar correction
- ✅ Smart fallback system (Chrome AI → Gemini → Custom algorithms)
- ✅ AI-enhanced summarization
- ✅ API status checker in settings
- ✅ All previous features maintained

**v2.2.0** - Translation Release
- ✅ Webpage translation to 20+ languages
- ✅ Multi-language UI support (5 languages: EN, ES, FR, DE, ZH)
- ✅ Auto language detection
- ✅ Toggle between original and translated content
- ✅ Translation caching for instant re-viewing
- ✅ Google Translate API integration (free)
- ✅ Complete internationalization (i18n) system

**v2.1.0** - Research Tracking
- ✅ Research session tracking with auto-detection
- ✅ Visual knowledge maps showing learning paths
- ✅ Topic extraction and keyword analysis
- ✅ Session history with timeline view
- ✅ Export as mind map (Markdown) or research report (PDF)
- ✅ Real-time session stats and progress tracking
- ✅ Automatic session management (30-min timeout)
- ✅ "You spent X mins researching Y" summaries

**v2.0.0**
- ✅ PDF export functionality
- ✅ Customizable summary length
- ✅ Chat with Spidey AI assistant
- ✅ AI-generated charts from data
- ✅ Reading metrics (time saved, complexity, read time)
- ✅ Settings panel

**v1.0.0**
- Basic summarization
- TXT and JSON export
- Content extraction

## Future Enhancements

Potential features for future versions:
- [ ] Integration with ChatGPT/Claude APIs for smarter summaries
- [ ] Multiple language support
- [ ] Dark mode
- [ ] History of past summaries with search
- [ ] Batch processing of multiple tabs
- [ ] Export to Notion, Evernote, etc.
- [ ] Browser sync across devices

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension standard)
- **JavaScript**: ES6+ (async/await, modern syntax)
- **CSS**: Modern CSS with gradients and animations
- **Libraries Included**: Chart.js 4.4.0 (200KB), jsPDF 2.5.1 (356KB)
- **Total Size**: ~700KB
- **Works Offline**: All dependencies bundled

## Contributing

Feel free to fork, modify, and improve this extension! Contributions are welcome.

## License

MIT License - Feel free to use this code for any purpose.

## Support

For issues, questions, or suggestions, please create an issue in the repository.

---

Made with ❤️ for better Research Analysis experience

