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

For separate Render services, set `VITE_API_URL` to the deployed backend origin (for example, `https://your-api.onrender.com`) and set the backend's `CLIENT_ORIGIN` to this frontend's exact HTTPS origin. The backend must run with `NODE_ENV=production` for secure cross-site auth cookies. Some browsers block third-party cookies on separate `onrender.com` domains; use frontend and API subdomains of one custom domain or same-origin API proxying when those browsers must be supported.
