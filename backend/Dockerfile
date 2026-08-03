FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Install nest cli global
RUN npm install -g @nestjs/cli

# Expose port
EXPOSE 4000

# Jalankan dengan ts-node (tanpa build)
CMD ["npx", "ts-node", "src/main.ts"]