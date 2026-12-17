import { Component } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  template: `
    <mat-sidenav-container class="sidebar-container">
      <mat-sidenav mode="side" opened class="sidebar">
        <mat-nav-list>
          <a mat-list-item routerLink="/chat" routerLinkActive="active">
            <mat-icon matListItemIcon>chat</mat-icon>
            <span matListItemTitle>Chat</span>
          </a>
          <a mat-list-item routerLink="/documents" routerLinkActive="active">
            <mat-icon matListItemIcon>library_books</mat-icon>
            <span matListItemTitle>Documents</span>
          </a>
          <mat-divider></mat-divider>
          <a mat-list-item (click)="exportChat()">
            <mat-icon matListItemIcon>download</mat-icon>
            <span matListItemTitle>Export Chat</span>
          </a>
          <a mat-list-item (click)="settings()">
            <mat-icon matListItemIcon>settings</mat-icon>
            <span matListItemTitle>Settings</span>
          </a>
        </mat-nav-list>
      </mat-sidenav>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidebar-container {
      height: 100%;
      width: 250px;
    }
    
    .sidebar {
      width: 250px;
      background-color: #f5f5f5;
    }
    
    .mat-mdc-list-item {
      margin: 4px 8px;
      border-radius: 8px;
    }
    
    .mat-mdc-list-item.active {
      background-color: #e3f2fd;
      color: #1976d2;
    }
    
    .mat-mdc-list-item:hover {
      background-color: #f0f0f0;
    }
  `]
})
export class SidebarComponent {
  exportChat() {
    console.log('Export chat functionality would be implemented here');
  }
  
  settings() {
    console.log('Settings functionality would be implemented here');
  }
}





