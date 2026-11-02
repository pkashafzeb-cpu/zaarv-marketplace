# ZAARV V1 — Live Cloud Deployment Guide

This guide walks you through deploying ZAARV V1 so your friend (and customers) can access it 24/7 over the public internet.

---

## Architecture Overview

- **Database**: Hosted on **Neon PostgreSQL** (Already set up & active in cloud)
- **Backend API**: Hosted on **Render** (or Railway)
- **Frontend App**: Hosted on **Vercel** (Next.js 16)

---

## Step 1: Push Code to GitHub

Your local git repository has been initialized and committed on the `main` branch with all secrets and `node_modules` safely excluded.

1. Go to [github.com/new](https://github.com/new) and create a new repository (e.g., `zaarv-marketplace`).
2. Run the following commands in your terminal:

```powershell
cd d:\ZaraV1
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/zaarv-marketplace.git
git push -u origin main
```

---

## Step 2: Deploy Backend to Render (Free & Fast)

1. Go to [dashboard.render.com](https://dashboard.render.com) and click **New +** → **Web Service**.
2. Connect your `zaarv-marketplace` GitHub repository.
3. Configure settings:
   - **Name**: `zaarv-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
4. In **Environment Variables**, add:
   - `DATABASE_URL` = `postgresql://neondb_owner:npg_I1Zm0nzPwYCs@ep-shiny-surf-b4pho75u-pooler.c-6.us-east-2.aws.neon.tech/neondb?sslmode=require&connect_timeout=30&pool_timeout=30`
   - `JWT_SECRET` = `test_jwt_secret_zaarv_platform_super_secure_phase1_verification_key_prod_test`
   - `PORT` = `5000`
   - `ALLOWED_ORIGINS` = `*` *(or update with your Vercel URL once created)*
5. Click **Create Web Service**.
6. Once deployed, copy your backend URL (e.g. `https://zaarv-backend.onrender.com`).

---

## Step 3: Deploy Frontend to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your `zaarv-marketplace` GitHub repo.
2. In the project configuration:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: Click `Edit` and select `frontend`
3. In **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL` = `https://<YOUR-RENDER-BACKEND-URL>/api/v1`
     *(Example: `https://zaarv-backend.onrender.com/api/v1`)*
4. Click **Deploy**.

---

## Step 4: Share with Your Friend!

Your live Vercel URL (e.g., `https://zaarv-marketplace.vercel.app`) is now live on the public internet!
Anyone can open this link on their smartphone, tablet, or desktop browser.
