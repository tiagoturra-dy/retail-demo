FROM node:24 AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci
COPY . .
COPY res/img/ ./public/img/
COPY res/video/ ./public/video/

ARG AMPLIENCE_HUB_NAME
ARG CLARITY_PROJECT_ID
ARG GA_MEASUREMENT_ID
ARG FIREBASE_API_KEY
ARG FIREBASE_AUTH_DOMAIN
ARG FIREBASE_PROJECT_ID
ARG FIREBASE_STORAGE_BUCKET
ARG FIREBASE_MESSAGING_SENDER_ID
ARG FIREBASE_APP_ID
ARG FIREBASE_MEASUREMENT_ID
ARG FIREBASE_VAPID_KEY
ARG REACT_APP_API_URL
ARG REACT_APP_CART_API_KEY
RUN npm run client:prod

FROM node:24 AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/api ./api
COPY --from=build /app/dist ./dist
COPY --from=build /app/public ./public

EXPOSE 5000
USER node
CMD ["npm", "run", "server:prod"]