import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {TermsModalComponent} from '@/app/shared/footer/modals/terms-modal/terms-modal.component';
import {PrivacyModalComponent} from '@/app/shared/footer/modals/privacy-modal/privacy-modal.component';
import {RulesModalComponent} from '@/app/shared/footer/modals/rules-modal/rules-modal.component';
import {CookiesModalComponent} from '@/app/shared/footer/modals/cookies-modal/cookies-modal.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, TermsModalComponent, PrivacyModalComponent, RulesModalComponent, CookiesModalComponent],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  readonly year = new Date().getFullYear();
}
