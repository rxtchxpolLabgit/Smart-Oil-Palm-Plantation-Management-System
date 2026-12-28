import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  // Default open on desktop, closed on small screens
  public sidebarOpen = signal<boolean>(
    typeof window !== 'undefined' ? window.innerWidth > 1024 : true
  );

  public toggleSidebar() {
    this.sidebarOpen.update(v => !v);
  }

  public closeSidebar() {
    this.sidebarOpen.set(false);
  }

  public openSidebar() {
    this.sidebarOpen.set(true);
  }
}
