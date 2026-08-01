# TruthGuard - AI-Powered Fake News & Misinformation Detector 🛡️

TruthGuard is a modern, dark-themed web application designed to analyze news articles and screenshots for authenticity, sensationalism, factual credibility, and emotional manipulation in real time.

![TruthGuard Preview](https://img.shields.io/badge/Status-Active-emerald) ![Tech Stack](https://img.shields.io/badge/Stack-HTML5%20%7C%20CSS3%20%7C%20JS%20(ES6)%20%7C%20Tesseract.js-indigo)

## ✨ Features

- **Dual Input Modes**: Direct text input & screenshot upload with browser-based OCR (powered by Tesseract.js).
- **NLP Analysis Pipeline**: Detects sensationalist language patterns, clickbait phrasing, ALL-CAPS overuse, and hyperbolic punctuation.
- **Source Credibility & Attribution**: Evaluates citations, peer-reviewed journals, and institutional references vs vague anonymous social media claims.
- **Emotional Manipulation & Bias**: Analyzes sentiment intensity and fear-mongering patterns.
- **Fact-Checking Database Cross-Reference**: Cross-checks claims against known hoaxes and verified scientific facts.
- **Visual Confidence Gauge**: Animated radial score dial with color-coded status badges:
  - 🟢 **70% - 100%**: Verified Real
  - 🟡 **40% - 69%**: Uncertain / Exercise Caution
  - 🔴 **0% - 39%**: High Risk / Likely Fake
- **Sentence-Level Highlights**: Interactive annotated reader highlighting flagged sentences with tooltips.
- **Audit History**: Saved in `localStorage` for quick re-analysis.
- **Share & Export**: 1-click audit summary report copying.

## 🚀 Live Demo & Deployment

This project is a 100% static frontend web app with no backend server required. It can be deployed instantly using **GitHub Pages**.

### Deploy to GitHub Pages in 3 Steps:

1. **Create a new repository on GitHub**:
   - Go to [github.com/new](https://github.com/new) and name it `fake-news-detector`.

2. **Push your code**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of TruthGuard Fake News Detector"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/fake-news-detector.git
   git push -u origin main
   ```

3. **Enable GitHub Pages**:
   - Go to **Settings** -> **Pages** in your GitHub repository.
   - Under **Source**, select `main` branch and `/ (root)` folder.
   - Click **Save**. Your site will be published at `https://<YOUR_USERNAME>.github.io/fake-news-detector/`!

## 🛠️ Built With

- **HTML5 & Vanilla CSS3**: Dark mode glassmorphism design system.
- **JavaScript (ES6 Modules)**: Modularity without heavy build bundlers.
- **Tesseract.js**: Browser-based Optical Character Recognition (OCR).

## ⚠️ Disclaimer

TruthGuard provides automated diagnostic scores based on linguistic patterns, sensationalism heuristics, and source markers. It is intended as an educational decision-support tool. Always cross-verify breaking news with multiple primary news organizations.
