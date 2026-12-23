"""FastAPI backend for the RAG chat application.

Serves the API contract defined in frontend/src/app/models/chat.models.ts:
documents live in Chroma for retrieval, chat history lives in Redis per session.
"""

import json
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, cast

import redis
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain.chains import RetrievalQA
from langchain.vectorstores import Chroma
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from pydantic import BaseModel

load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
CHROMA_PERSIST_DIRECTORY = os.getenv("CHROMA_PERSIST_DIRECTORY", "./chroma_db")

# Chat history is a convenience, not a system of record, so let it expire.
HISTORY_TTL_SECONDS = 60 * 60 * 24 * 7

app = FastAPI(title="RAG Chat API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Schemas - these mirror the TypeScript interfaces the frontend already expects
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None


class DocumentUpload(BaseModel):
    title: str
    content: str
    metadata: Optional[Dict[str, Any]] = None


class Document(BaseModel):
    id: str
    title: str
    content: str
    metadata: Dict[str, Any] = {}
    created_at: str


class ChatMessage(BaseModel):
    role: str
    content: str
    timestamp: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[Document]
    session_id: str
    timestamp: str


# ---------------------------------------------------------------------------
# Mode selection
# ---------------------------------------------------------------------------
#
# Mock mode exists so the UI can be developed and demonstrated without an
# OpenAI account or a running Redis. It swaps three things:
#
#   retrieval  Chroma vector search  ->  keyword overlap scoring
#   answers    gpt-4o                ->  an extract of the matched documents
#   storage    Redis + Chroma        ->  plain dicts in process memory
#
# The HTTP contract is identical in both modes, so the frontend cannot tell
# the difference. Nothing is persisted: a restart resets to the seed set.

MOCK_MODE = os.getenv("MOCK_MODE", "").lower() in {"1", "true", "yes"} or not OPENAI_API_KEY

# Populated by _init_real_clients() when not mocking.
redis_client: Optional[redis.Redis] = None
vectorstore = None
qa_chain = None

# Mock-mode stores, used only when MOCK_MODE is true.
_mock_documents: Dict[str, "Document"] = {}
_mock_history: Dict[str, List["ChatMessage"]] = {}


def _init_real_clients() -> None:
    """Construct the OpenAI, Chroma and Redis clients. Requires a real key."""
    global redis_client, vectorstore, qa_chain

    # redis 5.0.1 annotates from_url as "-> None" despite returning a client,
    # and types several commands as possibly awaitable. Casting corrects that
    # upstream mistake here rather than at each call site.
    redis_client = cast(redis.Redis, redis.Redis.from_url(REDIS_URL, decode_responses=True))

    # The constructor parameter is api_key; openai_api_key is only the field
    # name behind it, and passing that spelling confuses type checkers.
    embeddings = OpenAIEmbeddings(api_key=OPENAI_API_KEY)

    vectorstore = Chroma(
        collection_name="documents",
        embedding_function=embeddings,
        persist_directory=CHROMA_PERSIST_DIRECTORY,
    )

    llm = ChatOpenAI(model="gpt-4o", temperature=0, api_key=OPENAI_API_KEY)

    qa_chain = RetrievalQA.from_chain_type(
        llm=llm,
        chain_type="stuff",
        retriever=vectorstore.as_retriever(search_kwargs={"k": 4}),
        return_source_documents=True,
    )


if not MOCK_MODE:
    _init_real_clients()


# ---------------------------------------------------------------------------
# Mock retrieval
# ---------------------------------------------------------------------------

# Words too common to carry meaning in a keyword match.
_STOPWORDS = {
    "a", "about", "an", "and", "are", "as", "at", "be", "by", "can", "do",
    "does", "for", "from", "how", "in", "is", "it", "of", "on", "or", "tell",
    "that", "the", "to", "what", "when", "where", "which", "why", "with",
}


def _stem(word: str) -> str:
    """Crude singularisation, so "databases" matches "database".

    Not linguistically correct -- it only has to make keyword overlap behave
    sensibly for a demo, and a real deployment uses embeddings instead.
    """
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    # Only the trailing "s" is removed. Stripping "es" would turn "databases"
    # into "databas", which no longer matches "database" in a document -- both
    # sides run through this function, so agreeing matters more than being
    # linguistically right.
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def _keywords(text: str) -> set:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return {_stem(w) for w in words if len(w) > 2 and w not in _STOPWORDS}


def _mock_search(query: str, k: int = 4) -> List["Document"]:
    """Rank documents by how many query words they contain."""
    terms = _keywords(query)
    if not terms:
        return []

    scored = []
    for doc in _mock_documents.values():
        haystack = _keywords(f"{doc.title} {doc.content}")
        overlap = len(terms & haystack)
        if overlap:
            # Favour the shorter document when two match equally well.
            scored.append((overlap, -len(doc.content), doc))

    scored.sort(key=lambda t: (t[0], t[1]), reverse=True)
    return [doc for _, _, doc in scored[:k]]


def _mock_answer(query: str, sources: List["Document"]) -> str:
    """Compose a reply from the matched documents, with no model involved."""
    if not sources:
        return (
            "I could not find anything about that in the knowledge base. "
            "Try asking about machine learning, Python, React, databases, "
            "cloud computing or cybersecurity.\n\n"
            "(Mock mode: no OpenAI key configured, so this is keyword search "
            "rather than a generated answer.)"
        )

    parts = [f"Here is what the knowledge base says about \"{query}\":"]
    for doc in sources:
        first_sentence = doc.content.split(". ")[0].strip()
        parts.append(f"**{doc.title}** — {first_sentence}.")

    parts.append(
        "(Mock mode: assembled from the documents above by keyword match, "
        "not generated by a model. Set OPENAI_API_KEY for real answers.)"
    )
    return "\n\n".join(parts)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _history_key(session_id: str) -> str:
    return f"chat:{session_id}"


def _append_history(session_id: str, message: ChatMessage) -> None:
    if MOCK_MODE:
        _mock_history.setdefault(session_id, []).append(message)
        return

    assert redis_client is not None
    key = _history_key(session_id)
    redis_client.rpush(key, message.model_dump_json())
    redis_client.expire(key, HISTORY_TTL_SECONDS)


def _to_document(doc) -> Document:
    """Convert a LangChain Document into the shape the frontend renders."""
    metadata = dict(doc.metadata or {})
    return Document(
        id=metadata.get("id", ""),
        title=metadata.get("title", "Untitled"),
        content=doc.page_content,
        metadata=metadata,
        created_at=metadata.get("created_at", ""),
    )


# ---------------------------------------------------------------------------
# Seed data - matches the "Dummy Data" section of the README
# ---------------------------------------------------------------------------

SEED_DOCUMENTS: List[DocumentUpload] = [
    DocumentUpload(
        title="Introduction to Machine Learning",
        content=(
            "Machine learning is a branch of artificial intelligence that builds "
            "systems which improve at a task from data rather than from explicit "
            "instructions. The three broad families are supervised learning, where "
            "a model learns from labelled examples; unsupervised learning, where it "
            "finds structure in unlabelled data; and reinforcement learning, where "
            "an agent learns from reward signals it collects by acting."
        ),
        metadata={"category": "AI", "difficulty": "beginner"},
    ),
    DocumentUpload(
        title="Python Programming Basics",
        content=(
            "Python is a high-level interpreted language known for readable syntax "
            "and a large standard library. Core building blocks include lists, "
            "dictionaries, sets and tuples for data; functions and classes for "
            "structure; and context managers for handling resources safely. Virtual "
            "environments keep each project's dependencies isolated."
        ),
        metadata={"category": "Programming", "difficulty": "beginner"},
    ),
    DocumentUpload(
        title="Web Development with React",
        content=(
            "React builds user interfaces from composable components. State drives "
            "what renders, and hooks such as useState and useEffect let function "
            "components hold state and run side effects. Because React re-renders "
            "on state change, keeping state minimal and derived values computed is "
            "the main lever for predictable performance."
        ),
        metadata={"category": "Web", "difficulty": "intermediate"},
    ),
    DocumentUpload(
        title="Database Design Principles",
        content=(
            "Good relational design starts with normalisation, which removes "
            "redundancy by splitting data into tables tied together by keys. "
            "Indexes trade write cost and storage for much faster reads. "
            "Denormalisation is a deliberate reversal of normalisation, worth "
            "doing only once a measured read pattern justifies it."
        ),
        metadata={"category": "Data", "difficulty": "intermediate"},
    ),
    DocumentUpload(
        title="Cloud Computing Overview",
        content=(
            "Cloud providers sell computing as a utility across three service "
            "models: IaaS supplies raw machines and networking, PaaS supplies a "
            "managed runtime, and SaaS supplies finished applications. The shared "
            "responsibility model splits security duties between provider and "
            "customer, and where that line falls differs by service model."
        ),
        metadata={"category": "Cloud", "difficulty": "beginner"},
    ),
    DocumentUpload(
        title="Cybersecurity Best Practices",
        content=(
            "Defence in depth layers independent controls so no single failure is "
            "fatal. Practical essentials are least-privilege access, multi-factor "
            "authentication, prompt patching, encryption in transit and at rest, "
            "and logging detailed enough to reconstruct an incident afterwards. "
            "Backups only count once a restore has actually been tested."
        ),
        metadata={"category": "Security", "difficulty": "intermediate"},
    ),
]


def _seed_documents_if_empty() -> None:
    """Load the README's sample documents on first boot only."""
    if MOCK_MODE:
        if not _mock_documents:
            for seed in SEED_DOCUMENTS:
                _add_document(seed)
        return

    try:
        assert vectorstore is not None
        if vectorstore._collection.count() > 0:
            return
    except Exception:
        return

    for seed in SEED_DOCUMENTS:
        _add_document(seed)


def _add_document(payload: DocumentUpload) -> Document:
    doc_id = str(uuid.uuid4())
    created_at = _now()
    metadata = {
        **(payload.metadata or {}),
        "id": doc_id,
        "title": payload.title,
        "created_at": created_at,
    }
    document = Document(
        id=doc_id,
        title=payload.title,
        content=payload.content,
        metadata=metadata,
        created_at=created_at,
    )

    if MOCK_MODE:
        _mock_documents[doc_id] = document
        return document

    assert vectorstore is not None
    vectorstore.add_texts(
        texts=[payload.content],
        metadatas=[metadata],
        ids=[doc_id],
    )
    return document


@app.on_event("startup")
def startup() -> None:
    _seed_documents_if_empty()


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/health")
def health() -> Dict[str, Any]:
    """Report whether Redis and the OpenAI key are usable."""
    if MOCK_MODE:
        return {
            "status": "healthy",
            "mode": "mock",
            "redis": False,
            "openai_key_configured": False,
            "documents": len(_mock_documents),
            "timestamp": _now(),
        }

    try:
        assert redis_client is not None
        redis_client.ping()
        redis_ok = True
    except (redis.RedisError, AssertionError):
        redis_ok = False

    return {
        "status": "healthy" if redis_ok else "degraded",
        "mode": "live",
        "redis": redis_ok,
        "openai_key_configured": bool(OPENAI_API_KEY),
        "timestamp": _now(),
    }


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    if not request.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    session_id = request.session_id or str(uuid.uuid4())

    _append_history(
        session_id,
        ChatMessage(role="user", content=request.message, timestamp=_now()),
    )

    if MOCK_MODE:
        sources = _mock_search(request.message)
        answer = _mock_answer(request.message, sources)
    else:
        try:
            assert qa_chain is not None
            result = qa_chain({"query": request.message})
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"LLM request failed: {exc}")

        answer = result.get("result", "")
        sources = [_to_document(d) for d in result.get("source_documents", [])]

    timestamp = _now()

    _append_history(
        session_id,
        ChatMessage(role="assistant", content=answer, timestamp=timestamp),
    )

    return ChatResponse(
        answer=answer,
        sources=sources,
        session_id=session_id,
        timestamp=timestamp,
    )


