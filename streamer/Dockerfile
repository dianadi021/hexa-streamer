FROM node:18-alpine

# Install FFmpeg
RUN apk add --no-cache ffmpeg

WORKDIR /app

# Copy semua file
COPY . .

# Install dependencies
RUN npm install

EXPOSE 3001

# Jalankan langsung
CMD ["node", "src/index.js"]