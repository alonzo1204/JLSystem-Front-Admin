import {Component, HostListener} from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule, NgIf, NgForOf } from '@angular/common';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterModule, CommonModule, NgIf, NgForOf, NgbCollapseModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {

  isScrolled = false;
  isCollapsed = true;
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
}
