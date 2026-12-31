import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {PrivacyModalComponent} from '@/app/shared/footer/modals/privacy-modal/privacy-modal.component';
import {RulesModalComponent} from '@/app/shared/footer/modals/rules-modal/rules-modal.component';
import {CookiesModalComponent} from '@/app/shared/footer/modals/cookies-modal/cookies-modal.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, PrivacyModalComponent, RulesModalComponent, CookiesModalComponent],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  readonly year = new Date().getFullYear();

  readonly groups = [
    { id: 'explora', title: 'Explora' },
    { id: 'legal', title: 'Legal' },
    { id: 'ayuda', title: 'Ayuda' },
  ];

  /** Solo cuenta en celular, donde los enlaces se despliegan */
  openGroup: string | null = null;

  toggle(id: string): void {
    this.openGroup = this.openGroup === id ? null : id;
  }
}
