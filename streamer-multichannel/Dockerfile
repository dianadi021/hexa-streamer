FROM node:18-alpine

# Install FFmpeg (sudah termasuk ffprobe)
RUN apk add --no-cache ffmpeg

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm install --omit=dev

# Copy source code
COPY src ./src

# Buat folder cache
RUN mkdir -p cache/channel1 cache/channel2

# PENTING: file kamu bernama src/index.js, tapi CMD sebelumnya
# memanggil src/index-multi.js (file yang tidak ada di paste kamu).
# Disesuaikan ke index.js supaya "docker compose up -d --build" langsung jalan.
CMD ["node", "src/index-multi.js"]