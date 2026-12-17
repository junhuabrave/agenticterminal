import { Component } from '@angular/core';

@Component({
  selector: 'app-header',
  template: `
    <mat-toolbar color="primary" class="header">
      <div class="header-content">
        <div class="logo">
          <mat-icon>chat</mat-icon>
          <span>RAG Chat</span>
        </div>
        <div class="nav-actions">
          <button mat-icon-button [matMenuTriggerFor]="menu">
            <mat-icon>more_vert</mat-icon>
          </button>
          <mat-menu #menu="matMenu">
            <button mat-menu-item routerLink="/chat">
              <mat-icon>chat</mat-icon>
              <span>Chat</span>
            </button>
            <button mat-menu-item routerLink="/documents">
              <mat-icon>library_books</mat-icon>
              <span>Documents</span>
            </button>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="clearChat()">
              <mat-icon>clear_all</mat-icon>
              <span>Clear Chat</span>
            </button>
          </mat-menu>
        </div>
      </div>
    </mat-toolbar>
  `,
  styles: [`
    .header {
      position: sticky;
      top: 0;
      z-index: 1000;
    }
    
    .header-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 100%;
    }
    
    .logo {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1.2rem;
      font-weight: 500;
    }
    
    .nav-actions {
      display: flex;
      align-items: center;
    }
  `]
})
export class HeaderComponent {
  clearChat() {
    // This would be implemented to clear the current chat session
    console.log('Clear chat functionality would be implemented here');
  }
}





