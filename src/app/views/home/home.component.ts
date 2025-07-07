import {
  Component,
  OnInit,
  OnDestroy,
  ViewEncapsulation,
} from '@angular/core';
import Chart from 'chart.js/auto';

import { RouterLink } from '@angular/router';
import { NgbCollapseModule } from '@ng-bootstrap/ng-bootstrap';
import { NgClass, NgForOf, NgIf } from '@angular/common';

import { FooterComponent } from '@/app/shared/footer/footer.component';
import { HeaderComponent } from '@/app/shared/header/header.component';
import { EventService } from '@core/services/event.service';        

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    NgbCollapseModule,
    NgIf,
    NgForOf,
    RouterLink,
    NgClass,
    FooterComponent,
    HeaderComponent,
  ],
  templateUrl: 'home.component.html',
  styleUrls: ['../../../styles-landing.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class HomeComponent implements OnInit, OnDestroy {
  /* ---------- Carrusel de imágenes ---------- */
  images = [
    'assets/img/1.png', 'assets/img/2.png', 'assets/img/3.png',
    'assets/img/4.png', 'assets/img/5.png', 'assets/img/6.png',
    'assets/img/7.png', 'assets/img/8.png', 'assets/img/9.png',
    'assets/img/10.png','assets/img/11.png','assets/img/12.png',
    'assets/img/13.png','assets/img/14.png',
  ];
  currentIndex = 0;

  /* ---------- Contador ---------- */
  targetDate = new Date();      // se fija cuando llega el servicio
  intervalId: any;
  days = 0; hours = 0; minutes = 0; seconds = 0;

  /* ---------- Tickets ---------- */
  eventInfo: {
    disponibles: number;
    totalTickets: number;
    endDate: string;
  } | null = null;

  /* ---------- UI ---------- */
  isCollapsed = true;
  selectedImage: string | null = null;

  constructor(private eventService: EventService) {}

  /* ===== Contador ===== */
  private updateCountdown(): void {
    const now = Date.now();
    const distance = this.targetDate.getTime() - now;

    if (distance <= 0) {
      this.days = this.hours = this.minutes = this.seconds = 0;
      clearInterval(this.intervalId);
      return;
    }

    this.days    = Math.floor(distance / (1000 * 60 * 60 * 24));
    this.hours   = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    this.minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    this.seconds = Math.floor((distance % (1000 * 60)) / 1000);
  }

  /* ===== Ciclo de vida ===== */
  ngOnInit(): void {
    document.body.classList.add('landing-page');

    /* Cargar info de tickets del evento id = 1 */
    this.eventService.getAvailableTickets(1).subscribe({
      next: (info) => {
        this.eventInfo = info;
        this.targetDate = new Date(`${info.endDate}T00:00:00`);
        this.updateCountdown();
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => this.updateCountdown(), 1000);
      },
      error: (err) => console.error('Error al obtener tickets:', err),
    });

    /* 🎯 2. Carrusel de imágenes */
    setInterval(() => {
      this.currentIndex = (this.currentIndex + 1) % this.images.length;
    }, 3000);

    /* 🎯 3. (Opcional) tu Chart.js se mantiene igual */
    this.initChart();
  }

  ngOnDestroy(): void {
    clearInterval(this.intervalId);
    document.body.classList.remove('landing-page');
  }

  /* ===== Chart.js ===== */
  private initChart(): void {
    const canvas: any = document.getElementById('chartBig');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const gradientFill = ctx.createLinearGradient(0, 350, 0, 50);
    gradientFill.addColorStop(0, 'rgba(228, 76, 196, 0.0)');
    gradientFill.addColorStop(1, 'rgba(228, 76, 196, 0.14)');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['JUN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'],
        datasets: [{
          label: 'Data',
          fill: true,
          backgroundColor: gradientFill,
          borderColor: '#e44cc4',
          borderWidth: 2,
          pointBackgroundColor: '#e44cc4',
          pointBorderColor: 'rgba(255,255,255,0)',
          pointHoverBackgroundColor: '#be55ed',
          pointBorderWidth: 20,
          pointHoverRadius: 4,
          pointHoverBorderWidth: 15,
          pointRadius: 4,
          data: [80,160,200,160,250,280,220,190,200,250,290,320],
        }],
      },
      options: {
        maintainAspectRatio: false,
        responsive: true,
        plugins: { legend: { display: false } },
        scales: { x: { grid: { display: false } }, y: { grid: { display: false } } },
      },
    });
  }

  /* ===== Helpers para modal de imágenes (si los usas) ===== */
  openModal(img: string) { this.selectedImage = img; }
  closeModal() { this.selectedImage = null; }
  cerrarMenu() { this.isCollapsed = true; }
}
