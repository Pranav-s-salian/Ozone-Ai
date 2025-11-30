<p align="center">
  <img src="frontend/public/trident.png" alt="Ozone AI Logo" width="120" height="120">
</p>

<h1 align="center">🌐 Ozone AI</h1>

<p align="center">
  <strong>AI-Powered Misinformation Detection Platform</strong>
</p>

<p align="center">
  Real-time fact-checking • Image analysis • Browser extension • WhatsApp notifications
</p>

<p align="center">
  <a href="#-why-ozone-ai">Why Ozone AI</a> •
  <a href="#-features">Features</a> •
  <a href="#-how-it-works">How It Works</a> •
  <a href="#-installation">Installation</a> •
  <a href="#-browser-extension">Browser Extension</a> •
  <a href="#-api-reference">API</a>
</p>

---

## 📸 Screenshot

<p align="center">
  <img src="frontend/public/screnn.png" alt="Ozone AI Screenshot" width="100%" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.15);">
</p>

---

## 🎯 Why Ozone AI?

In today's digital age, misinformation spreads faster than ever. A single fake news article can reach millions before fact-checkers even begin their work. **Ozone AI** was built to solve this problem by putting the power of AI-driven fact-checking directly in your hands.

### The Problem
- 📱 **Information Overload**: We consume hundreds of pieces of content daily
- 🚀 **Viral Misinformation**: False information spreads 6x faster than truth on social media
- ⏰ **Time Constraints**: Manual fact-checking takes hours or days
- 🖼️ **Visual Deception**: Manipulated images and deepfakes are increasingly common
- 🎭 **Hidden Bias**: Political bias in news is often subtle and hard to detect

### Our Solution
Ozone AI provides **instant, AI-powered analysis** of any content you encounter:
- ✅ Verify claims in seconds, not hours
- ✅ Analyze text, images, URLs, and social media posts
- ✅ Detect political bias and source credibility
- ✅ Get alerts via WhatsApp for scheduled analysis
- ✅ Use our browser extension to check content without leaving the page

---

## ✨ Features

### 🔍 Multi-Modal Content Analysis

| Content Type | How It Works |
|--------------|--------------|
| **Text** | Extracts claims, verifies each against multiple sources |
| **Images** | Uses GPT-4 Vision to extract text, then analyzes content |
| **URLs** | Fetches webpage content, analyzes article text |
| **Social Posts** | Captures posts from Twitter, LinkedIn, Facebook, WhatsApp |

### 📊 Comprehensive Analysis Reports

Every analysis includes:

```
┌─────────────────────────────────────────────────────────────┐
│                    ANALYSIS REPORT                          │
├─────────────────────────────────────────────────────────────┤
│ 📈 Credibility Score: 73/100 (Medium-High)                 │
│ ⚖️  Political Bias: Center-Left                            │
│ 🔍 Claims Verified: 4/5 (80%)                              │
│ 🖼️  Deepfake Probability: <1% (Authentic)            
                    ├─────────────────────┤
                    │ • Statement Extractor│
                    │ • Fact Checker       │
                    │ • Source Analyzer    │
                    │ • Bias Detector      │
                    │ • Media Analyzer     │
                    │ • Verdict Synthesizer│
                    └─────────────────────┘
```

### Analysis Pipeline

1. **Content Ingestion**: Text, images, or URLs are processed and normalized
2. **Statement Extraction**: AI identifies factual claims that can be verified
3. **Fact Checking**: Each claim is verified against multiple sources
4. **Source Analysis**: Publisher credibility and history are evaluated
5. **Bias Detection**: Political leaning and language bias are assessed
6. **Media Analysis**: Images/videos checked for manipulation
7. **Verdict Synthesis**: All factors combined into final assessment

## 📦 Installation

### Prerequisites

- Python 3.11+
- Node.js 18+
- Neo4j Database (optional)

### Backend Setup

```bash
# Clone the repository
git clone https://github.com/yourusername/ozone-ai.git
cd ozone-ai

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
# Or using uv:
uv sync

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Start the server
python server.py
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install
# Or using yarn/bun:
yarn install
bun install

# Configure environment
cp .env.example .env
# Edit .env with your configuration

# Start development server
npm run dev
```

### Browser Extension

```bash
cd extension

# Load in Chrome:
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the extension folder
```

## 🚀 Usage

### Web Interface

1. Navigate to `http://localhost:8080`
2. Sign in with Google or email
3. Enter text, paste a URL, or upload an image
4. View real-time analysis results

### API Endpoints

```bash
# Analyze text
curl -X POST http://localhost:8000/analyze \
  -H "Content-Type: application/json" \
  -d '{"input": "Your text to analyze"}'

# Analyze with detailed report
curl -X POST http://localhost:8000/analyze/report \
  -H "Content-Type: application/json" \
  -d '{"input": "Your text or URL"}'

# Analyze image
curl -X POST http://localhost:8000/analyze/image \
  -H "Content-Type: application/json" \
  -d '{"image": "base64_encoded_image_or_url"}'
```

### WebSocket (Real-time)

```javascript
const ws = new WebSocket('ws://localhost:8000/ws/analyze');

ws.onopen = () => {
  ws.send(JSON.stringify({
    input: "Content to analyze",
    store_in_neo4j: true
  }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Step:', data.type, data.message);
};
```

## 📚 API Reference

### POST /analyze
Basic analysis endpoint returning raw results.

### POST /analyze/report
Analysis with human-readable report generation.

### POST /analyze/image
Image analysis with OCR and content extraction.

### WebSocket /ws/analyze
Real-time streaming analysis with step-by-step updates.

**Message Types:**
- `info` - General information
- `step` - Progress updates (1/6, 2/6, etc.)
- `search` - Search operations with sources
- `claim` - Individual claim verification results
- `verdict` - Final verdict
- `result` - Complete analysis result
- `error` - Error messages

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | OpenAI API key for GPT models | Yes* |
| `GOOGLE_API_KEY` | Google AI API key | Yes* |
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude | Yes* |
| `MODEL` | LLM model to use (e.g., gpt-4o) | Yes |
| `NEO4J_URI` | Neo4j database URI | No |
| `VITE_SUPABASE_URL` | Supabase project URL | Yes |
| `VITE_TWILIO_ACCOUNT_SID` | Twilio account SID | No |

*At least one LLM API key is required

## 🏗️ Architecture

```
ozone-ai/
├── Agents/                 # AI Agent modules
│   ├── factCheckerAgent.py
│   ├── sourceAnalyzerAgent.py
│   ├── politicalBiasAgent.py
│   ├── mediaAnalyzerAgent.py
│   ├── verdictSynthesizerAgent.py
│   └── reportGeneratorAgent.py
├── frontend/               # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── contexts/
│   └── public/
├── extension/              # Chrome extension
│   ├── popup.html/js
│   ├── content.js/css
│   └── background.js
├── server.py               # FastAPI backend
└── config.py               # Configuration management
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- OpenAI for GPT-4 Vision and language models
- Google for Fact Check Tools API
- Neo4j for graph database
- Supabase for authentication
- Twilio for WhatsApp integration

---

<p align="center">
  Built with ❤️ for truth and transparency
</p>
