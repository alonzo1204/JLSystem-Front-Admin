import {
  Component,
  afterNextRender,
  inject,
  ViewEncapsulation,
} from "@angular/core";

import {
  NgForOf,
} from "@angular/common";

import {
  ActivatedRoute,
  RouterLink,
} from "@angular/router";

import { TERMS_UPDATED, TERMS_VERSION } from "@/app/common/terms-version";
import {
  HeaderComponent,
} from "@/app/shared/header/header.component";

import {
  FooterComponent,
} from "@/app/shared/footer/footer.component";


interface TermsSection {
  id: string;
  number: string;
  title: string;
}


@Component({
  selector: "app-terms-and-conditions",
  standalone: true,

  imports: [
    RouterLink,
    NgForOf,
    HeaderComponent,
    FooterComponent,
  ],

  templateUrl:
    "./terms-and-conditions.component.html",

  styleUrls: [
    "../../../styles-landing.scss",
  ],

  encapsulation: ViewEncapsulation.None,
})
export class TermsAndConditionsComponent {

  /** Enlaces como /terms-and-conditions#anuncios-motos */
  constructor() {
    const fragment = inject(ActivatedRoute).snapshot.fragment;
    if (fragment) {
      afterNextRender(() => setTimeout(() => this.scrollToSection(fragment)));
    }
  }

  /* =====================================================
     INFORMACIÓN DEL DOCUMENTO
  ====================================================== */

  readonly termsVersion =
    TERMS_VERSION;

  readonly lastUpdated =
    TERMS_UPDATED;


  /* =====================================================
     ÍNDICE DE SECCIONES
  ====================================================== */

  readonly sections:
    TermsSection[] = [

      {
        id: "aceptacion",
        number: "01",
        title: "Aceptación de los términos",
      },

      {
        id: "participantes",
        number: "02",
        title: "Requisitos para participar",
      },

      {
        id: "datos-personales",
        number: "03",
        title: "Datos proporcionados",
      },

      {
        id: "pagos",
        number: "04",
        title: "Pagos y comprobantes",
      },

      {
        id: "validacion",
        number: "05",
        title: "Validación del pago",
      },

      {
        id: "tickets",
        number: "06",
        title: "Asignación de tickets",
      },

      {
        id: "suscripciones",
        number: "07",
        title: "Beneficios de suscripción",
      },

      {
        id: "fraude",
        number: "08",
        title: "Fraude y descalificación",
      },

      {
        id: "errores",
        number: "09",
        title: "Errores del participante",
      },

      {
        id: "reembolsos",
        number: "10",
        title: "Cambios y reembolsos",
      },

      {
        id: "sorteo",
        number: "11",
        title: "Realización del sorteo",
      },

      {
        id: "ganador",
        number: "12",
        title: "Verificación del ganador",
      },

      {
        id: "premios",
        number: "13",
        title: "Entrega de premios",
      },

      {
        id: "tecnologia",
        number: "14",
        title: "Plataforma tecnológica",
      },

      {
        id: "fuerza-mayor",
        number: "15",
        title: "Fuerza mayor",
      },

      {
        id: "anuncios-motos",
        number: "16",
        title: "Anuncios de motos",
      },

      {
        id: "vendedores-motos",
        number: "17",
        title: "Compromiso del vendedor",
      },

      {
        id: "motos-ilicitas",
        number: "18",
        title: "Motos robadas y fraude",
      },

      {
        id: "compradores-motos",
        number: "19",
        title: "Responsabilidad del comprador",
      },

      {
        id: "limite-motos",
        number: "20",
        title: "Límite de responsabilidad",
      },

      {
        id: "modificaciones",
        number: "21",
        title: "Modificaciones",
      },

    ];


  /* =====================================================
     SCROLL HACIA UNA SECCIÓN
  ====================================================== */

  scrollToSection(
    sectionId: string
  ): void {

    const element =
      document.getElementById(
        sectionId
      );


    if (!element) {
      return;
    }


    const headerOffset =
      110;


    const destination =
      element.getBoundingClientRect().top +
      window.scrollY -
      headerOffset;


    window.scrollTo({
      top: destination,
      behavior: "smooth",
    });
  }


  /* =====================================================
     VOLVER ARRIBA
  ====================================================== */

  scrollToTop(): void {

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

}