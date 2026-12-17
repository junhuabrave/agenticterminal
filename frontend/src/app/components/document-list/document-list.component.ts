import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ChatService } from '../../services/chat.service';
import { Document } from '../../models/chat.models';

@Component({
  selector: 'app-document-list',
  template: `
    <div class="document-list-container">
      <div class="document-header">
        <h2>Knowledge Base Documents</h2>
        <p>Manage the documents in your RAG knowledge base</p>
        <button mat-raised-button color="primary" (click)="openAddDocumentDialog()">
          <mat-icon>add</mat-icon>
          Add Document
        </button>
      </div>
      
      <div class="documents-grid" *ngIf="documents.length > 0; else noDocuments">
        <mat-card *ngFor="let document of documents" class="document-card">
          <mat-card-header>
            <mat-card-title>{{ document.title }}</mat-card-title>
            <mat-card-subtitle>
              <mat-chip-set>
                <mat-chip *ngIf="document.metadata?.category">{{ document.metadata.category }}</mat-chip>
                <mat-chip *ngIf="document.metadata?.difficulty">{{ document.metadata.difficulty }}</mat-chip>
              </mat-chip-set>
            </mat-card-subtitle>
          </mat-card-header>
          
          <mat-card-content>
            <p class="document-preview">{{ document.content.substring(0, 200) }}...</p>
            <div class="document-metadata">
              <small>Created: {{ formatDate(document.created_at) }}</small>
            </div>
          </mat-card-content>
          
          <mat-card-actions>
            <button mat-button (click)="viewDocument(document)">
              <mat-icon>visibility</mat-icon>
              View
            </button>
            <button mat-button (click)="editDocument(document)">
              <mat-icon>edit</mat-icon>
              Edit
            </button>
            <button mat-button color="warn" (click)="deleteDocument(document)">
              <mat-icon>delete</mat-icon>
              Delete
            </button>
          </mat-card-actions>
        </mat-card>
      </div>
      
      <ng-template #noDocuments>
        <div class="no-documents">
          <mat-icon>library_books</mat-icon>
          <h3>No documents found</h3>
          <p>Add some documents to build your knowledge base</p>
          <button mat-raised-button color="primary" (click)="openAddDocumentDialog()">
            <mat-icon>add</mat-icon>
            Add First Document
          </button>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .document-list-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 20px;
    }
    
    .document-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
      flex-wrap: wrap;
      gap: 16px;
    }
    
    .document-header h2 {
      margin: 0;
      color: #1976d2;
    }
    
    .document-header p {
      margin: 4px 0 0 0;
      color: #666;
    }
    
    .documents-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 20px;
    }
    
    .document-card {
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    
    .document-card mat-card-content {
      flex: 1;
    }
    
    .document-preview {
      color: #666;
      line-height: 1.5;
      margin-bottom: 16px;
    }
    
    .document-metadata {
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid #e0e0e0;
    }
    
    .document-card-actions {
      margin-top: auto;
    }
    
    .no-documents {
      text-align: center;
      padding: 60px 20px;
      color: #666;
    }
    
    .no-documents mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      margin-bottom: 16px;
      color: #ccc;
    }
    
    .no-documents h3 {
      margin: 0 0 8px 0;
      color: #333;
    }
    
    .no-documents p {
      margin: 0 0 24px 0;
    }
  `]
})
export class DocumentListComponent implements OnInit {
  documents: Document[] = [];

  constructor(
    private chatService: ChatService,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.loadDocuments();
  }

  loadDocuments() {
    this.chatService.getDocuments().subscribe({
      next: (docs) => {
        this.documents = docs;
      },
      error: (error) => {
        console.error('Error loading documents:', error);
      }
    });
  }

  openAddDocumentDialog() {
    // This would open a dialog to add a new document
    console.log('Add document dialog would open here');
  }

  viewDocument(document: Document) {
    // This would open a dialog to view the full document
    console.log('View document:', document);
  }

  editDocument(document: Document) {
    // This would open a dialog to edit the document
    console.log('Edit document:', document);
  }

  deleteDocument(document: Document) {
    if (confirm(`Are you sure you want to delete "${document.title}"?`)) {
      this.chatService.deleteDocument(document.id).subscribe({
        next: () => {
          this.loadDocuments();
        },
        error: (error) => {
          console.error('Error deleting document:', error);
        }
      });
    }
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }
}





