import { Route } from '@angular/router';
import { ProductsComponent } from './products.component';

export const PRODUCTS_ROUTES_JLO: Route[] = [
  {
    path: '',
    component: ProductsComponent,
    data: { title: 'Products-JL-Originals' },
  }
];
