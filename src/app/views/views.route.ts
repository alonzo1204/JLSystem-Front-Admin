import type { Route } from '@angular/router'
import {EVENTS_ROUTES} from '@views/events/events.route';
import {USERS_ROUTES} from '@views/users/users.route';
import {TICKET_GENERATOR_ROUTE} from '@views/ticketGenerator/ticketGenerator.route';
import {TICKET_LIST_ROUTE} from '@views/ticketList/ticketList.route';

export const VIEWS_ROUTES: Route[] = [
  {
    path: 'events',
    children: EVENTS_ROUTES,
  },
  {
    path: 'users',
    children: USERS_ROUTES,
  },
  {
    path: 'generador',
    children: TICKET_GENERATOR_ROUTE,
  },
  {
    path: 'lista',
    children: TICKET_LIST_ROUTE,
  },
];
