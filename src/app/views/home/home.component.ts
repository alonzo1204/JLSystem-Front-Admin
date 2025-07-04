import {
  Component,
  OnInit,
  OnDestroy,
  ViewEncapsulation,
  HostListener,
} from "@angular/core";
import Chart from "chart.js/auto";
import { RouterLink } from "@angular/router";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import {NgClass, NgForOf, NgIf} from "@angular/common";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";


@Component({
  selector: "app-home",
  standalone: true,
  imports: [NgbCollapseModule, NgIf, NgForOf, RouterLink, NgClass, FooterComponent, HeaderComponent],
  templateUrl: "home.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None
})
export class HomeComponent implements OnInit, OnDestroy {
  images = [
    "assets/img/ganador1.jpeg",
    "assets/img/ganador2.jpeg",
    "assets/img/ganador3.jpeg",
    "assets/img/ganador4.jpeg",
    "assets/img/ganador5.jpeg",
    "assets/img/ganador6.jpeg",
    "assets/img/ganador7.jpeg",
    "assets/img/ganador8.jpeg",
    "assets/img/ganador9.jpeg",
    "assets/img/ganador10.jpeg",
    "assets/img/ganador11.jpeg",
    "assets/img/ganador12.jpeg",
  ];
  currentIndex = 0;
  isCollapsed = true;
  constructor() {}
  targetDate = new Date("2025-07-29T00:00:00"); // Fecha de tu sorteo
  intervalId: any;

  days: number = 0;
  hours: number = 0;
  minutes: number = 0;
  seconds: number = 0;
  selectedImage: string | null = null;

  isScrolled = false;

  @HostListener("window:scroll", [])
  onWindowScroll() {
    const nav = document.getElementById("navbar-top");
    const offset = window.pageYOffset || document.documentElement.scrollTop;

    if (offset > 50) {
      nav?.classList.add("scrolled");
      nav?.classList.remove("navbar-transparent");
    } else {
      nav?.classList.remove("scrolled");
      nav?.classList.add("navbar-transparent");
    }
  }

  openModal(img: string) {
    this.selectedImage = img;
  }

  closeModal() {
    this.selectedImage = null;
  }

  updateCountdown() {
    const now = new Date().getTime();
    const distance = this.targetDate.getTime() - now;

    if (distance <= 0) {
      this.days = this.hours = this.minutes = this.seconds = 0;
      clearInterval(this.intervalId);
      return;
    }

    this.days = Math.floor(distance / (1000 * 60 * 60 * 24));
    this.hours = Math.floor(
      (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
    );
    this.minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    this.seconds = Math.floor((distance % (1000 * 60)) / 1000);
  }

  ngOnInit() {
    var body = document.getElementsByTagName("body")[0];
    body.classList.add("landing-page");
    this.updateCountdown();
    setInterval(() => {
      this.currentIndex = (this.currentIndex + 1) % this.images.length;
    }, 3000); // Cambia cada 3 segundos
    this.intervalId = setInterval(() => this.updateCountdown(), 1000);
    var canvas: any = document.getElementById("chartBig");
    var ctx = canvas.getContext("2d");
    var gradientFill = ctx.createLinearGradient(0, 350, 0, 50);
    gradientFill.addColorStop(0, "rgba(228, 76, 196, 0.0)");
    gradientFill.addColorStop(1, "rgba(228, 76, 196, 0.14)");
    var chartBig = new Chart(ctx, {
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
            backgroundColor: gradientFill,
            borderColor: "#e44cc4",
            borderWidth: 2,
            borderDash: [],
            borderDashOffset: 0.0,
            pointBackgroundColor: "#e44cc4",
            pointBorderColor: "rgba(255,255,255,0)",
            pointHoverBackgroundColor: "#be55ed",
            //pointHoverBorderColor:'rgba(35,46,55,1)',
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
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: "#fff",
            titleColor: "#ccc",
            bodyColor: "#666",
            bodySpacing: 4,
            padding: 12,
            mode: "nearest",
            intersect: false,
            position: "nearest",
          },
        },
        scales: {
          y: {
            ticks: {
              display: false,
              color: "#9a9a9a",
              padding: 20,
            },
            suggestedMin: 0,
            suggestedMax: 350,
            grid: {
              display: false, // Oculta la cuadrícula completamente
              color: "rgba(0,0,0,0)", // También puedes dejar las líneas invisibles si `display: true`
              lineWidth: 0, // Alternativa: no dibuja líneas
            },
          },
          x: {
            ticks: {
              color: "#9a9a9a",
              padding: 20,
            },
            grid: {
              display: false, // Oculta la cuadrícula completamente
              color: "rgba(0,0,0,0)", // También puedes dejar las líneas invisibles si `display: true`
              lineWidth: 0, // Alternativa: no dibuja líneas
            },
          },
        },
      },
    });
  }
  ngOnDestroy() {
    clearInterval(this.intervalId);
    var body = document.getElementsByTagName("body")[0];
    body.classList.remove("landing-page");
  }

  cerrarMenu() {
    console.log('Cerrar menú clickeado');
    this.isCollapsed = true;
  }

}
