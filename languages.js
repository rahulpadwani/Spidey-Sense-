// Language translations for UI internationalization (i18n)

const languages = {
  en: {
    name: "English",
    flag: "🇬🇧",
    translations: {
      // Header
      appTitle: "Web Scanner",
      appSubtitle: "AI-Powered Page Analysis",
      
      // Buttons
      scanButton: "Scan This Page",
      researchSessions: "Research Sessions",
      settings: "Settings",
      
      // Results
      summary: "Summary",
      keyTakeaways: "Key Takeaways",
      dataVisualization: "Data Visualization",
      chatWithSpidey: "Chat with Spidey",
      
      // Metrics
      timeSaved: "Time Saved",
      complexity: "Complexity",
      readTime: "Read Time",
      
      // Export
      exportAsTxt: "Export as TXT",
      exportAsPdf: "Export as PDF",
      copyToClipboard: "Copy to Clipboard",
      
      // Translation
      translatePage: "Translate Page",
      selectLanguage: "Select Language...",
      translateButton: "Translate",
      translating: "Translating...",
      translated: "Translated",
      originalLanguage: "Original",
      showOriginal: "Show Original",
      showTranslation: "Show Translation",
      
      // Research
      currentSession: "Current Session",
      history: "History",
      knowledgeMap: "Knowledge Map",
      pagesThisSession: "Pages This Session",
      sessionDuration: "Session Duration",
      totalSessions: "Total Sessions",
      endSession: "End Session",
      exportSession: "Export Session",
      exportMap: "Export Mind Map",
      generateReport: "Generate Report",
      
      // Settings
      summaryLength: "Summary Length:",
      keyTakeawaysCount: "Key Takeaways:",
      generateCharts: "Generate charts from data",
      showMetrics: "Show reading metrics",
      interfaceLanguage: "Interface Language:",
      
      // Misc
      show: "Show",
      hide: "Hide",
      close: "Close",
      loading: "Loading...",
      error: "Error",
      noContent: "No content available"
    }
  },
  
  es: {
    name: "Español",
    flag: "🇪🇸",
    translations: {
      appTitle: "Escáner Web",
      appSubtitle: "Análisis de Página con IA",
      scanButton: "Escanear Esta Página",
      researchSessions: "Sesiones de Investigación",
      settings: "Configuración",
      summary: "Resumen",
      keyTakeaways: "Conclusiones Clave",
      dataVisualization: "Visualización de Datos",
      chatWithSpidey: "Hablar con Spidey",
      timeSaved: "Tiempo Ahorrado",
      complexity: "Complejidad",
      readTime: "Tiempo de Lectura",
      exportAsTxt: "Exportar como TXT",
      exportAsPdf: "Exportar como PDF",
      copyToClipboard: "Copiar al Portapapeles",
      translatePage: "Traducir Página",
      selectLanguage: "Seleccionar Idioma...",
      translateButton: "Traducir",
      translating: "Traduciendo...",
      translated: "Traducido",
      originalLanguage: "Original",
      showOriginal: "Mostrar Original",
      showTranslation: "Mostrar Traducción",
      currentSession: "Sesión Actual",
      history: "Historial",
      knowledgeMap: "Mapa de Conocimiento",
      pagesThisSession: "Páginas en Esta Sesión",
      sessionDuration: "Duración de la Sesión",
      totalSessions: "Sesiones Totales",
      endSession: "Finalizar Sesión",
      exportSession: "Exportar Sesión",
      exportMap: "Exportar Mapa Mental",
      generateReport: "Generar Informe",
      summaryLength: "Longitud del Resumen:",
      keyTakeawaysCount: "Conclusiones Clave:",
      generateCharts: "Generar gráficos de datos",
      showMetrics: "Mostrar métricas de lectura",
      interfaceLanguage: "Idioma de la Interfaz:",
      show: "Mostrar",
      hide: "Ocultar",
      close: "Cerrar",
      loading: "Cargando...",
      error: "Error",
      noContent: "No hay contenido disponible"
    }
  },
  
  fr: {
    name: "Français",
    flag: "🇫🇷",
    translations: {
      appTitle: "Scanner Web",
      appSubtitle: "Analyse de Page par IA",
      scanButton: "Scanner Cette Page",
      researchSessions: "Sessions de Recherche",
      settings: "Paramètres",
      summary: "Résumé",
      keyTakeaways: "Points Clés",
      dataVisualization: "Visualisation des Données",
      chatWithSpidey: "Discuter avec Spidey",
      timeSaved: "Temps Économisé",
      complexity: "Complexité",
      readTime: "Temps de Lecture",
      exportAsTxt: "Exporter en TXT",
      exportAsPdf: "Exporter en PDF",
      copyToClipboard: "Copier dans le Presse-papiers",
      translatePage: "Traduire la Page",
      selectLanguage: "Sélectionner la Langue...",
      translateButton: "Traduire",
      translating: "Traduction en cours...",
      translated: "Traduit",
      originalLanguage: "Original",
      showOriginal: "Afficher l'Original",
      showTranslation: "Afficher la Traduction",
      currentSession: "Session Actuelle",
      history: "Historique",
      knowledgeMap: "Carte de Connaissances",
      pagesThisSession: "Pages dans Cette Session",
      sessionDuration: "Durée de la Session",
      totalSessions: "Sessions Totales",
      endSession: "Terminer la Session",
      exportSession: "Exporter la Session",
      exportMap: "Exporter la Carte Mentale",
      generateReport: "Générer un Rapport",
      summaryLength: "Longueur du Résumé:",
      keyTakeawaysCount: "Points Clés:",
      generateCharts: "Générer des graphiques de données",
      showMetrics: "Afficher les métriques de lecture",
      interfaceLanguage: "Langue de l'Interface:",
      show: "Afficher",
      hide: "Masquer",
      close: "Fermer",
      loading: "Chargement...",
      error: "Erreur",
      noContent: "Aucun contenu disponible"
    }
  },
  
  de: {
    name: "Deutsch",
    flag: "🇩🇪",
    translations: {
      appTitle: "Web-Scanner",
      appSubtitle: "KI-gestützte Seitenanalyse",
      scanButton: "Diese Seite Scannen",
      researchSessions: "Forschungssitzungen",
      settings: "Einstellungen",
      summary: "Zusammenfassung",
      keyTakeaways: "Wichtigste Erkenntnisse",
      dataVisualization: "Datenvisualisierung",
      chatWithSpidey: "Mit Spidey Chatten",
      timeSaved: "Zeit Gespart",
      complexity: "Komplexität",
      readTime: "Lesezeit",
      exportAsTxt: "Als TXT Exportieren",
      exportAsPdf: "Als PDF Exportieren",
      copyToClipboard: "In Zwischenablage Kopieren",
      translatePage: "Seite Übersetzen",
      selectLanguage: "Sprache Wählen...",
      translateButton: "Übersetzen",
      translating: "Übersetze...",
      translated: "Übersetzt",
      originalLanguage: "Original",
      showOriginal: "Original Anzeigen",
      showTranslation: "Übersetzung Anzeigen",
      currentSession: "Aktuelle Sitzung",
      history: "Verlauf",
      knowledgeMap: "Wissenskarte",
      pagesThisSession: "Seiten in Dieser Sitzung",
      sessionDuration: "Sitzungsdauer",
      totalSessions: "Gesamtsitzungen",
      endSession: "Sitzung Beenden",
      exportSession: "Sitzung Exportieren",
      exportMap: "Mind Map Exportieren",
      generateReport: "Bericht Erstellen",
      summaryLength: "Zusammenfassungslänge:",
      keyTakeawaysCount: "Wichtigste Erkenntnisse:",
      generateCharts: "Diagramme aus Daten generieren",
      showMetrics: "Lesemetriken anzeigen",
      interfaceLanguage: "Oberflächensprache:",
      show: "Anzeigen",
      hide: "Ausblenden",
      close: "Schließen",
      loading: "Laden...",
      error: "Fehler",
      noContent: "Kein Inhalt verfügbar"
    }
  },
  
  zh: {
    name: "中文",
    flag: "🇨🇳",
    translations: {
      appTitle: "网页扫描器",
      appSubtitle: "AI驱动的页面分析",
      scanButton: "扫描此页面",
      researchSessions: "研究会话",
      settings: "设置",
      summary: "摘要",
      keyTakeaways: "关键要点",
      dataVisualization: "数据可视化",
      chatWithSpidey: "与Spidey聊天",
      timeSaved: "节省时间",
      complexity: "复杂度",
      readTime: "阅读时间",
      exportAsTxt: "导出为TXT",
      exportAsPdf: "导出为PDF",
      copyToClipboard: "复制到剪贴板",
      translatePage: "翻译页面",
      selectLanguage: "选择语言...",
      translateButton: "翻译",
      translating: "翻译中...",
      translated: "已翻译",
      originalLanguage: "原文",
      showOriginal: "显示原文",
      showTranslation: "显示译文",
      currentSession: "当前会话",
      history: "历史记录",
      knowledgeMap: "知识地图",
      pagesThisSession: "本会话页面",
      sessionDuration: "会话时长",
      totalSessions: "总会话数",
      endSession: "结束会话",
      exportSession: "导出会话",
      exportMap: "导出思维导图",
      generateReport: "生成报告",
      summaryLength: "摘要长度：",
      keyTakeawaysCount: "关键要点：",
      generateCharts: "从数据生成图表",
      showMetrics: "显示阅读指标",
      interfaceLanguage: "界面语言：",
      show: "显示",
      hide: "隐藏",
      close: "关闭",
      loading: "加载中...",
      error: "错误",
      noContent: "无可用内容"
    }
  }
};

