import { Component, Input } from "@angular/core";
import { RouterLink } from "@angular/router";
import type { MotoKind } from "./moto.model";

/** Deja claro que JL publica el anuncio pero no vende ni revisa la moto */
@Component({
  selector: "app-moto-notice",
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="mt-notice" aria-labelledby="mtNotice">
      <div>
        <h2 id="mtNotice">JL publica el anuncio. El trato es entre tú y quien vende.</h2>
        <p>
          jlvozpasala.com solo da el espacio para anunciar. No somos dueños de las motos, no las
          revisamos ni garantizamos su estado, sus papeles, su procedencia ni lo que dice el anuncio.
          No respondemos por la compra, el pago ni la entrega.
        </p>
        <a routerLink="/terms-and-conditions" fragment="anuncios-motos">Leer los términos de los anuncios</a>
      </div>
      <div>
        <h3>Antes de pagar</h3>
        <ul>
          @for (tip of tips[kind]; track tip) {<li>{{ tip }}</li>}
        </ul>
      </div>
    </section>
  `,
})
export class MotoNoticeComponent {
  @Input({ required: true }) kind!: MotoKind;

  readonly tips: Record<MotoKind, string[]> = {
    used: [
      "Mira la moto en persona y llévala a un mecánico de tu confianza.",
      "Compara la placa, el motor y la serie con la tarjeta de propiedad.",
      "Consulta en Sunarp quién es el dueño y si tiene gravámenes. Revisa también papeletas y orden de captura.",
      "Firma la transferencia ante notario y no adelantes dinero sin ver la moto.",
    ],
    new: [
      "Confirma con el vendedor el precio final, el color y la disponibilidad.",
      "Pide por escrito la garantía y los beneficios que te ofrecen.",
      "Comprueba que sea una tienda formal y exige tu comprobante de pago.",
      "No adelantes dinero sin un documento que lo respalde.",
    ],
  };
}
