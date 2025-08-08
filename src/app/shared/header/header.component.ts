import { Component, HostListener } from "@angular/core";
import {Router, RouterModule} from "@angular/router";
import { CommonModule } from "@angular/common";
import {
  NgbCollapseModule,
  NgbDropdownModule,
} from "@ng-bootstrap/ng-bootstrap";

@Component({
  selector: "app-header",
  standalone: true,
  imports: [RouterModule, CommonModule, NgbCollapseModule, NgbDropdownModule],
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss"],
})
export class HeaderComponent {
  isScrolled = false;
  isCollapsed = true;
  dropdownOpen = false;
  isLoggedIn = false;
  clientData: any;
  constructor(private router: Router) {}

  ngOnInit() {
    const token = localStorage.getItem('clientToken');
    if (token) {
      this.isLoggedIn = true;
      this.clientData = JSON.parse(localStorage.getItem('clientData') || '{}');
    }
  }

  @HostListener("window:scroll", [])
  onWindowScroll() {
    const nav = document.getElementById("navbar-top");
    const offset = window.pageYOffset || document.documentElement.scrollTop;

    if (offset > 50) {
      nav?.classList.add("scrolled");
      nav?.classList.remove("navbar-transparent");
    } else {
      nav?.classList.remove("scrolled");
      nav?.classList.add("navbar-transparent");
    }
  }

  onCloseButtonClick(event: Event): void {
    event.stopPropagation();
    this.isCollapsed = true;
  }

  openMenu() {
    if (!this.isCollapsed) {
      return;
    }
    this.isCollapsed = false;
  }

  toggleDropdown() {
    this.dropdownOpen = !this.dropdownOpen;
  }

  logout() {
    localStorage.removeItem('clientToken');
    localStorage.removeItem('clientData');
    this.isLoggedIn = false;
    this.router.navigate(['/home']);
  }
}
