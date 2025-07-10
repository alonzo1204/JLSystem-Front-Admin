import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {TermsModalComponent} from '@/app/shared/footer/modals/terms-modal/terms-modal.component';
import {PrivacyModalComponent} from '@/app/shared/footer/modals/privacy-modal/privacy-modal.component';
import {RulesModalComponent} from '@/app/shared/footer/modals/rules-modal/rules-modal.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, TermsModalComponent, PrivacyModalComponent, RulesModalComponent],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent {
  constructor(private modalService: NgbModal) {}


}
