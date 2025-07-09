import { Route } from '@angular/router';
import {TicketListComponent} from '@views/ticketList/ticketList.component';

export const TICKET_LIST_ROUTE: Route[] = [
  {
    path: '',
    component: TicketListComponent,
    data: { title: 'Lista de Tickets' },
  },
];
