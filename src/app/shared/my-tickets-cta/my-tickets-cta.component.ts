import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

/** Lleva a los tickets de la propia cuenta; sin sesión, pide iniciarla. */
@Component({
  selector: "app-my-tickets-cta",
  standalone: true,
  imports: [RouterLink],
  template: `
    <section
      id="mis-tickets"
      class="dni-hero d-flex flex-column justify-content-center align-items-center text-center py-5"
    >
      <h2 class="dni-title fw-bold text-light mb-4">Tus tickets, en tu cuenta</h2>
      <div class="dni-form-container text-white p-4">
        <p class="mb-4">
          Inicia sesión para ver los números con los que participas en cada
          sorteo. Solo tú puedes verlos.
        </p>
        <a
          routerLink="/profile"
          [queryParams]="{ tab: 'tickets' }"
          class="btn dni-btn btn-lg w-100 d-inline-flex align-items-center justify-content-center"
        >
          Ver mis tickets
        </a>
        <p class="mt-3 mb-0">
          ¿Compraste sin cuenta?
          <a routerLink="/signup" class="text-white">Regístrate</a> con el mismo
          documento de tu compra.
        </p>
      </div>
    </section>
  `,
})
export class MyTicketsCtaComponent {}
