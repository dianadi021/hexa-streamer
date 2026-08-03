FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy semua file
COPY . .

# Install dependencies
RUN npm install

# Build aplikasi
RUN npm run build

# Expose port
EXPOSE 3000

# Start aplikasi
CMD ["npm", "start"]