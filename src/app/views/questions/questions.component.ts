import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import Chart from "chart.js/auto";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { CommonModule, NgIf } from "@angular/common";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";

interface Faq {
  q: string; // Pregunta
  a: string; // Respuesta
  open?: boolean; // Estado de apertura
}

@Component({
  selector: "app-questions",
  templateUrl: "questions.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
  imports: [
    NgbCollapseModule,
    NgIf,
    FooterComponent,
    HeaderComponent,
    CommonModule,
  ],
})
export class QuestionsComponent implements OnInit, OnDestroy {
  ngOnInit() {}
  ngOnDestroy() {}

  /** Lista de preguntas frecuentes */
  faqs: Faq[] = [
    {
      q: "¿Cómo participo en el sorteo?",
      a: "Solo completa tu registro, elige tu número (o participa con el que se asigne automáticamente) ¡y listo!",
    },
    {
      q: "¿Tiene algún costo participar?",
      a: "Algunos sorteos son gratuitos; otros requieren comprar un ticket con un aporte simbólico. Revísalo en la ficha del sorteo.",
    },
    {
      q: "¿Cuándo se realiza el sorteo?",
      a: "Cada sorteo muestra su fecha de cierre y transmisión. También te avisaremos por correo o redes sociales.",
    },
    {
      q: "¿Cómo sé si gané?",
      a: "Publicamos ganadores en la web y redes oficiales, y te contactamos por correo o WhatsApp inmediatamente.",
    },
    {
      q: "¿Los premios son reales?",
      a: "¡Totalmente! Entregamos cada premio con evidencias públicas y transparencia. Revisa la sección de ganadores anteriores.",
    },
    {
      q: "¿Puedo participar desde cualquier lugar?",
      a: "Sí, salvo restricciones logísticas que indicamos en las bases de cada sorteo.",
    },
    {
      q: "¿Qué pasa si no reclamo mi premio?",
      a: "Dispones de 15 días para reclamarlo. Vencido el plazo, el premio se reasigna en un nuevo sorteo.",
    },
    {
      q: "¿Puedo comprar más de un número?",
      a: "Por supuesto: cuantos más números tengas, ¡más oportunidades de ganar!",
    },
    {
      q: "¿Es seguro registrarme?",
      a: "Usamos cifrado SSL y no compartimos tu información con terceros. Tu seguridad es prioridad.",
    },
    {
      q: "Tengo otra duda, ¿cómo los contacto?",
      a: "Escríbenos por WhatsApp, Instagram o al correo de soporte. ¡Respondemos rápido!",
    },
    {
      q: "¿Cómo se elige al ganador?",
      a: "El ganador se elige de forma aleatoria a través de una herramienta certificada de sorteos. Siempre lo mostramos en vivo o grabado para mayor transparencia.",
    },
    {
      q: "¿Qué métodos de pago aceptan para participar?",
      a: "Puedes pagar con Yape, Plin, transferencia bancaria. Los métodos aceptados se detallan al momento de comprar tu número.",
    },
    {
      q: "¿Puedo ver los tickets que he comprado?",
      a: "Sí. Desde tu perfil podrás ver tus tickets activos, los números asignados y los sorteos en los que estás participando.",
    },
    {
      q: "¿Puedo regalar un número a otra persona?",
      a: "¡Por supuesto! Puedes regalar tickets a familiares o amigos. Solo asegúrate de colocar sus datos correctamente al momento de la compra.",
    },
    {
      q: "¿Puedo participar si soy menor de edad?",
      a: "No. Por normas legales, la participación está permitida únicamente para personas mayores de 18 años.",
    },
    {
      q: "¿Qué tipo de premios sortean?",
      a: "Sorteamos desde motos, accesorios, entradas a eventos, hasta productos tecnológicos. ¡Siempre hay algo épico esperándote!",
    },
    {
      q: "¿Cuántos ganadores hay por sorteo?",
      a: "Cada sorteo puede tener uno o más ganadores. Lo detallamos claramente en las bases del sorteo.",
    },
    {
      q: "¿Qué sucede si el ganador no puede recibir el premio?",
      a: "Si el ganador no puede recibir el premio por causas justificadas, se puede coordinar una reprogramación o entregar el premio a un suplente, según el reglamento.",
    },
    {
      q: "¿Dónde puedo ver los sorteos pasados?",
      a: "En nuestra sección de “Ganadores” o “Sorteos Anteriores”, donde publicamos los resultados, fotos y videos de entrega.",
    },
    {
      q: "¿Tienen redes sociales oficiales?",
      a: "Sí, estamos en TikTok, Facebook e Instagram como JL Voz Pasala. ¡Síguenos para estar al día con los lanzamientos y ganadores!",
    },
  ];

  /** Abre/cierra la FAQ seleccionada */
  toggle(i: number): void {
    this.faqs[i].open = !this.faqs[i].open;
  }
}
