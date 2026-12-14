# Stage 1: Build real signed Android APK
FROM eclipse-temurin:17-jdk-jammy AS apk-builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl unzip zip ca-certificates && \
    rm -rf /var/lib/apt/lists/*

ENV ANDROID_HOME=/opt/android-sdk
ENV PATH="$PATH:$ANDROID_HOME/cmdline-tools/latest/bin"

RUN mkdir -p "$ANDROID_HOME/cmdline-tools" && \
    curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdline-tools.zip && \
    unzip -q /tmp/cmdline-tools.zip -d /tmp/cmdline-extract && \
    mv /tmp/cmdline-extract/cmdline-tools "$ANDROID_HOME/cmdline-tools/latest" && \
    rm -rf /tmp/cmdline-tools.zip /tmp/cmdline-extract

RUN yes | sdkmanager --licenses > /dev/null && \
    sdkmanager "platforms;android-34" "build-tools;34.0.0"

WORKDIR /apk-src
COPY android-node/ ./
RUN sed -i 's/\r$//' build_apk.sh && chmod +x build_apk.sh && ./build_apk.sh /out/homemesh-node.apk

# Stage 2: Build React frontend (same-origin /api)
FROM node:24-alpine AS web-builder

WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
ENV VITE_API_URL=""
RUN npm run build

# Stage 3: Nginx serving UI, API proxy, and APK download
FROM nginx:1.27-alpine

COPY infrastructure/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=web-builder /app/dist /usr/share/nginx/html
COPY --from=apk-builder /out/homemesh-node.apk /usr/share/nginx/html/downloads/homemesh-node.apk

EXPOSE 80
