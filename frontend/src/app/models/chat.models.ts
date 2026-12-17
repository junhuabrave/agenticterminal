export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatResponse {
  answer: string;
  sources: Document[];
  session_id: string;
  timestamp: string;
}

export interface Document {
  id: string;
  title: string;
  content: string;
  metadata: any;
  created_at: string;
}

export interface DocumentUpload {
  title: string;
  content: string;
  metadata?: any;
}





