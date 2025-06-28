import { changesidebarsize } from '@/store/layout/layout-action';
import { Component, inject, type OnInit } from '@angular/core';
import { Store } from '@ngrx/store';


@Component({
  selector: 'full-view',
  standalone: true,
  imports: [],
  templateUrl: './full-view.component.html',
  styles: ``
})
export class FullViewComponent implements OnInit {
  private store = inject(Store)
    title="Full"
  subTitle="Layout"
  ngOnInit(): void {
    this.store.dispatch(changesidebarsize({ size: 'full' }))
  }

}
