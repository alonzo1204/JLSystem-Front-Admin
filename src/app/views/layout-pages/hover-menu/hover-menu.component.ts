import { changesidebarsize } from '@/store/layout/layout-action';
import { Component, inject, type OnInit } from '@angular/core';
import { Store } from '@ngrx/store';

@Component({
  selector: 'hover-menu',
  standalone: true,
  imports: [],
  templateUrl: './hover-menu.component.html',
  styles: ``
})
export class HoverMenuComponent implements OnInit {
    title="Hover Menu"
  subTitle="Layout"
  private store = inject(Store)
  ngOnInit(): void {
    this.store.dispatch(changesidebarsize({ size: 'sm-hover' }))
  }

}
