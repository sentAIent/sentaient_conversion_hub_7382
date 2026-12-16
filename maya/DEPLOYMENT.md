# 🚀 Production Deployment Guide - Kai Maya Studio

This guide details step-by-step instructions for deploying the **Kai Maya Companion** platform to production environments.

---

## 📋 Environment Variables Checklist

Ensure the following environment variables are configured in your production environment (`.env.production` or Cloud provider secrets):

```env
# Gemini API Key for LLM Text & Multimodal WebCam Vision
GEMINI_API_KEY=your_gemini_api_key_here

# Firebase Web App Client Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

---

## 🐳 Option 1: 1-Command Docker Deployment (Recommended)

Run both the Next.js frontend (port `3000`) and Python FastAPI voice-backend (port `3002`) inside isolated production containers:

```bash
# 1. Clone your repository
git clone https://github.com/your-username/ai-avatar-studio.git
cd ai-avatar-studio

# 2. Build and launch services in background
docker-compose up -d --build

# 3. View container health logs
docker-compose logs -f
```

---

## ⚡ Option 2: PM2 Background Process Manager (VPS / Bare-Metal)

Use **PM2** on Ubuntu/Debian/macOS Linux servers to manage frontend and backend processes:

```bash
# 1. Install PM2 globally
npm install -g pm2

# 2. Install dependencies & build production Next.js bundle
npm ci
npm run build

# 3. Setup Python virtual environment for voice backend
cd voice-backend
python3 -m venv venv
venv/bin/pip install -r requirements.txt
cd ..

# 4. Start production cluster using ecosystem config
pm2 start ecosystem.config.js

# 5. Save PM2 startup configuration across server reboots
pm2 save
pm2 startup
```

---

## ☁️ Option 3: Vercel + Railway / Render Cloud Deployment

1. **Frontend (Next.js)**:
   - Deploy to **Vercel** (`vercel --prod`).
   - Add Environment Variables in Vercel Project Settings.

2. **Voice Backend (FastAPI)**:
   - Deploy `/voice-backend` directory to **Railway** or **Render**.
   - Set Build Command: `pip install -r requirements.txt`.
   - Set Start Command: `uvicorn main:app --host 0.0.0.0 --port 3002`.

---

## 🛠️ Health Scan & Verification Command

Run full TypeScript compilation check to verify production readiness:

```bash
npm run typecheck
```
