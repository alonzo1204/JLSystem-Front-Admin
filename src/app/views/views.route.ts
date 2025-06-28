import type { Route } from '@angular/router'
import { HOME_ROUTES } from '@views/home/home.route';

export const VIEWS_ROUTES: Route[] = [
  {
    path: 'home',
    children: HOME_ROUTES,
  },
];
