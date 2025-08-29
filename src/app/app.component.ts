import { Component, inject, ViewChild } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet, type Event,} from '@angular/router';
import { TitleService } from '@core/services/title.service';
import { NgbCollapseModule, NgbDropdownModule ,  NgbPaginationModule, NgbModalModule} from '@ng-bootstrap/ng-bootstrap';
import {
  NgProgressComponent,
  NgProgressModule,

} from 'ngx-progressbar'
import { FormsModule } from '@angular/forms';
import {CookieBannerComponent} from '@components/cookies/cookie-banner.component';
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NgProgressModule, FormsModule,NgbPaginationModule, NgbModalModule, NgbCollapseModule, CookieBannerComponent, NgbDropdownModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private titleService = inject(TitleService)

  @ViewChild(NgProgressComponent) progressBar!: NgProgressComponent

  private router = inject(Router)

  constructor() {
    this.router.events.subscribe((event: Event) => {
      this.checkRouteChange(event)
    })
  }

  ngOnInit(): void {
    this.titleService.init()
    document.body.style.overflow = ''
  }

  checkRouteChange(routerEvent: Event) {
    if (routerEvent instanceof NavigationStart) {
      this.progressBar.start()
    }
    if (
      routerEvent instanceof NavigationEnd ||
      routerEvent instanceof NavigationCancel ||
      routerEvent instanceof NavigationError
    ) {
      setTimeout(() => {
        this.progressBar.complete()
        window.scrollTo({ top: 0, behavior: 'auto' });
      }, 200)
    }
  }
}
