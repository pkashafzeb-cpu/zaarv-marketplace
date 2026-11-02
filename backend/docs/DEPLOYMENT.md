# Deployment Guide

This guide outlines how to deploy the ZAARV V1 Node.js/PostgreSQL backend to a production environment.

## Prerequisites
- A Linux VPS (Ubuntu 22.04 LTS recommended) or a PaaS (Heroku, Render, AWS Elastic Beanstalk)
- A managed PostgreSQL Database (e.g., AWS RDS, Supabase, DigitalOcean Managed DB)
- Node.js v18+ installed

## Security Hardening (Must Do)
1. **HTTPS / SSL**: The backend *must* be served over HTTPS. If deploying on a VPS, use Nginx as a reverse proxy with Let's Encrypt (Certbot).
2. **CORS**: In `src/app.ts`, update the `cors()` middleware to strictly allow only your frontend domains.
3. **Secrets**: Never commit the `.env` file. Inject environment variables via your hosting provider's dashboard.

## Deployment Steps (VPS / PM2 Example)
1. Clone the repository to the server.
2. Run `npm install --production`.
3. Create the `.env` file with production credentials.
4. Generate Prisma Client: `npx prisma generate`
5. Run DB Migrations: `npx prisma migrate deploy` (Do NOT use `migrate dev` in production).
6. Build TypeScript: `npm run build`
7. Start with PM2 (Process Manager): 
   ```bash
   pm2 start dist/server.js --name zaarv-api
   pm2 save
   pm2 startup
   ```

## Webhooks
Ensure your server's firewall allows incoming HTTP(S) requests from your payment gateway's IP addresses to hit the `/api/v1/checkout/webhook` endpoint.
