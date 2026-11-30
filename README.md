# Retail Demo

A premium e-commerce experience built with React, featuring a mega menu, category browsing, product search, a shopping cart, and an AI-powered "Shopping Muse" assistant (Dynamic Yield integration).

## Tech Stack

- React 19 + React Router
- Webpack (build/dev server, see [webpack.config.cjs](webpack.config.cjs))
- Express API server ([api/index.js](api/index.js))
- Dynamic Yield (`dc-delivery-sdk-js`), ContentStack, Firebase, GROQ SDK, Google Analytics, Microsoft Clarity

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Copy [.env.example](.env.example) to `.env` and fill in the required credentials (DY, ContentStack, Firebase, GROQ, Amplience, etc.)
3. Run the app (client + API server concurrently):
   `npm run dev`

## Docker

Build and run the application:

```bash
docker build -t retail-demo .
docker run --env-file .env -p 5000:5000 retail-demo
```

The image copies `res/img` and `res/video` into `public/img` and `public/video` before the production build. These assets are also included in `dist`. Local images are served before the image proxy; missing images still use the proxy. The image directory is large, so builds require extra time and disk space.

Pass browser configuration, such as `FIREBASE_PROJECT_ID`, `AMPLIENCE_HUB_NAME`, and `GA_MEASUREMENT_ID`, using `docker build --build-arg NAME=value`. The Dockerfile lists the supported browser build arguments. These values are embedded in the client bundle and are public. Pass server credentials at runtime with `--env-file` or your deployment platform's secret manager; do not pass them as build arguments. See [.env.example](.env.example) for integration configuration.

The server listens on port 5000 by default; set `PORT` and adjust the published port if needed. Production cart WebSockets use the browser's host by default. Set the `REACT_APP_API_URL` build argument only for a separate WebSocket host, and configure any reverse proxy to forward WebSocket upgrades.

Carts and WebSocket subscriptions are stored in memory. Restarting the container loses them, and multiple replicas do not share them. Use shared storage and messaging before relying on persistence or multiple replicas.

## Scripts

- `npm run dev` – run the API server and the webpack dev server together
- `npm run server` – run only the Express API server
- `npm run client` – run only the webpack dev server
- `npm run server:prod` – start Express and serve the built client; set `NODE_ENV=production` in the environment
- `npm run client:prod` – build the production client
- `npm run build` – production build to `dist/`
- `npm run preview` – serve the production build locally
- `npm run deploy` – build and publish to GitHub Pages

## Documentation

- [CART_API.md](CART_API.md) – cart management API for Shopping Muse integration
- [MUSE_V2_GUIDE.md](MUSE_V2_GUIDE.md) – Shopping Muse V1/V2 configuration
- [EXPOSED_FUNCTIONS.md](EXPOSED_FUNCTIONS.md) – window-exposed functions for external integrations
