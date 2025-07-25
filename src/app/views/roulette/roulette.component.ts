import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  ViewEncapsulation,
} from "@angular/core";
import confetti from "canvas-confetti";

@Component({
  selector: "app-roulette",
  templateUrl: "./roulette.component.html",
  styleUrls: ["../../../styles-landing.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class RouletteComponent implements OnInit {
  @ViewChild("canvas", { static: true })
  canvasRef!: ElementRef<HTMLCanvasElement>;
  tickSound = new Audio("assets/audio/tick.mp3");
  winSound = new Audio("assets/audio/win.mp3");
  letters: string[] = [
    ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    ...[
      "AA",
      "BB",
      "CC",
      "DD",
      "EE",
      "FF",
      "GG",
      "HH",
      "II",
      "JJ",
      "KK",
      "LL",
      "MM",
      "NN",
      "ÑÑ",
      "OO",
      "PP",
      "QQ",
      "RR",
      "SS",
      "TT",
      "UU",
      "VV",
      "WW",
      "XX",
    ],
  ];
  isTicking = false;
  selectedLetter: string | null = null;
  isSpinning = false;

  private ctx!: CanvasRenderingContext2D;
  private arcSize!: number;
  private spinTimeout: any;
  private startAngle = 0;
  private spinAngleStart = 0;
  private spinTime = 0;
  private spinTimeTotal = 0;
  private logoImg = new Image();
  private lastSoundIndex = -1;
  private lastTickTime = Date.now();
  private totalRotation = 0;
  private baseStartAngle = 0;
  ngOnInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext("2d")!;
    this.arcSize = (2 * Math.PI) / this.letters.length;
    this.logoImg.src = "assets/img-webp/logoJL.webp";
    this.logoImg.onload = () => {
      this.drawRoulette();
    };
    this.tickSound.volume = 0.3; // 👈 Baja el volumen del tick
    this.winSound.volume = 1.0; // Máximo para el de ganador
  }

  drawRoulette(): void {
    const canvas = this.canvasRef.nativeElement;
    const outsideRadius = 380;
    const textRadius = 340;
    const insideRadius = 100;
    const dotRadius = 4; // radio de los puntos divisores

    this.ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 🎨 Borde blanco exterior
    this.ctx.beginPath();
    this.ctx.arc(400, 400, 395, 0, Math.PI * 2);
    this.ctx.fillStyle = "#ffffff";
    this.ctx.fill();

    for (let i = 0; i < this.letters.length; i++) {
      const angle = this.startAngle + i * this.arcSize;
      const softColors = [
        "#F87171", // rojo suave
        "#FBBF24", // amarillo pastel fuerte
        "#34D399", // verde menta
        "#60A5FA", // azul medio
        "#A78BFA", // lila fuerte
        "#F472B6", // rosado alegre
        "#FB923C", // naranja suave
        "#4ADE80", // verde claro
        "#818CF8", // azul violeta
        "#FACC15", // amarillo intenso
      ];
      this.ctx.fillStyle = softColors[i % softColors.length];

      // 🎨 Dibujo del segmento
      this.ctx.beginPath();
      this.ctx.arc(400, 400, outsideRadius, angle, angle + this.arcSize, false);
      this.ctx.arc(400, 400, insideRadius, angle + this.arcSize, angle, true);
      this.ctx.fill();

      // ✏️ Texto centrado en cada segmento
      this.ctx.save();
      this.ctx.fillStyle = "white";
      this.ctx.font = "bold 18px sans-serif";
      this.ctx.translate(
        400 + Math.cos(angle + this.arcSize / 2) * textRadius,
        400 + Math.sin(angle + this.arcSize / 2) * textRadius
      );
      this.ctx.rotate(angle + this.arcSize / 2);
      this.ctx.textAlign = "center";
      this.ctx.textBaseline = "middle";
      this.ctx.fillText(this.letters[i], 0, 0);
      this.ctx.restore();

      // ⚪ Punto divisor
      const dotOffsetRadius = outsideRadius - 15; // 👈 Ajusta aquí la profundidad del punto
      const dotX = 400 + Math.cos(angle) * dotOffsetRadius;
      const dotY = 400 + Math.sin(angle) * dotOffsetRadius;
      this.ctx.beginPath();
      this.ctx.arc(dotX, dotY, dotRadius, 0, Math.PI * 2);
      this.ctx.fillStyle = "#ffffff";
      this.ctx.fill();
    }

    // ⚫ Círculo central negro
    this.ctx.beginPath();
    this.ctx.arc(400, 400, insideRadius, 0, Math.PI * 2);
    this.ctx.fillStyle = "#000000";
    this.ctx.fill();

    // 🖼️ Dibuja el logo al centro
    if (this.logoImg.complete) {
      this.ctx.save();
      const logoSize = 150;
      this.ctx.beginPath();
      this.ctx.arc(400, 400, logoSize / 2, 0, Math.PI * 2, false);
      this.ctx.clip();
      this.ctx.drawImage(
        this.logoImg,
        400 - logoSize / 2,
        400 - logoSize / 2,
        logoSize,
        logoSize
      );
      this.ctx.restore();
    }
  }

  spinWheel(): void {
    if (this.isSpinning) return;
    this.selectedLetter = null; // 🔄 Reinicia el ganador
    this.isSpinning = true;
    this.spinTime = 0;
    this.spinTimeTotal = 8000; // 8 segundos

    this.baseStartAngle = this.startAngle;
    this.totalRotation = (Math.random() * 4 + 6) * 2 * Math.PI; // entre 6 y 10 vueltas completas

    this.rotateWheel();
  }

  playTickSound(): void {
    const degrees = (this.startAngle * 180) / Math.PI + 90;
    const arcd = (this.arcSize * 180) / Math.PI;
    const currentIndex = Math.floor((360 - (degrees % 360)) / arcd);
    const now = Date.now();
    const elapsed = now - this.lastTickTime;
    const speedFactor = this.spinTime / this.spinTimeTotal;
    const minDelay = 30 + 120 * speedFactor;

    if (currentIndex !== this.lastSoundIndex && elapsed > minDelay) {
      this.tickSound.currentTime = 0;
      this.tickSound.play();

      // 🔁 Reinicia animación para que se repita
      // 👇 Forzar reinicio de la animación cada vez que pasa por un punto
      this.isTicking = false;
      setTimeout(() => {
        this.isTicking = true;
      }, 0); // ⚠️ muy importante: 0ms = reflow inmediato

      this.lastSoundIndex = currentIndex;
      this.lastTickTime = now;
    }
  }

  rotateWheel(): void {
    this.spinTime += 30;

    if (this.spinTime >= this.spinTimeTotal) {
      this.stopRotateWheel();
      return;
    }

    const progress = this.spinTime / this.spinTimeTotal;
    const easedProgress = this.easeOut(progress);
    this.startAngle = this.baseStartAngle + easedProgress * this.totalRotation;

    this.playTickSound();
    this.drawRoulette();
    this.spinTimeout = setTimeout(() => this.rotateWheel(), 30);
  }

  stopRotateWheel(): void {
    clearTimeout(this.spinTimeout);
    const degrees = (this.startAngle * 180) / Math.PI + 90;
    const correctedDegrees =
      (degrees + (this.arcSize * 180) / (2 * Math.PI)) % 360;
    const arcd = (this.arcSize * 180) / Math.PI;
    const index = Math.floor((360 - (degrees % 360)) / arcd);
    this.selectedLetter = this.letters[index];

    this.selectedLetter = this.letters[index]; // 👈 Asegúrate de que esto esté
    this.isSpinning = false;

    // 🎉 Reproduce el sonido de victoria
    this.winSound.play();

    // 🎉 Confeti desde izquierda y derecha
    confetti({ origin: { x: 0, y: 0.5 }, particleCount: 100, spread: 60 });
    confetti({ origin: { x: 1, y: 0.5 }, particleCount: 100, spread: 60 });
  }

  easeOut(t: number): number {
    return 1 - Math.pow(1 - t, 4); // frena suavemente al final
  }
}
