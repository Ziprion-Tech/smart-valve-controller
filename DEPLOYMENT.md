# 🚀 Smart Valve Controller - Deployment Guide

This guide will help you deploy the Smart Valve Controller to the cloud for **FREE**.

## 📋 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     DEPLOYMENT ARCHITECTURE                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│   ┌──────────────────┐      ┌──────────────────┐           │
│   │   Vercel (CDN)   │ ───▶ │  Render (API)    │           │
│   │   React Frontend │      │  FastAPI Backend  │           │
│   │   Port: 443      │      │  Port: 8000       │           │
│   └──────────────────┘      └──────────────────┘           │
│          │                           │                      │
│          │                           │                      │
│          ▼                           ▼                      │
│   ┌──────────────────┐      ┌──────────────────┐           │
│   │   Vercel Edge    │      │  Render Free     │           │
│   │   Static Assets  │      │  Tier (512MB)    │           │
│   └──────────────────┘      └──────────────────┘           │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## 💰 Free Tier Limits

| Service | Free Tier | Limits |
|---------|-----------|--------|
| **Vercel** | ✅ Free | 100GB bandwidth/month, 100K function invocations |
| **Render** | ✅ Free | 512MB RAM, spins down after 15min inactivity |

## 🛠️ Prerequisites

1. **GitHub Account** - For code repository
2. **Vercel Account** - https://vercel.com (free)
3. **Render Account** - https://render.com (free)

---

## 📦 Step 1: Push Code to GitHub

```bash
cd smart-valve-controller
git init
git add .
git commit -m "Initial commit - Smart Valve Controller"
git remote add origin https://github.com/YOUR_USERNAME/smart-valve-controller.git
git push -u origin main
```

---

## 🎨 Step 2: Deploy Frontend to Vercel

### 2.1 Create Vercel Account
1. Go to https://vercel.com
2. Sign up with GitHub

### 2.2 Import Project
1. Click **"Add New Project"**
2. Select **"Import Git Repository"**
3. Select your `smart-valve-controller` repo
4. Configure:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`

### 2.3 Set Environment Variables
In Vercel Dashboard → Settings → Environment Variables:

```
VITE_API_URL = https://smart-valve-api.onrender.com
VITE_WS_URL = wss://smart-valve-api.onrender.com
```

### 2.4 Deploy
Click **"Deploy"** and wait for deployment to complete.

**Your frontend will be live at:** `https://smart-valve-controller.vercel.app`

---

## ⚙️ Step 3: Deploy Backend to Render

### 3.1 Create Render Account
1. Go to https://render.com
2. Sign up with GitHub

### 3.2 Create Web Service
1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Configure:
   - **Name:** `smart-valve-api`
   - **Runtime:** Python 3
   - **Build Command:** `cd backend && pip install -r requirements.txt`
   - **Start Command:** `cd backend && uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Plan:** Free

### 3.3 Set Environment Variables
In Render Dashboard → Environment:

```
PYTHON_VERSION = 3.11.0
DEBUG = false
APP_NAME = Smart Valve Controller
SECRET_KEY = (generate a random key)
DATABASE_URL = sqlite:///./data/scada.db
CORS_ORIGINS = ["https://smart-valve-controller.vercel.app"]
```

### 3.4 Deploy
Click **"Create Web Service"** and wait for deployment.

**Your backend will be live at:** `https://smart-valve-api.onrender.com`

---

## 🔗 Step 4: Update Frontend API URL

After getting your Render URL, update the Vercel environment variables:

1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Update:
   ```
   VITE_API_URL = https://smart-valve-api.onrender.com
   VITE_WS_URL = wss://smart-valve-api.onrender.com
   ```
3. Redeploy the frontend

---

## ✅ Step 5: Verify Deployment

### Test Frontend
Visit: `https://smart-valve-controller.vercel.app`

### Test Backend API
Visit: `https://smart-valve-api.onrender.com/api/health`

### Test Chatbot
1. Open the frontend URL
2. Click the blue chat button
3. Type `status` to test the chatbot

---

## 🐛 Troubleshooting

### Issue: Backend spins down after inactivity
**Solution:** This is normal for Render's free tier. The first request after inactivity may take 30-60 seconds.

### Issue: CORS errors
**Solution:** Ensure `CORS_ORIGINS` in Render includes your Vercel URL.

### Issue: WebSocket not connecting
**Solution:** 
- Ensure you're using `wss://` (not `ws://`) for production
- Check that the WebSocket URL is correct in environment variables

### Issue: Build fails
**Solution:** Check the build logs in Vercel/Render dashboards for specific errors.

---

## 🔄 Updating Deployments

### Frontend (Vercel)
```bash
git push origin main
# Vercel auto-deploys on push
```

### Backend (Render)
```bash
git push origin main
# Render auto-deploys on push
```

---

## 📊 Monitoring

### Vercel Analytics
- Go to Vercel Dashboard → Your Project → Analytics

### Render Logs
- Go to Render Dashboard → Your Service → Logs

---

## 💡 Tips

1. **Keep Render Service Active:** Use a service like UptimeRobot to ping your backend every 5 minutes to prevent spin-down.

2. **Use InfluxDB Cloud:** For production time-series data, consider InfluxDB Cloud's free tier.

3. **Custom Domain:** Both Vercel and Render support custom domains on free tier.

---

## 🎉 You're Live!

Your Smart Valve Controller is now deployed to the cloud!

- **Frontend:** https://smart-valve-controller.vercel.app
- **Backend API:** https://smart-valve-api.onrender.com

Enjoy your IoT SCADA system! 🚀
