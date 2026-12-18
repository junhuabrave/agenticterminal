import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { ChatMessage, ChatResponse } from '../../models/chat.models';

@Component({
  selector: 'app-chat',
  template: `
    <div class="chat-container">
      <div class="chat-header">
        <h2>RAG Chat Assistant</h2>
        <p>Ask questions about the documents in our knowledge base</p>
      </div>
      
      <div class="chat-messages" #messagesContainer>
        <div *ngFor="let message of messages" class="message" [ngClass]="message.role">
          <div class="message-content">
            <div class="message-header">
              <mat-icon>{{ message.role === 'user' ? 'person' : 'smart_toy' }}</mat-icon>
              <span class="role">{{ message.role === 'user' ? 'You' : 'Assistant' }}</span>
              <span class="timestamp">{{ formatTimestamp(message.timestamp) }}</span>
            </div>
            <div class="message-text" [innerHTML]="formatMessage(message.content)"></div>
            
            <!-- Show sources for assistant messages -->
            <div *ngIf="message.role === 'assistant' && getSourcesForMessage(message)" class="sources">
              <mat-expansion-panel>
                <mat-expansion-panel-header>
                  <mat-panel-title>
                    <mat-icon>source</mat-icon>
                    Sources ({{ getSourcesForMessage(message)?.length || 0 }})
                  </mat-panel-title>
                </mat-expansion-panel-header>
                <div *ngFor="let source of getSourcesForMessage(message)" class="source-item">
                  <h4>{{ source.title }}</h4>
                  <p>{{ source.content.substring(0, 200) }}...</p>
                  <div class="source-metadata">
                    <mat-chip-set>
                      <mat-chip *ngIf="source.metadata?.category">{{ source.metadata.category }}</mat-chip>
                      <mat-chip *ngIf="source.metadata?.difficulty">{{ source.metadata.difficulty }}</mat-chip>
                    </mat-chip-set>
                  </div>
                </div>
              </mat-expansion-panel>
            </div>
          </div>
        </div>
        
        <!-- Loading indicator -->
        <div *ngIf="isLoading" class="message assistant">
          <div class="message-content">
            <div class="message-header">
              <mat-icon>smart_toy</mat-icon>
              <span class="role">Assistant</span>
            </div>
            <div class="loading">
              <mat-spinner diameter="20"></mat-spinner>
              <span>Thinking...</span>
            </div>
          </div>
        </div>
      </div>
      
      <div class="chat-input">
        <form (ngSubmit)="sendMessage()" class="input-form">
          <mat-form-field appearance="outline" class="message-input">
            <mat-label>Type your message...</mat-label>
            <textarea
              matInput
              [formControl]="messageControl"
              placeholder="Ask a question about the documents..."
              rows="2"
              (keydown.enter)="onEnterKey($event)"
            ></textarea>
          </mat-form-field>
          <button
            mat-fab
            color="primary"
            type="submit"
            [disabled]="messageControl.invalid || isLoading"
            class="send-button"
          >
            <mat-icon>send</mat-icon>
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .chat-container {
      display: flex;
      flex-direction: column;
      height: calc(100vh - 64px);
      max-width: 1200px;
      margin: 0 auto;
    }
    
    .chat-header {
      padding: 20px;
      text-align: center;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .chat-header h2 {
      margin: 0 0 8px 0;
      color: #1976d2;
    }
    
    .chat-header p {
      margin: 0;
      color: #666;
    }
    
    .chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    
    .message {
      display: flex;
      margin-bottom: 16px;
    }
    
    .message.user {
      justify-content: flex-end;
    }
    
    .message.assistant {
      justify-content: flex-start;
    }
    
    .message-content {
      max-width: 70%;
      padding: 12px 16px;
      border-radius: 18px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .message.user .message-content {
      background-color: #1976d2;
      color: white;
    }
    
    .message.assistant .message-content {
      background-color: #f5f5f5;
      color: #333;
    }

    .message.assistant .message-text {
      font-weight: 600;
    }
    
    .message-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      font-size: 0.9rem;
      opacity: 0.8;
    }
    
    .message-text {
      line-height: 1.5;
    }
    
    .timestamp {
      margin-left: auto;
      font-size: 0.8rem;
    }
    
    .sources {
      margin-top: 12px;
    }
    
    .source-item {
      padding: 8px;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      margin: 8px 0;
    }
    
    .source-item h4 {
      margin: 0 0 8px 0;
      color: #1976d2;
    }
    
    .source-item p {
      margin: 0 0 8px 0;
      color: #666;
    }
    
    .source-metadata {
      margin-top: 8px;
    }
    
    .loading {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .chat-input {
      padding: 20px;
      border-top: 1px solid #e0e0e0;
      background-color: #fafafa;
    }
    
    .input-form {
      display: flex;
      gap: 12px;
      align-items: flex-end;
    }
    
    .message-input {
      flex: 1;
    }
    
    .send-button {
      margin-bottom: 8px;
    }
  `]
})
export class ChatComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;
  
  messages: ChatMessage[] = [];
  messageControl = new FormControl('', [Validators.required]);
  isLoading = false;
  currentSessionId: string | null = null;
  messageSources: Map<string, any[]> = new Map();

  constructor(private chatService: ChatService) {}

  ngOnInit() {
    this.loadInitialMessage();
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  loadInitialMessage() {
    this.messages.push({
      role: 'assistant',
      content: 'Hello! I\'m your RAG-powered assistant. I can help you find information from our knowledge base. What would you like to know?',
      timestamp: new Date().toISOString()
    });
  }

  sendMessage() {
    if (this.messageControl.invalid || this.isLoading) return;

    const message = this.messageControl.value!.trim();
    this.messageControl.setValue('');
    
    // Add user message
    this.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    });

    this.isLoading = true;

    this.chatService.sendMessage(message, this.currentSessionId || undefined).subscribe({
      next: (response: ChatResponse) => {
        this.currentSessionId = response.session_id;
        
        // Add assistant response
        this.messages.push({
          role: 'assistant',
          content: response.answer,
          timestamp: response.timestamp
        });

        // Store sources for this message
        if (response.sources && response.sources.length > 0) {
          this.messageSources.set(response.timestamp, response.sources);
        }

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error sending message:', error);
        this.messages.push({
          role: 'assistant',
          content: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date().toISOString()
        });
        this.isLoading = false;
      }
    });
  }

  // Angular types $event from the (keydown.enter) pseudo-event as a plain
  // Event, so narrow it here rather than declaring KeyboardEvent up front.
  onEnterKey(event: Event) {
    const keyEvent = event as KeyboardEvent;
    if (!keyEvent.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  getSourcesForMessage(message: ChatMessage): any[] | null {
    return this.messageSources.get(message.timestamp) || null;
  }

  formatMessage(content: string): string {
    // Simple formatting for better display
    return content
      .replace(/\n/g, '<br>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>');
  }

  formatTimestamp(timestamp: string): string {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  }

  scrollToBottom() {
    try {
      this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {
      // Ignore scroll errors
    }
  }
}





