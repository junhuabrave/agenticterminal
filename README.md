# RAG Chat Application
abc
A modern web application that combines Angular frontend with FastAPI backend, using OpenAI 4o, LangChain, and Redis to provide Retrieval Augmented Generation (RAG) capabilities.
def
## Features

- 🤖 **AI-Powered Chat**: Uses OpenAI 4o for intelligent responses
- 📚 **RAG System**: Retrieval Augmented Generation with LangChain and ChromaDB
- 💾 **Redis Caching**: Fast data storage and session management
- 🎨 **Modern UI**: Angular with Material Design components
- 📄 **Document Management**: Upload and manage knowledge base documents
- 🔍 **Source Attribution**: Shows sources for AI responses
- 🐳 **Docker Support**: Easy deployment with Docker Compose

## Architecture

```
Frontend (Angular) → Backend (FastAPI) → OpenAI 4o
                           ↓
                    LangChain + ChromaDB
                           ↓
                      Redis Cache
```

## Prerequisites

- Node.js 18+ and npm
- Python 3.11+
- Docker and Docker Compose (optional)
- OpenAI API key

## Quick Start

### Option 1: Docker Compose (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd rag-chat-app
```

2. Set up environment variables:
```bash
cp backend/env_example.txt .env
# Edit .env and add your OpenAI API key
```

3. Start all services:
```bash
docker-compose up --build
```

4. Access the application:
- Frontend: http://localhost:4200
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Option 2: Manual Setup

#### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Set environment variables:
```bash
export OPENAI_API_KEY="your_openai_api_key_here"
export REDIS_URL="redis://localhost:6379"
```

5. Start Redis (if not using Docker):
```bash
redis-server
```

6. Run the backend:
```bash
uvicorn main:app --reload
```

#### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

## Usage

1. **Chat Interface**: Ask questions about the documents in the knowledge base
2. **Document Management**: View, add, edit, and delete documents
3. **Source Attribution**: See which documents were used to generate responses
4. **Session Management**: Chat history is maintained per session

## API Endpoints

- `POST /chat` - Send a message and get AI response
- `GET /chat/{session_id}` - Get chat history for a session
- `GET /documents` - Get all documents
- `POST /documents` - Add a new document
- `DELETE /documents/{id}` - Delete a document
- `GET /health` - Health check

## Dummy Data

The application comes with pre-loaded dummy data including:
- Introduction to Machine Learning
- Python Programming Basics
- Web Development with React
- Database Design Principles
- Cloud Computing Overview
- Cybersecurity Best Practices

## Configuration

### Environment Variables

- `OPENAI_API_KEY`: Your OpenAI API key (required)
- `REDIS_URL`: Redis connection URL (default: redis://localhost:6379)
- `CHROMA_PERSIST_DIRECTORY`: Directory for ChromaDB storage

### Frontend Configuration

The frontend is configured to connect to the backend at `http://localhost:8000`. You can modify this in `src/app/services/chat.service.ts`.

## Development

### Backend Development

```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development

```bash
cd frontend
npm start
```

### Running Tests

```bash
# Backend tests
cd backend
pytest

# Frontend tests
cd frontend
npm test
```

## Deployment

### Production Build

```bash
# Build frontend
cd frontend
npm run build

# Build backend
cd backend
pip install -r requirements.txt
```

### Docker Production

```bash
docker-compose -f docker-compose.prod.yml up --build
```

## Troubleshooting

### Common Issues

1. **OpenAI API Key Error**: Make sure you have a valid API key set in your environment variables
2. **Redis Connection Error**: Ensure Redis is running and accessible
3. **CORS Issues**: Check that the frontend URL is allowed in the backend CORS settings
4. **ChromaDB Issues**: Ensure the ChromaDB directory has proper permissions

### Logs

```bash
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs backend
docker-compose logs frontend
docker-compose logs redis
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue in the repository.





