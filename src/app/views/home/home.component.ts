import { TERMS_VERSION } from "@/app/common/terms-version";
import {
  Component,
  OnInit,
  OnDestroy,
  ViewEncapsulation,
  ViewChild,
  ElementRef,
  Inject,
} from "@angular/core";

import {
  DOCUMENT,
  NgForOf,
  NgIf,
} from "@angular/common";

import {
  FormsModule,
} from "@angular/forms";

import {
  Router,
  RouterLink,
} from "@angular/router";

import {
  Observable,
  Subscription,
  catchError,
  forkJoin,
  map,
  of,
  timeout,
} from "rxjs";

import Chart from "chart.js/auto";

import {
  NgbCollapseModule,
} from "@ng-bootstrap/ng-bootstrap";

import {
  FooterComponent,
} from "@/app/shared/footer/footer.component";

import {
  HeaderComponent,
} from "@/app/shared/header/header.component";

import {
  PlanCockpitComponent,
} from "@/app/shared/plan-cockpit/plan-cockpit.component";

import {
  SellVehicleComponent,
} from "@/app/shared/sell-vehicle/sell-vehicle.component";

import {
  EventService,
} from "@core/services/event.service";

import {
  HomeContentService,
} from "@core/services/home-content.service";

import {
  DEFAULT_HOME_CONTENT,
  HomeContent,
} from "@/app/models/home.model";


/* =====================================================
   INTERFACE EVENTO UI
===================================================== */

interface EventUI {
  /** La fecha de cierre ya pasó. */
  ended?: boolean;
  id: number;
  disponibles: number;
  totalTickets: number;
  endDate: string;
  name: string;
  imageUrl: string;

  targetDate: Date;

  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}


/* =====================================================
   INTERFACE ACEPTACIÓN LOCAL DE TÉRMINOS
===================================================== */

interface TermsAcceptance {
  accepted: boolean;
  version: string;
  acceptedAt: string;
}