// i18n class for managing translations
class I18n {
  constructor() {
    this.currentLang = 'en';
    this.loadLanguage();
  }

  async loadLanguage() {
    const data = await chrome.storage.local.get(['appLanguage']);
    this.currentLang = data.appLanguage || 'en';
  }

  async setLanguage(langCode) {
    this.currentLang = langCode;
    await chrome.storage.local.set({ appLanguage: langCode });
    this.updateUI();
  }

  t(key) {
    return languages[this.currentLang]?.translations[key] || key;
  }

  updateUI() {
    // Update all elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n');
      const translation = this.t(key);
      if (translation) {
        element.textContent = translation;
      }
    });

    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
      const key = element.getAttribute('data-i18n-placeholder');
      const translation = this.t(key);
      if (translation) {
        element.placeholder = translation;
      }
    });

    // Update titles
    document.querySelectorAll('[data-i18n-title]').forEach(element => {
      const key = element.getAttribute('data-i18n-title');
      const translation = this.t(key);
      if (translation) {
        element.title = translation;
      }
    });
  }

  getLanguages() {
    return Object.entries(languages).map(([code, lang]) => ({
      code,
      name: lang.name,
      flag: lang.flag
    }));
  }

  getCurrentLanguage() {
    return this.currentLang;
  }
}

// Export for use in popup.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = I18n;
}

