# ---- Build the SPA ----
# If your Pi is 32-bit and this fails, switch to: node:20-bullseye-slim
FROM node:26.12.1-alpine AS build
WORKDIR /app
COPY frontend/package*.json frontend/.npmrc ./
RUN npm ci
COPY frontend/. .
# For Vite/React this creates "dist/"
ARG VITE_S3_IMAGE_ORIGIN
ENV VITE_S3_IMAGE_ORIGIN=${VITE_S3_IMAGE_ORIGIN}

RUN test -n "$VITE_S3_IMAGE_ORIGIN" && npm run build

# ---- Serve with Nginx ----
FROM nginx:1.30.7-alpine
# Copy our Nginx config
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
# Copy built assets
COPY --from=build /app/dist /usr/share/nginx/html

# Optional: smaller image, enable gzip module already in nginx-alpine
EXPOSE 80
# exposing in dockerfile is "documentation", the true port mapping is done in docker compose file
CMD ["nginx", "-g", "daemon off;"]
