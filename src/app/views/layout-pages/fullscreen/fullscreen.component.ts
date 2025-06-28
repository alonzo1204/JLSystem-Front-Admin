import { Component, inject, type OnInit } from '@angular/core';
import { Store } from '@ngrx/store';
import { changesidebarsize } from '@/store/layout/layout-action';

@Component({
  selector: 'fullscreen',
  standalone: true,
  imports: [],
  templateUrl: './fullscreen.component.html',
  styles: ``
})
export class FullscreenComponent implements OnInit {
  private store = inject(Store)
  ngOnInit(): void {
    this.store.dispatch(changesidebarsize({ size: 'fullscreen' }))
  }
  title="Fullscreen"
  subTitle="Layout"
}
