import { Component, inject, type OnInit } from '@angular/core';
import { Store } from '@ngrx/store';
import { changemode } from '@/store/layout/layout-action';

@Component({
  selector: 'detached',
  standalone: true,
  imports: [],
  templateUrl: './detached.component.html',
  styles: ``
})
export class DetachedComponent implements OnInit {
    title="Detached"
  subTitle="Layout"
  private store = inject(Store)
  ngOnInit(): void {
    this.store.dispatch(changemode({ mode: 'detached' }))
  }
}
