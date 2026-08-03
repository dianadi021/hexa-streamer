#!/bin/bash

echo "🚀 Deploying StreamHub..."

# Create necessary directories
mkdir -p deploy/ssl

# Generate SSL certificates (for production)
if [ ! -f deploy/ssl/cert.pem ]; then
    echo "📜 Generating SSL certificates..."
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout deploy/ssl/key.pem \
        -out deploy/ssl/cert.pem \
        -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"
fi

# Build and start containers
echo "🐳 Building and starting containers..."
docker-compose up -d --build

# Wait for database
echo "⏳ Waiting for database..."
sleep 10

# Run migrations (if using)
# docker-compose exec backend npm run migration:run

echo "✅ Deployment complete!"
echo "📍 Frontend: http://localhost:3000"
echo "📍 Backend API: http://localhost:4000"
echo ""
echo "📝 Next steps:"
echo "1. Update YouTube OAuth credentials in .env"
echo "2. Set JWT_SECRET in .env"
echo "3. Configure SSL for production"