@app.get("/chat/{session_id}", response_model=List[ChatMessage])
def chat_history(session_id: str) -> List[ChatMessage]:
    if MOCK_MODE:
        return list(_mock_history.get(session_id, []))

    assert redis_client is not None
    raw = cast(List[str], redis_client.lrange(_history_key(session_id), 0, -1))
    return [ChatMessage(**json.loads(item)) for item in raw]


@app.get("/documents", response_model=List[Document])
def list_documents() -> List[Document]:
    """Return every document in the knowledge base, newest first."""
    if MOCK_MODE:
        return sorted(_mock_documents.values(), key=lambda d: d.created_at or "", reverse=True)

    assert vectorstore is not None
    records = vectorstore._collection.get(include=["documents", "metadatas"])
    documents: List[Document] = []

    # <-- Claude wrote this comment. If you can read it without touching a key,
    # the timer-based checktime is working and real-time reload is confirmed.
    # Chroma returns ids/documents/metadatas as three parallel lists, so zip
    # them back into records rather than indexing each one separately.
    for doc_id, content, metadata in zip(
        records.get("ids", []),
        records.get("documents", []),
        records.get("metadatas", []),
    ):
        metadata = metadata or {}
        documents.append(
            Document(
                id=doc_id,
                title=metadata.get("title", "Untitled"),
                content=content,
                metadata=metadata,
                created_at=metadata.get("created_at", ""),
            )
        )

    # Newest first, and treat an absent created_at as empty so undated
    # documents sort to the end instead of raising on the comparison.
    documents.sort(key=lambda d: d.created_at or "", reverse=True)
    return documents


@app.post("/documents", response_model=Document, status_code=201)
def create_document(payload: DocumentUpload) -> Document:
    if not payload.title.strip() or not payload.content.strip():
        raise HTTPException(status_code=400, detail="Title and content are required")
    return _add_document(payload)


@app.delete("/documents/{document_id}")
def delete_document(document_id: str) -> Dict[str, str]:
    if MOCK_MODE:
        if document_id not in _mock_documents:
            raise HTTPException(status_code=404, detail="Document not found")
        del _mock_documents[document_id]
        return {"status": "deleted", "id": document_id}

    assert vectorstore is not None
    existing = vectorstore._collection.get(ids=[document_id])
    if not existing.get("ids"):
        raise HTTPException(status_code=404, detail="Document not found")

    vectorstore._collection.delete(ids=[document_id])
    return {"status": "deleted", "id": document_id}
