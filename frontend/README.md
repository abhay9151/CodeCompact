# Frontend

## Setup

1. Install Node.js.
2. From this directory, run `npm install`.
3. Copy `.env.example` to `.env` and set `VITE_API_URL` to the backend origin. `VITE_PORT` controls the Vite development-server port.
4. Run `npm run dev` for local development or `npm run build` to create and type-check a production build.

## Environment variable names

| Name |
| --- |
| `VITE_API_URL` |
| `VITE_PORT` |

The app uses cookie-based authentication and sends credentials with API requests. The backend must allow the frontend origin with credentialed CORS.

For reliable Render cookie authentication, attach a custom domain you own to both services (for example, frontend `https://app.example.com` and backend `https://api.example.com`). Render's default `onrender.com` service hostnames are separate sites for browser cookie rules, so third-party cookie blocking can prevent login persistence. Set frontend `VITE_API_URL=https://api.example.com`; set backend `CLIENT_ORIGIN=https://app.example.com` and `NODE_ENV=production`. `VITE_API_URL` is embedded at build time, so redeploy the frontend after changing it. Configure each custom domain and its DNS records in Render, and wait for HTTPS to become active before testing. The backend cookie is host-only, so do not configure a cookie `Domain`.
