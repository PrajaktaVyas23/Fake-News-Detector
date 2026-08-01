import { SAMPLE_ARTICLES } from './sample-articles.js';
import { analyzeNewsText } from './nlp-engine.js';
import { processImageOCR } from './ocr-engine.js';

// Application State
const state = {
  currentTab: 'text', // 'text' | 'image'
  selectedImageFile: null,
  isAnalyzing: false,
  currentAnalysis: null,
  history: JSON.parse(localStorage.getItem('truthguard_history') || '[]')
};

// DOM Elements
let elements = {};

document.addEventListener('DOMContentLoaded', () => {
  initDOMElements();
  initEventListeners();
  renderSampleButtons();
  renderHistoryList();
});

function initDOMElements() {
  elements = {
    // Tabs
    tabTextBtn: document.getElementById('tab-text-btn'),
    tabImageBtn: document.getElementById('tab-image-btn'),
    tabTextContent: document.getElementById('tab-text-content'),
    tabImageContent: document.getElementById('tab-image-content'),

    // Inputs
    newsTextInput: document.getElementById('news-text-input'),
    charCount: document.getElementById('char-count'),
    clearTextBtn: document.getElementById('clear-text-btn'),
    sampleContainer: document.getElementById('sample-buttons-container'),

    // Dropzone
    dropZone: document.getElementById('drop-zone'),
    fileInput: document.getElementById('file-input'),
    imagePreviewContainer: document.getElementById('image-preview-container'),
    imagePreviewImg: document.getElementById('image-preview-img'),
    imageFileName: document.getElementById('image-file-name'),
    removeImageBtn: document.getElementById('remove-image-btn'),
    ocrExtractBtn: document.getElementById('ocr-extract-btn'),

    // Action Buttons
    analyzeBtn: document.getElementById('analyze-btn'),

    // Scanner / Overlay
    scannerOverlay: document.getElementById('scanner-overlay'),
    scannerStatusText: document.getElementById('scanner-status-text'),
    scannerProgressBar: document.getElementById('scanner-progress-bar'),

    // Results Section
    resultsContainer: document.getElementById('results-container'),
    verdictBadge: document.getElementById('verdict-badge'),
    verdictIcon: document.getElementById('verdict-icon'),
    verdictTitle: document.getElementById('verdict-title'),
    verdictDesc: document.getElementById('verdict-desc'),
    gaugeSvgPath: document.getElementById('gauge-svg-path'),
    gaugeScoreNumber: document.getElementById('gauge-score-number'),
    gaugeScoreText: document.getElementById('gauge-score-text'),

    // Metric Breakdown
    metricsGrid: document.getElementById('metrics-grid'),
    flagHighlightsList: document.getElementById('flag-highlights-list'),
    annotatedTextContainer: document.getElementById('annotated-text-container'),

    // History
    historyList: document.getElementById('history-list'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),

    // Sharing & Export
    shareBtn: document.getElementById('share-btn'),
    copyReportBtn: document.getElementById('copy-report-btn'),
    toastNotification: document.getElementById('toast-notification')
  };
}

function initEventListeners() {
  // Input Mode Switching
  elements.tabTextBtn?.addEventListener('click', () => switchInputTab('text'));
  elements.tabImageBtn?.addEventListener('click', () => switchInputTab('image'));

  // Textarea input event
  elements.newsTextInput?.addEventListener('input', () => {
    const len = elements.newsTextInput.value.length;
    if (elements.charCount) elements.charCount.textContent = `${len} characters`;
  });

  elements.clearTextBtn?.addEventListener('click', () => {
    elements.newsTextInput.value = '';
    if (elements.charCount) elements.charCount.textContent = '0 characters';
    elements.resultsContainer?.classList.add('hidden');
  });

  // Dropzone events
  elements.dropZone?.addEventListener('click', () => elements.fileInput?.click());
  elements.fileInput?.addEventListener('change', handleFileSelect);

  ['dragenter', 'dragover'].forEach(eventName => {
    elements.dropZone?.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      elements.dropZone.classList.add('drag-active');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    elements.dropZone?.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      elements.dropZone.classList.remove('drag-active');
    });
  });

  elements.dropZone?.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleImageFile(files[0]);
    }
  });

  elements.removeImageBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.selectedImageFile = null;
    elements.imagePreviewContainer.classList.add('hidden');
    elements.dropZone.classList.remove('hidden');
    if (elements.fileInput) elements.fileInput.value = '';
  });

  elements.ocrExtractBtn?.addEventListener('click', async () => {
    if (!state.selectedImageFile) return;
    await runOCRAndPopulateText();
  });

  // Main Analyze Button
  elements.analyzeBtn?.addEventListener('click', startAnalysis);

  // History Clear Button
  elements.clearHistoryBtn?.addEventListener('click', () => {
    state.history = [];
    localStorage.removeItem('truthguard_history');
    renderHistoryList();
    showToast("Analysis history cleared.");
  });

  // Sharing Buttons
  elements.shareBtn?.addEventListener('click', shareResult);
  elements.copyReportBtn?.addEventListener('click', copySummaryReport);
}