@Component({
  selector: "app-home",
  standalone: true,

  imports: [
    NgbCollapseModule,
    NgIf,
    NgForOf,
    RouterLink,
    FooterComponent,
    HeaderComponent,
    PlanCockpitComponent,
    SellVehicleComponent,
    FormsModule,
  ],

  templateUrl: "home.component.html",

  styleUrls: [
    "../../../styles-landing.scss",
  ],

  encapsulation: ViewEncapsulation.None,
})
export class HomeComponent
  implements OnInit, OnDestroy {

  /* =====================================================
     VIEW CHILD
  ====================================================== */

  @ViewChild("eventosCarousel")
  eventosCarousel!: ElementRef<HTMLElement>;


  /* =====================================================
     EVENTOS
  ====================================================== */

  events: EventUI[] = [];

  private eventsSubscription?: Subscription;


  /* =====================================================
     CONTENIDO EDITABLE DESDE EL PANEL ADMIN
     (banner, carrusel de imágenes y eventos visibles)
  ====================================================== */

  content: HomeContent | null = null;

  /** Galería repetida dos veces: la tira avanza 50% y vuelve sin salto. */
  galleryLoop: string[] = [];

  private contentSubscription?: Subscription;


  /* =====================================================
     ÍNDICE DEL CARRUSEL DE EVENTOS
  ====================================================== */

  currentIndex = 0;


  /* =====================================================
     INTERVALOS
  ====================================================== */

  carouselInterval?:
    ReturnType<typeof setInterval>;

  countdownInterval?:
    ReturnType<typeof setInterval>;

  ticketInterval?:
    ReturnType<typeof setInterval>;


  /* =====================================================
     UI GENERAL
  ====================================================== */

  isCollapsed = true;

  selectedImage: string | null = null;


  /* =====================================================
     TÉRMINOS Y CONDICIONES
  ====================================================== */

  /**
   * Versión actual de los términos.
   *
   * Se cambia en common/terms-version.ts.
   *
   * Si la versión cambia, el modal volverá a mostrarse.
   */
  readonly termsVersion =
    TERMS_VERSION;


  /**
   * Controla si el modal se muestra.
   */
  showTermsModal =
    false;


  /**
   * Estado del checkbox de aceptación.
   */
  termsAccepted =
    false;


  /**
   * Clave usada en localStorage.
   *
   * La aceptación solo se guarda en el navegador.
   * No se conecta con backend ni base de datos.
   */
  private readonly termsStorageKey =
    "jl_terms_and_conditions_acceptance";


  /* =====================================================
     CONSTRUCTOR
  ====================================================== */

  constructor(
    private readonly eventService: EventService,

    private readonly homeContentService: HomeContentService,

    private readonly router: Router,

    @Inject(DOCUMENT)
    private readonly document: Document,
  ) { }


  /* =====================================================
     CARGAR EVENTOS DISPONIBLES
  ====================================================== */

  loadAvailableTickets(
    fallback?: number[]
  ): void {

    const ids =
      fallback ?? this.content?.eventIds ?? [];


    /*
     * Descarta una carga anterior
     * que siga en curso.
     */
    this.eventsSubscription?.unsubscribe();


    if (!ids.length) {

      this.events = [];
      this.currentIndex = 0;

      return;
    }


    /*
     * forkJoin conserva el orden de ids.
     */
    this.eventsSubscription =
      forkJoin(
        ids.map(
          (id) => this.loadEvent(id)
        )
      ).subscribe(
        (events) => {

          this.events =
            events.filter(
              (event): event is EventUI =>
                event !== null
            );


          /*
           * Evita que currentIndex
           * quede fuera de rango.
           */
          if (
            this.currentIndex >=
            this.events.length
          ) {

            this.currentIndex = 0;
          }


          this.updateCountdown();

          if (!this.events.length && !fallback) {
            this.loadActiveEvents();
          }

        }
      );
  }


  /**
   * Si ningún evento configurado sigue disponible,
   * se muestran los eventos públicos activos.
   */
  private loadActiveEvents(): void {

    this.eventsSubscription =
      this.eventService
        .getPublicEventList()
        .subscribe({
          next: (events: { id: number }[]) =>
            this.loadAvailableTickets(
              events.slice(0, 5).map((event) => event.id)
            ),
          error: () => undefined,
        });
  }


  /**
   * Un evento que falla no impide mostrar los demás.
   * Si ya estaba en pantalla, se conserva salvo que
   * haya sido eliminado (404).
   */
  private loadEvent(
    id: number
  ): Observable<EventUI | null> {

    return this.eventService
      .getAvailableTickets(id)
      .pipe(

        map(
          (info): EventUI => ({

            ...info,

            id:
              Number(
                info.id ?? id
              ),

            targetDate:
              new Date(
                `${info.endDate}T00:00:00`
              ),

            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
          })
        ),

        catchError(
          (err) => {

            console.error(
              `Error cargando evento ${id}:`,
              err
            );

            const current =
              this.events.find(
                (event) => event.id === id
              );

            return of(
              err?.status === 404
                ? null
                : current ?? null
            );
          }
        )

      );
  }


  /* =====================================================
     CARGAR CONTENIDO EDITABLE DEL HOME
  ====================================================== */

  private loadContent(): void {

    /*
     * Lo último visto en este navegador se muestra
     * de inmediato y luego se actualiza.
     */
    const cached =
      this.homeContentService.getCached();

    if (cached) {
      this.setContent(cached);
    }


    this.contentSubscription =
      this.homeContentService
        .getContent()
        .pipe(
          timeout(5000)
        )
        .subscribe({

          next: (content) =>
            this.setContent(content),

          error: (err) => {

            console.error(
              "Error cargando el contenido del home:",
              err
            );

            if (!this.content) {
              this.setContent(
                DEFAULT_HOME_CONTENT
              );
            }
          },

        });
  }


  private setContent(
    content: HomeContent
  ): void {

    /*
     * Sin cambios respecto a la caché:
     * no se repiten las peticiones de eventos.
     */
    if (
      JSON.stringify(content) ===
      JSON.stringify(this.content)
    ) {
      return;
    }

    this.content = content;

    this.galleryLoop = [
      ...content.galleryImages,
      ...content.galleryImages,
    ];

    this.loadAvailableTickets();
  }


  /* =====================================================
     ACTUALIZAR COUNTDOWN
  ====================================================== */

  private updateCountdown(): void {

    const now =
      Date.now();


    this.events.forEach(
      (event) => {

        const distance =
          event.targetDate.getTime() -
          now;


        /*
         * Si el evento terminó,
         * el contador queda en cero.
         */
        if (
          distance <= 0
        ) {

          event.ended = true;
          event.days = 0;
          event.hours = 0;
          event.minutes = 0;
          event.seconds = 0;

          return;
        }


        event.days =
          Math.floor(
            distance /
            (
              1000 *
              60 *
              60 *
              24
            )
          );


        event.hours =
          Math.floor(
            (
              distance /
              (
                1000 *
                60 *
                60
              )
            ) %
            24
          );


        event.minutes =
          Math.floor(
            (
              distance /
              (
                1000 *
                60
              )
            ) %
            60
          );


        event.seconds =
          Math.floor(
            (
              distance /
              1000
            ) %
            60
          );

      }
    );
  }


  /* =====================================================
     INICIAR COUNTDOWN
  ====================================================== */

  startCountdown(): void {

    /*
     * Ejecutamos inmediatamente
     * para no esperar un segundo.
     */
    this.updateCountdown();


    /*
     * Evita intervalos duplicados.
     */
    if (
      this.countdownInterval
    ) {

      clearInterval(
        this.countdownInterval
      );
    }


    this.countdownInterval =
      setInterval(
        () => {

          this.updateCountdown();

        },
        1000
      );
  }


  /* =====================================================
     INICIAR CARRUSEL AUTOMÁTICO
  ====================================================== */

  startCarousel(): void {

    /*
     * Evita crear más de un intervalo.
     */
    if (
      this.carouselInterval
    ) {

      clearInterval(
        this.carouselInterval
      );
    }


    this.carouselInterval =
      setInterval(
        () => {

          this.next();

        },
        4000
      );
  }


  /* =====================================================
     SIGUIENTE EVENTO
  ====================================================== */

  next(): void {

    if (
      this.events.length <= 1
    ) {
      return;
    }


    this.currentIndex++;


    if (
      this.currentIndex >=
      this.events.length
    ) {

      this.currentIndex = 0;
    }
  }


  /* =====================================================
     EVENTO ANTERIOR
  ====================================================== */

  prev(): void {

    if (
      this.events.length <= 1
    ) {
      return;
    }


    if (
      this.currentIndex === 0
    ) {

      this.currentIndex =
        this.events.length - 1;

    } else {

      this.currentIndex--;
    }
  }


  /* =====================================================
     BOTÓN FLOTANTE
     BAJAR AL CARRUSEL
  ====================================================== */

  scrollToEvents(): void {

    const target =
      this.document.getElementById(
        "eventos-carousel"
      );


    if (!target) {

      console.error(
        "No se encontró el carrusel #eventos-carousel"
      );

      return;
    }


    /*
     * Buscar un contenedor padre
     * que controle el scroll.
     */
    let parent =
      target.parentElement;


    while (parent) {

      const style =
        window.getComputedStyle(
          parent
        );


      const canScroll =
        /(auto|scroll)/.test(
          style.overflowY
        ) &&
        parent.scrollHeight >
        parent.clientHeight;


      if (canScroll) {

        const parentRect =
          parent.getBoundingClientRect();

        const targetRect =
          target.getBoundingClientRect();


        const destination =
          parent.scrollTop +
          targetRect.top -
          parentRect.top -
          100;


        parent.scrollTo({
          top: destination,
          behavior: "smooth",
        });


        return;
      }


      parent =
        parent.parentElement;
    }


    /*
     * Si ningún padre controla el scroll,
     * usamos el window.
     */
    const headerOffset =
      100;


    const destination =
      target.getBoundingClientRect().top +
      window.scrollY -
      headerOffset;


    window.scrollTo({
      top: destination,
      behavior: "smooth",
    });
  }


  /* =====================================================
     VALIDAR ACEPTACIÓN DE TÉRMINOS
  ====================================================== */

  private validateTermsAcceptance(): void {

    const acceptance =
      this.getStoredTermsAcceptance();


    const acceptedCurrentVersion =
      acceptance?.accepted === true &&
      acceptance.version ===
      this.termsVersion;


    /*
     * Si no existe aceptación o corresponde
     * a una versión anterior, mostramos el modal.
     */
    this.showTermsModal =
      !acceptedCurrentVersion;


    if (
      this.showTermsModal
    ) {

      this.disableBodyScroll();

    } else {

      this.enableBodyScroll();
    }
  }


  /* =====================================================
     ACEPTAR TÉRMINOS
  ====================================================== */

  acceptTerms(): void {

    /*
     * No permite continuar mientras
     * el checkbox no esté marcado.
     */
    if (
      !this.termsAccepted
    ) {
      return;
    }


    const acceptance:
      TermsAcceptance = {

      accepted:
        true,

      version:
        this.termsVersion,

      acceptedAt:
        new Date().toISOString(),
    };


    try {

      /*
       * Guardado únicamente local.
       *
       * No se envían datos al backend.
       */
      localStorage.setItem(
        this.termsStorageKey,
        JSON.stringify(
          acceptance
        )
      );

    } catch (error) {

      /*
       * Si localStorage está bloqueado,
       * permitimos continuar en esta sesión.
       */
      console.warn(
        "No se pudo guardar la aceptación local:",
        error
      );
    }


    /*
     * Cerramos el modal.
     */
    this.showTermsModal =
      false;


    /*
     * Reiniciamos el checkbox.
     */
    this.termsAccepted =
      false;


    /*
     * Permitimos nuevamente el scroll.
     */
    this.enableBodyScroll();
  }


  /* =====================================================
     RECHAZAR TÉRMINOS
  ====================================================== */

  rejectTerms(): void {

    /*
     * Reiniciamos el checkbox.
     */
    this.termsAccepted =
      false;


    /*
     * Liberamos el scroll antes
     * de cambiar de vista.
     */
    this.enableBodyScroll();


    /*
     * Redirigimos a la vista completa
     * de términos y condiciones.
     */
    void this.router.navigate(
      [
        "/terms-and-conditions",
      ],
      {
        queryParams: {
          rejected: true,
        },
      }
    );
  }


  /* =====================================================
     LEER ACEPTACIÓN DESDE LOCALSTORAGE
  ====================================================== */

  private getStoredTermsAcceptance():
    TermsAcceptance | null {

    try {

      const storedValue =
        localStorage.getItem(
          this.termsStorageKey
        );


      if (!storedValue) {
        return null;
      }


      const parsed =
        JSON.parse(
          storedValue
        ) as Partial<TermsAcceptance>;


      /*
       * Validación mínima para evitar
       * aceptar datos corruptos.
       */
      const isValid =
        parsed.accepted === true &&
        typeof parsed.version ===
        "string" &&
        typeof parsed.acceptedAt ===
        "string";


      if (!isValid) {

        localStorage.removeItem(
          this.termsStorageKey
        );

        return null;
      }


      return parsed as TermsAcceptance;

    } catch (error) {

      console.warn(
        "No se pudo leer la aceptación local:",
        error
      );


      /*
       * Si el contenido es inválido,
       * lo eliminamos.
       */
      try {

        localStorage.removeItem(
          this.termsStorageKey
        );

      } catch {

        /*
         * Ignoramos el error si localStorage
         * está completamente bloqueado.
         */
      }


      return null;
    }
  }


  /* =====================================================
     MOSTRAR NUEVAMENTE EL MODAL
  ====================================================== */

  openTermsModal(): void {

    this.termsAccepted =
      false;

    this.showTermsModal =
      true;

    this.disableBodyScroll();
  }


  /* =====================================================
     ABRIR TÉRMINOS COMPLETOS
  ====================================================== */

  openFullTerms(): void {

    void this.router.navigate(
      [
        "/terms-and-conditions",
      ]
    );
  }


  /* =====================================================
     REINICIAR ACEPTACIÓN LOCAL
     ÚTIL PARA PRUEBAS
  ====================================================== */

  resetTermsAcceptance(): void {

    try {

      localStorage.removeItem(
        this.termsStorageKey
      );

    } catch (error) {

      console.warn(
        "No se pudo eliminar la aceptación local:",
        error
      );
    }


    this.termsAccepted =
      false;

    this.showTermsModal =
      true;

    this.disableBodyScroll();
  }


  /* =====================================================
     BLOQUEAR SCROLL DEL BODY
  ====================================================== */

  private disableBodyScroll(): void {

    this.document.body
      .classList
      .add(
        "terms-modal-open"
      );
  }


  /* =====================================================
     HABILITAR SCROLL DEL BODY
  ====================================================== */

  private enableBodyScroll(): void {

    this.document.body
      .classList
      .remove(
        "terms-modal-open"
      );
  }


  /* =====================================================
     LIFE CYCLE
  ====================================================== */

  ngOnInit(): void {

    this.document.body
      .classList
      .add(
        "landing-page"
      );


    /*
     * Validamos si el usuario ya aceptó
     * la versión actual de los términos.
     */
    this.validateTermsAcceptance();


    /*
     * Cargar banner, imágenes y eventos.
     */
    this.loadContent();


    /*
     * Refrescar tickets
     * cada tres minutos.
     */
    this.ticketInterval =
      setInterval(
        () => {

          this.loadAvailableTickets();

        },
        180000
      );


    /*
     * Iniciar contador.
     */
    this.startCountdown();


    /*
     * Iniciar carrusel.
     */
    this.startCarousel();


    /*
     * Inicializar gráfica.
     */
    this.initChart();
  }


  /* =====================================================
     DESTROY
  ====================================================== */

  ngOnDestroy(): void {

    this.contentSubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();


    if (
      this.countdownInterval
    ) {

      clearInterval(
        this.countdownInterval
      );

      this.countdownInterval =
        undefined;
    }


    if (
      this.carouselInterval
    ) {

      clearInterval(
        this.carouselInterval
      );

      this.carouselInterval =
        undefined;
    }


    if (
      this.ticketInterval
    ) {

      clearInterval(
        this.ticketInterval
      );

      this.ticketInterval =
        undefined;
    }


    /*
     * Evita que el body quede bloqueado
     * al abandonar el Home.
     */
    this.enableBodyScroll();


    this.document.body
      .classList
      .remove(
        "landing-page"
      );
  }


  /* =====================================================
     CHART
  ====================================================== */

  private initChart(): void {

    const canvas =
      this.document.getElementById(
        "chartBig"
      ) as HTMLCanvasElement | null;


    if (!canvas) {
      return;
    }


    const ctx =
      canvas.getContext(
        "2d"
      );


    if (!ctx) {
      return;
    }


    const grad =
      ctx.createLinearGradient(
        0,
        350,
        0,
        50
      );


    grad.addColorStop(
      0,
      "rgba(228, 76, 196, 0.0)"
    );


    grad.addColorStop(
      1,
      "rgba(228, 76, 196, 0.14)"
    );


    new Chart(
      ctx,
      {

        type:
          "line",

        data: {

          labels: [
            "JAN",
            "FEB",
            "MAR",
            "APR",
            "MAY",
            "JUN",
            "JUL",
            "AUG",
            "SEP",
            "OCT",
            "NOV",
            "DEC",
          ],

          datasets: [
            {

              label:
                "Data",

              fill:
                true,

              backgroundColor:
                grad,

              borderColor:
                "#e44cc4",

              borderWidth:
                2,

              pointBackgroundColor:
                "#e44cc4",

              pointRadius:
                4,

              data: [
                80,
                160,
                200,
                160,
                250,
                280,
                220,
                190,
                200,
                250,
                290,
                320,
              ],

            },
          ],

        },

        options: {

          maintainAspectRatio:
            false,

          responsive:
            true,

          plugins: {

            legend: {
              display:
                false,
            },

          },

        },

      }
    );
  }


  /* =====================================================
     MODAL DE IMÁGENES
  ====================================================== */

  openModal(
    img: string
  ): void {

    this.selectedImage =
      img;
  }


  closeModal(): void {

    this.selectedImage =
      null;
  }


  /* =====================================================
     MENÚ
  ====================================================== */

  cerrarMenu(): void {

    this.isCollapsed =
      true;
  }

}