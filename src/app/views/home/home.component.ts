import { Component, OnInit, OnDestroy, ViewEncapsulation } from "@angular/core";
import Chart from "chart.js/auto";

import { RouterLink } from "@angular/router";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { NgClass, NgForOf, NgIf } from "@angular/common";

import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";
import { EventService } from "@core/services/event.service";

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
  ],
  templateUrl: "home.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class HomeComponent implements OnInit, OnDestroy {
  /* ---------- Carrusel de imágenes ---------- */
  images = [
    "assets/img-webp/1.webp",
    "assets/img-webp/2.webp",
    "assets/img-webp/3.webp",
    "assets/img-webp/4.webp",
    "assets/img-webp/5.webp",
    "assets/img-webp/6.webp",
    "assets/img-webp/7.webp",
    "assets/img-webp/8.webp",
    "assets/img-webp/9.webp",
    "assets/img-webp/10.webp",
    "assets/img-webp/11.webp",
    "assets/img-webp/12.webp",
    "assets/img-webp/13.webp",
    "assets/img-webp/14.webp",
  ];
  currentIndex = 0;

  /* ---------- Contador ---------- */
  targetDate = new Date();
  countdownInterval!: ReturnType<typeof setInterval>;
  days = 0;
  hours = 0;
  minutes = 0;
  seconds = 0;

  /* ---------- Tickets ---------- */
  eventInfo: {
    id: number;
    disponibles: number;
    totalTickets: number;
    endDate: string;
    name: string;
  } | null = null;

  animatedDisponibles = 0;
  animatedTotal = 0;
  lastDisponibles = 0;
  lastTotalTickets = 0;
  ticketInterval!: ReturnType<typeof setInterval>; // 3-min refresco

  /* ---------- UI ---------- */
  isCollapsed = true;
  selectedImage: string | null = null;

  constructor(private eventService: EventService) {}

  /* ===== Contador ===== */
  private updateCountdown(): void {
    const now = Date.now();
    const dist = this.targetDate.getTime() - now;

    if (dist <= 0) {
      this.days = this.hours = this.minutes = this.seconds = 0;
      clearInterval(this.countdownInterval);
      return;
    }
    this.days = Math.floor(dist / (1000 * 60 * 60 * 24));
    this.hours = Math.floor((dist % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    this.minutes = Math.floor((dist % (1000 * 60 * 60)) / (1000 * 60));
    this.seconds = Math.floor((dist % (1000 * 60)) / 1000);
  }

  /* ===== Animación numérica ===== */
  private animateNumber(
    from: number,
    to: number,
    setter: (v: number) => void,
    duration = 800
  ): void {
    const stepTime = 20;
    const steps = duration / stepTime;
    const inc = (to - from) / steps;
    let cur = from;
    let s = 0;
    const int = setInterval(() => {
      s++;
      cur += inc;
      if (s >= steps) {
        cur = to;
        clearInterval(int);
      }
      setter(Math.round(cur));
    }, stepTime);
  }

  /* ===== Tickets ===== */
  private loadAvailableTickets(): void {
    this.eventService.getAvailableTickets(25).subscribe({
      next: (info) => {
        this.eventInfo = info;
        this.targetDate = new Date(`${info.endDate}T00:00:00`);

        if (info.disponibles !== this.lastDisponibles) {
          this.animateNumber(
            this.animatedDisponibles,
            info.disponibles,
            (v) => (this.animatedDisponibles = v)
          );
          this.lastDisponibles = info.disponibles;
        }
        if (info.totalTickets !== this.lastTotalTickets) {
          this.animateNumber(
            this.animatedTotal,
            info.totalTickets,
            (v) => (this.animatedTotal = v)
          );
          this.lastTotalTickets = info.totalTickets;
        }
      },
      error: (err) => console.error("Error tickets:", err),
    });
  }

  /* ===== Ciclo de vida ===== */
  ngOnInit(): void {
    document.body.classList.add("landing-page");

    /* Iniciar tickets + refrescar cada 3 min */
    this.loadAvailableTickets();
    this.ticketInterval = setInterval(
      () => this.loadAvailableTickets(),
      180000
    );

    /* Contador */
    this.countdownInterval = setInterval(() => this.updateCountdown(), 1000);

    /* Carrusel */
    setInterval(() => {
      this.currentIndex = (this.currentIndex + 1) % this.images.length;
    }, 3000);

    /* Chart */
    this.initChart();
  }

  ngOnDestroy(): void {
    clearInterval(this.countdownInterval);
    clearInterval(this.ticketInterval);
    document.body.classList.remove("landing-page");
  }

  /* ===== Chart.js ===== */
  private initChart(): void {
    const canvas: any = document.getElementById("chartBig");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 350, 0, 50);
    grad.addColorStop(0, "rgba(228, 76, 196, 0.0)");
    grad.addColorStop(1, "rgba(228, 76, 196, 0.14)");
    new Chart(ctx, {
      type: "line",
      data: {
        labels: [
          "JUN",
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
            label: "Data",
            fill: true,
            backgroundColor: grad,
            borderColor: "#e44cc4",
            borderWidth: 2,
            pointBackgroundColor: "#e44cc4",
            pointBorderColor: "rgba(255,255,255,0)",
            pointHoverBackgroundColor: "#be55ed",
            pointBorderWidth: 20,
            pointHoverRadius: 4,
            pointHoverBorderWidth: 15,
            pointRadius: 4,
            data: [80, 160, 200, 160, 250, 280, 220, 190, 200, 250, 290, 320],
          },
        ],
      },
      options: {
        maintainAspectRatio: false,
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { display: false } },
        },
      },
    });
  }

  /* ===== Helpers (si usas modal) ===== */
  openModal(img: string) {
    this.selectedImage = img;
  }
  closeModal() {
    this.selectedImage = null;
  }
  cerrarMenu() {
    this.isCollapsed = true;
  }
}