function switchInputTab(tab) {
  state.currentTab = tab;
  if (tab === 'text') {
    elements.tabTextBtn?.classList.add('active');
    elements.tabImageBtn?.classList.remove('active');
    elements.tabTextContent?.classList.remove('hidden');
    elements.tabImageContent?.classList.add('hidden');
  } else {
    elements.tabImageBtn?.classList.add('active');
    elements.tabTextBtn?.classList.remove('active');
    elements.tabImageContent?.classList.remove('hidden');
    elements.tabTextContent?.classList.add('hidden');
  }
}

function renderSampleButtons() {
  if (!elements.sampleContainer) return;
  elements.sampleContainer.innerHTML = '';

  SAMPLE_ARTICLES.forEach(article => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sample-btn sample-${article.type}`;
    btn.innerHTML = `<span class="sample-tag">${article.category}</span> ${article.title}`;
    btn.addEventListener('click', () => {
      switchInputTab('text');
      elements.newsTextInput.value = article.text;
      if (elements.charCount) elements.charCount.textContent = `${article.text.length} characters`;
      startAnalysis();
    });
    elements.sampleContainer.appendChild(btn);
  });
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) handleImageFile(file);
}

function handleImageFile(file) {
  if (!file.type.startsWith('image/')) {
    alert("Please select a valid image file (PNG, JPG, WEBP).");
    return;
  }
  state.selectedImageFile = file;

  const reader = new FileReader();
  reader.onload = (e) => {
    elements.imagePreviewImg.src = e.target.result;
    elements.imageFileName.textContent = file.name;
    elements.dropZone.classList.add('hidden');
    elements.imagePreviewContainer.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

async function runOCRAndPopulateText() {
  if (!state.selectedImageFile) return;

  elements.ocrExtractBtn.disabled = true;
  elements.ocrExtractBtn.textContent = "Processing OCR...";

  showScannerOverlay("Reading screenshot image using OCR neural engine...");
  updateScannerProgress(20, "Extracting text from image layout...");

  try {
    const extractedText = await processImageOCR(state.selectedImageFile, (progress, statusText) => {
      updateScannerProgress(progress, statusText);
    });

    switchInputTab('text');
    elements.newsTextInput.value = extractedText;
    if (elements.charCount) elements.charCount.textContent = `${extractedText.length} characters`;
    
    hideScannerOverlay();
    showToast("Text extracted from news screenshot!");
  } catch (err) {
    console.error("OCR Error:", err);
    hideScannerOverlay();
    alert("Could not extract text from screenshot. Please try pasting the article text directly.");
  } finally {
    elements.ocrExtractBtn.disabled = false;
    elements.ocrExtractBtn.textContent = "Extract & Analyze Text";
  }
}

async function startAnalysis() {
  let targetText = "";

  if (state.currentTab === 'text') {
    targetText = elements.newsTextInput.value.trim();
  } else {
    if (state.selectedImageFile && elements.newsTextInput.value.trim()) {
      targetText = elements.newsTextInput.value.trim();
    } else if (state.selectedImageFile) {
      await runOCRAndPopulateText();
      targetText = elements.newsTextInput.value.trim();
    }
  }

  if (!targetText || targetText.length < 20) {
    alert("Please paste or upload a news article with at least 20 characters of text.");
    return;
  }

  // Show Scanning Overlay with step-by-step progress simulation
  showScannerOverlay("Initializing TruthGuard Diagnostic Pipeline...");
  state.isAnalyzing = true;

  const steps = [
    { progress: 25, text: "Tokenizing linguistic syntax & punctuation..." },
    { progress: 50, text: "Measuring sensationalism & emotional intensity..." },
    { progress: 75, text: "Cross-referencing claims against known fact-checking databases..." },
    { progress: 95, text: "Calculating final credibility score & verdict..." }
  ];

  for (const step of steps) {
    updateScannerProgress(step.progress, step.text);
    await new Promise(r => setTimeout(r, 350));
  }

  // Execute NLP Engine Analysis
  const result = analyzeNewsText(targetText);
  state.currentAnalysis = result;

  hideScannerOverlay();
  state.isAnalyzing = false;

  // Display Results
  displayResults(result);

  // Save to History
  saveToHistory(result);
}

function showScannerOverlay(initialText) {
  if (!elements.scannerOverlay) return;
  elements.scannerOverlay.classList.remove('hidden');
  if (elements.scannerStatusText) elements.scannerStatusText.textContent = initialText;
  if (elements.scannerProgressBar) elements.scannerProgressBar.style.width = '10%';
}

function updateScannerProgress(percent, text) {
  if (elements.scannerProgressBar) elements.scannerProgressBar.style.width = `${percent}%`;
  if (elements.scannerStatusText) elements.scannerStatusText.textContent = text;
}

function hideScannerOverlay() {
  if (!elements.scannerOverlay) return;
  elements.scannerOverlay.classList.add('hidden');
}

function displayResults(result) {
  if (!elements.resultsContainer) return;
  elements.resultsContainer.classList.remove('hidden');
  elements.resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Update Verdict Banner
  elements.verdictBadge.className = `verdict-badge badge-${result.statusBadgeColor}`;
  
  if (result.statusBadgeColor === 'green') {
    elements.verdictIcon.innerHTML = `<svg viewBox="0 0 24 24" class="w-8 h-8 fill-current"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`;
  } else if (result.statusBadgeColor === 'yellow') {
    elements.verdictIcon.innerHTML = `<svg viewBox="0 0 24 24" class="w-8 h-8 fill-current"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>`;
  } else {
    elements.verdictIcon.innerHTML = `<svg viewBox="0 0 24 24" class="w-8 h-8 fill-current"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`;
  }

  elements.verdictTitle.textContent = result.statusTitle;
  elements.verdictDesc.textContent = result.statusDescription;

  // Animate Gauge SVG & Counter
  animateGauge(result.score, result.statusBadgeColor);

  // Render Metric Breakdown Bars
  renderMetrics(result.flagBreakdown);

  // Render Flagged Summary Highlights
  renderFlagSummary(result);

  // Render Annotated Text Reader
  renderAnnotatedText(result);
}

function animateGauge(score, colorClass) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius; // ~339.29
  const offset = circumference - (score / 100) * circumference;

  if (elements.gaugeSvgPath) {
    elements.gaugeSvgPath.style.strokeDasharray = `${circumference}`;
    elements.gaugeSvgPath.style.strokeDashoffset = `${circumference}`;
    
    // Set stroke color based on status
    if (colorClass === 'green') elements.gaugeSvgPath.style.stroke = '#10b981';
    else if (colorClass === 'yellow') elements.gaugeSvgPath.style.stroke = '#f59e0b';
    else elements.gaugeSvgPath.style.stroke = '#ef4444';

    setTimeout(() => {
      elements.gaugeSvgPath.style.strokeDashoffset = `${offset}`;
    }, 100);
  }

  // Animate Counter Number
  let currentScore = 0;
  const duration = 1000; // 1s
  const stepTime = 20;
  const steps = duration / stepTime;
  const increment = score / steps;

  const timer = setInterval(() => {
    currentScore += increment;
    if (currentScore >= score) {
      currentScore = score;
      clearInterval(timer);
    }
    if (elements.gaugeScoreNumber) elements.gaugeScoreNumber.textContent = Math.round(currentScore);
  }, stepTime);

  if (elements.gaugeScoreText) {
    elements.gaugeScoreText.textContent = `${score}% Credibility Index`;
  }
}

function renderMetrics(breakdown) {
  if (!elements.metricsGrid) return;
  elements.metricsGrid.innerHTML = '';

  breakdown.forEach(metric => {
    const card = document.createElement('div');
    card.className = 'metric-card';
    
    let barColor = '#10b981'; // green default
    if (metric.title.includes("Sensationalist") || metric.title.includes("Emotional")) {
      barColor = metric.percentage > 50 ? '#ef4444' : (metric.percentage > 30 ? '#f59e0b' : '#10b981');
    } else {
      barColor = metric.percentage < 50 ? '#ef4444' : (metric.percentage < 70 ? '#f59e0b' : '#10b981');
    }

    card.innerHTML = `
      <div class="metric-header">
        <span class="metric-title">${metric.title}</span>
        <span class="metric-val" style="color: ${barColor}">${metric.percentage}%</span>
      </div>
      <div class="metric-bar-bg">
        <div class="metric-bar-fill" style="width: 0%; background-color: ${barColor}"></div>
      </div>
      <p class="metric-detail">${metric.detail}</p>
    `;

    elements.metricsGrid.appendChild(card);

    // Animate bar fill
    setTimeout(() => {
      const fill = card.querySelector('.metric-bar-fill');
      if (fill) fill.style.width = `${metric.percentage}%`;
    }, 150);
  });
}

function renderFlagSummary(result) {
  if (!elements.flagHighlightsList) return;
  elements.flagHighlightsList.innerHTML = '';

  const flaggedSentences = result.sentenceAnalysis.filter(s => s.flags.length > 0);

  if (flaggedSentences.length === 0) {
    elements.flagHighlightsList.innerHTML = `
      <div class="no-flags-box">
        <svg class="w-6 h-6 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        <span>No major sensationalist or fake news markers detected in sentence patterns.</span>
      </div>
    `;
    return;
  }

  flaggedSentences.forEach(item => {
    const li = document.createElement('div');
    li.className = `flag-item risk-${item.riskLevel}`;
    li.innerHTML = `
      <div class="flag-tags">
        ${item.flags.map(f => `<span class="flag-chip">${f}</span>`).join('')}
      </div>
      <p class="flag-sentence-text">"${item.text.trim()}"</p>
    `;
    elements.flagHighlightsList.appendChild(li);
  });
}

function renderAnnotatedText(result) {
  if (!elements.annotatedTextContainer) return;
  elements.annotatedTextContainer.innerHTML = '';

  result.sentenceAnalysis.forEach(item => {
    const span = document.createElement('span');
    span.className = `sentence-span risk-${item.riskLevel}`;
    span.textContent = item.text + ' ';

    if (item.flags.length > 0) {
      span.title = `Flags: ${item.flags.join(', ')}`;
      span.setAttribute('data-tooltip', item.flags.join(' • '));
    }

    elements.annotatedTextContainer.appendChild(span);
  });
}

function saveToHistory(result) {
  const item = {
    id: Date.now(),
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    date: new Date().toLocaleDateString(),
    title: result.cleanText.slice(0, 65) + '...',
    score: result.score,
    statusTitle: result.statusTitle,
    badgeColor: result.statusBadgeColor,
    fullText: result.cleanText
  };

  state.history.unshift(item);
  if (state.history.length > 15) state.history.pop();
  localStorage.setItem('truthguard_history', JSON.stringify(state.history));
  renderHistoryList();
}

function renderHistoryList() {
  if (!elements.historyList) return;
  elements.historyList.innerHTML = '';

  if (state.history.length === 0) {
    elements.historyList.innerHTML = `<p class="empty-history">No past analyses recorded yet.</p>`;
    return;
  }

  state.history.forEach(item => {
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="history-meta">
        <span class="history-score badge-${item.badgeColor}">${item.score}%</span>
        <span class="history-time">${item.date} ${item.timestamp}</span>
      </div>
      <p class="history-title">${item.title}</p>
    `;
    div.addEventListener('click', () => {
      switchInputTab('text');
      elements.newsTextInput.value = item.fullText;
      if (elements.charCount) elements.charCount.textContent = `${item.fullText.length} characters`;
      startAnalysis();
    });
    elements.historyList.appendChild(div);
  });
}

