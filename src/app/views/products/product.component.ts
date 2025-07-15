import { Component, OnInit, OnDestroy, ViewEncapsulation } from '@angular/core';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { FooterComponent } from '@/app/shared/footer/footer.component';
import { HeaderComponent } from '@/app/shared/header/header.component';

@Component({
  selector: 'app-product',
  templateUrl: './product.component.html',
  styleUrls: ['../../../styles-landing.scss'],
  encapsulation: ViewEncapsulation.None,
  standalone: true,
  imports: [NgbCollapseModule, FooterComponent, HeaderComponent],
})
export class ProductComponent implements OnInit, OnDestroy {
  ngOnInit() {}
  ngOnDestroy() {}
}
