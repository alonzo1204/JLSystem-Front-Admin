import { changetheme } from '@/store/layout/layout-action';
import { Component, inject, type OnInit } from '@angular/core';
import { Store } from '@ngrx/store';


@Component({
  selector: 'dark-theme',
  standalone: true,
  imports: [],
  templateUrl: './dark-theme.component.html',
  styles: ``
})
export class DarkThemeComponent implements OnInit {
  private store = inject(Store)
  ngOnInit(): void {
    this.store.dispatch(changetheme({ color:'dark' }))
  }
}