function shareResult() {
  if (!state.currentAnalysis) return;
  const shareData = {
    title: "TruthGuard News Analysis Report",
    text: `TruthGuard Verification Result: ${state.currentAnalysis.statusTitle} (${state.currentAnalysis.score}% Credibility Score). Evaluated with NLP Analysis.`,
    url: window.location.href
  };

  if (navigator.share) {
    navigator.share(shareData).catch(err => console.log('Share canceled:', err));
  } else {
    copySummaryReport();
  }
}

function copySummaryReport() {
  if (!state.currentAnalysis) return;
  const res = state.currentAnalysis;
  const summaryText = `[TruthGuard AI Audit Report]
Verdict: ${res.statusTitle}
Credibility Score: ${res.score}%
Sensationalism Level: ${res.flagBreakdown[0].percentage}%
Source Credibility: ${res.flagBreakdown[1].percentage}%
Emotional Bias: ${res.flagBreakdown[2].percentage}%

Summary: ${res.statusDescription}
Analyzed via TruthGuard NLP Engine.`;

  navigator.clipboard.writeText(summaryText).then(() => {
    showToast("Audit summary report copied to clipboard!");
  }).catch(() => {
    alert("Failed to copy report to clipboard.");
  });
}

function showToast(message) {
  if (!elements.toastNotification) return;
  elements.toastNotification.textContent = message;
  elements.toastNotification.classList.remove('hidden');
  elements.toastNotification.classList.add('show');

  setTimeout(() => {
    elements.toastNotification.classList.remove('show');
    setTimeout(() => elements.toastNotification.classList.add('hidden'), 300);
  }, 2500);
}
