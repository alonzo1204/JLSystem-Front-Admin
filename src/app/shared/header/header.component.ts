import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NgbCollapseModule, NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';

type ClientData = {
  id?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  imageUrl?: string;
  [k: string]: any;
};

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule, CommonModule, NgbCollapseModule, NgbDropdownModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent implements OnInit, OnDestroy {
  isScrolled = false;
  isCollapsed = true;
  dropdownOpen = false;

  isLoggedIn = false;
  clientData: ClientData = {};

  userDropdownOpen = false;

  ngOnInit(): void {
    this.syncAuthState();
    // Actualiza si otro tab hace login/logout
    window.addEventListener('storage', this.onStorage);
    // Ajusta estado de navbar al entrar
    this.onWindowScroll();
  }

  ngOnDestroy(): void {
    window.removeEventListener('storage', this.onStorage);
  }

  private onStorage = (e: StorageEvent) => {
    if (!e.key || ['token', 'role', 'clientData'].includes(e.key)) {
      this.syncAuthState();
    }
  };

  private syncAuthState(): void {
    // token unificado + compatibilidad con clientToken viejo
    const token = localStorage.getItem('token') || localStorage.getItem('clientToken');
    const role = (localStorage.getItem('role') || '').toLowerCase();

    this.isLoggedIn = !!token && (role === 'client' || role === 'admin');

    try {
      this.clientData = JSON.parse(localStorage.getItem('clientData') || '{}') || {};
    } catch {
      this.clientData = {};
    }
  }

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    const nav = document.getElementById('navbar-top');
    const offset = window.pageYOffset || document.documentElement.scrollTop;

    if (offset > 50) {
      nav?.classList.add('scrolled');
      nav?.classList.remove('navbar-transparent');
    } else {
      nav?.classList.remove('scrolled');
      nav?.classList.add('navbar-transparent');
    }
  }

  onCloseButtonClick(event: Event): void {
    event.stopPropagation();
    this.isCollapsed = true;
  }

  openMenu(): void {
    if (!this.isCollapsed) return;
    this.isCollapsed = false;
  }

  toggleDropdown(): void {
    this.dropdownOpen = !this.dropdownOpen;
  }

  logout(): void {
    // limpia sesión unificada
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('clientData');
    // compat viejo
    localStorage.removeItem('clientToken');

    this.isLoggedIn = false;
    this.clientData = {};
    this.isCollapsed = true;

    this.router.navigate(['/home']);
  }

  get firstNameOnly(): string {
    return (this.clientData.firstName || '').split(' ')[0] || '';
  }

  get lastNameOnly(): string {
    return (this.clientData.lastName || '').split(' ')[0] || '';
  }
  
  constructor(private router: Router) {}
}
