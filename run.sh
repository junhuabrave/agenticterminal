#!/bin/bash

# RAG Chat App Startup Script

echo "🚀 Starting RAG Chat Application..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp backend/env_example.txt .env
    echo "⚠️  Please edit .env file and add your OpenAI API key before running again."
    echo "   You can get an API key from: https://platform.openai.com/api-keys"
    exit 1
fi

# Check if OpenAI API key is set
if ! grep -q "OPENAI_API_KEY=sk-" .env; then
    echo "⚠️  Please set your OpenAI API key in the .env file"
    echo "   Edit .env and replace 'your_openai_api_key_here' with your actual API key"
    exit 1
fi

echo "✅ Environment configuration looks good!"

# Start the application
echo "🐳 Starting services with Docker Compose..."
docker-compose up --build

echo "🎉 Application started!"
echo "   Frontend: http://localhost:4200"
echo "   Backend API: http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"





