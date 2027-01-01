const COLORS = ["#d00a11", "#ffffff", "#3b55ff", "#f2b632"];

interface Piece {
  x: number; y: number; vx: number; vy: number; w: number; h: number;
  turn: number; spin: number; flip: number; color: string;
}

/** Confeti en un canvas: sale de los dos costados hacia el centro y cae */
export class Confetti {
  private pieces: Piece[] = [];
  private frame = 0;
  private last = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {}

  burst(amount: number): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (this.canvas.width !== Math.round(width * ratio) || this.canvas.height !== Math.round(height * ratio)) {
      this.canvas.width = Math.round(width * ratio);
      this.canvas.height = Math.round(height * ratio);
    }
    const reach = Math.min(width, 1300);
    for (let i = 0; i < amount; i++) {
      const side = i % 2 ? 1 : -1;
      const size = 6 + Math.random() * 8;
      this.pieces.push({
        x: width / 2 + side * reach * 0.47,
        y: height * 0.72,
        vx: -side * reach * (0.12 + Math.random() * 0.75),
        vy: -height * (0.75 + Math.random() * 0.85),
        w: size,
        h: size * (0.45 + Math.random() * 0.9),
        turn: Math.random() * 6.3,
        spin: (Math.random() - 0.5) * 12,
        flip: Math.random() * 6.3,
        color: COLORS[i % COLORS.length],
      });
    }
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.draw);
    }
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.pieces = [];
  }

  private readonly draw = (now: number): void => {
    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;
    const dt = Math.min(0.04, Math.max(0, now - this.last) / 1000);
    this.last = now;
    const ratio = this.canvas.width / this.canvas.clientWidth || 1;
    const height = this.canvas.height / ratio;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const drag = Math.exp(-1.5 * dt);
    for (const piece of this.pieces) {
      piece.vx *= drag;
      piece.vy = piece.vy * drag + height * 1.15 * dt;
      piece.x += piece.vx * dt;
      piece.y += piece.vy * dt;
      piece.turn += piece.spin * dt;
      piece.flip += 9 * dt;
      ctx.setTransform(ratio, 0, 0, ratio, piece.x * ratio, piece.y * ratio);
      ctx.rotate(piece.turn);
      ctx.scale(1, Math.cos(piece.flip));
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
    }
    this.pieces = this.pieces.filter(({ y }) => y < height + 20);
    this.frame = this.pieces.length ? requestAnimationFrame(this.draw) : 0;
  };
}
