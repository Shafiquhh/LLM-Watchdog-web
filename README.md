# 🛡️ LLM Watchdog
**The Observability & Cost Tracking Layer for AI Applications.**
When you run LLM apps in production, upstream API calls can fail silently, spike in latency, or generate surprise token bills. **LLM Watchdog** intercepts your AI calls with one line of code and gives you a real-time dashboard for latency, token costs, error rates, and prompt traces.

🌐 *Website & Dashboard:* [https://llm-watchdog-web.vercel.app](https://llm-watchdog-web.vercel.app)  
📦 *npm Package:* [llm-watchdog](https://www.npmjs.com/package/llm-watchdog)
---
## ⚡ What It Does
- 📊 **Real-Time Dashboards:** Track total token spend, request volume, and error rates.
- ⏱️ **P95 / P99 Latency Monitoring:** Spot upstream API slowdowns before your users do.
- 💰 **Automated Cost Math:** Calculates exact USD cost for Google Gemini, OpenAI, Claude, DeepSeek, and Llama without any manual math.
- 🚨 **Anomaly Alerts:** Get notified when your AI features hit 429 rate limits or server errors.
- 🔍 **Trace Inspector:** View exact prompts, responses, token usage, and latency for every AI call.
---
## 🚀 How to Use It (3 Steps)
### Step 1: Get Your API Key
Sign up at [https://llm-watchdog-web.vercel.app](https://llm-watchdog-web.vercel.app) and generate an API key from the **API Keys** tab.
### Step 2: Install the SDK
npm install llm-watchdog
### Step 3: Wrap Your AI Client (1 Line of Code)
With Google Gemini:
typescript
```ruby
import { GoogleGenerativeAI } from '@google/generative-ai';
import { initMonitor } from 'llm-watchdog';
```

1. Initialize Monitor
```ruby
const monitor = initMonitor({
  apiKey: 'saas_live_YOUR_KEY',
  endpoint: 'https://llm-watchdog-web.vercel.app/api/v1/ingest',
});
```
2. Wrap your client
```ruby
const genAI = monitor.wrapGemini(new GoogleGenerativeAI(process.env.GEMINI_API_KEY!));
```
3. Make AI calls normally — telemetry streams in the background!
```ruby
const model = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });
const result = await model.generateContent('Explain black holes in 1 sentence.');
console.log(result.response.text());
With OpenAI:
typescript
import OpenAI from 'openai';
import { initMonitor } from 'llm-watchdog';
const monitor = initMonitor({
  apiKey: 'saas_live_YOUR_KEY',
  endpoint: 'https://llm-watchdog-web.vercel.app/api/v1/ingest',
});
const openai = monitor.wrapOpenAI(new OpenAI());
const response = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Hello!' }],
});
```
## 🐍 Using Python? No npm Needed!
Simply make a POST request with your prompt and tokens:
```ruby
python
import requests
requests.post(
    "https://llm-watchdog-web.vercel.app/api/v1/ingest",
    headers={"Authorization": "Bearer saas_live_YOUR_KEY"},
    json={
        "provider": "openai",
        "model": "gpt-4o",
        "promptTokens": 15,
        "completionTokens": 30,
        "latencyMs": 420,
        "status": "success",
        "promptSnippet": "Hello world",
    }
)
```
### 📄 License
MIT © LLM Watchdog
