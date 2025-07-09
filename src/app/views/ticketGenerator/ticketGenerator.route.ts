import { Route } from '@angular/router';
import {TicketGeneratorComponent} from '@views/ticketGenerator/ticketGenerator.component';


export const TICKET_GENERATOR_ROUTE: Route[] = [
  {
    path: '',
    component: TicketGeneratorComponent,
    data: { title: 'Generador de Tickets' },
  },
];
