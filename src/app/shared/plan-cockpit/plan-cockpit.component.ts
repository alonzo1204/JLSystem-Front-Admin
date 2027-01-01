import {
  Component, DestroyRef, ElementRef, EventEmitter, Input, Output, afterNextRender, computed, effect, inject, signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { PlanService } from "@core/services/plan.service";
import { PlanView, soles, toPlanViews } from "./plan-view";

/** Recorrido de la aguja, en grados desde la vertical */
const SWEEP = 120;
const AUTO_MS = 3200;
const COUNT_MS = 900;

/**
 * Tacómetro para elegir plan: cada plan es una marcha.
 * En el home cambia solo hasta que lo tocan; en la página de planes lleva al pago.
 */
@Component({
  selector: "app-plan-cockpit",
  standalone: true,
  imports: [RouterLink],
  templateUrl: "./plan-cockpit.component.html",
  styleUrl: "./plan-cockpit.component.scss",
})
export class PlanCockpitComponent {
  @Input() home = false;
  /** Plan con el que se abre; si no, el más largo */
  @Input() startId = 0;
  @Output() plansReady = new EventEmitter<PlanView[]>();
  @Output() planChange = new EventEmitter<PlanView>();
  @Output() subscribe = new EventEmitter<PlanView>();

  private readonly service = inject(PlanService);

  readonly plans = signal<PlanView[]>([]);
  readonly status = signal<"loading" | "ready" | "error">("loading");
  /** -1: motor apagado, la aguja parte de cero */
  readonly index = signal(-1);
  readonly plan = computed(() => this.plans()[this.index()] ?? null);
  /** 0 a 1: qué tan acelerado está el tablero */
  readonly power = computed(() =>
    this.plan() ? ((this.index() + 1) / this.plans().length) * 0.96 : 0
  );
  readonly angle = computed(() => -SWEEP + this.power() * SWEEP * 2);

  readonly soles = soles;
  readonly count = signal({ cc: 0, price: 0 });
  readonly ticks = Array.from({ length: 41 }, (_, i) => ({ angle: -SWEEP + i * 6, long: i % 5 === 0 }));
  readonly marks = computed(() => {
    const plans = this.plans();
    return plans.map((plan, i) => {
      const angle = ((-SWEEP + ((i + 1) / plans.length) * 0.96 * SWEEP * 2) * Math.PI) / 180;
      return { text: plan.cc ?? "", x: 200 + 112 * Math.sin(angle), y: 200 - 112 * Math.cos(angle) };
    });
  });

  readonly accepted = signal(false);
  readonly missing = signal(false);

  private held = false;
  private visible = false;
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private frame = 0;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const plan = this.plan();
      if (!plan) return;
      this.planChange.emit(plan);
      this.countTo(plan);
    });

    afterNextRender(() => {
      this.load();
      const observer = new IntersectionObserver(
        ([entry]) => {
          this.visible = entry.isIntersecting;
          this.start();
        },
        { threshold: 0.35 }
      );
      observer.observe(host.nativeElement);
      const timer = this.home && !this.calm ? window.setInterval(() => this.next(), AUTO_MS) : 0;
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearInterval(timer);
        cancelAnimationFrame(this.frame);
      });
    });
  }

  load(): void {
    this.status.set("loading");
    this.service.getActivePlans().subscribe({
      next: (plans) => {
        this.plans.set(toPlanViews(plans));
        this.status.set("ready");
        this.plansReady.emit(this.plans());
        this.start();
      },
      error: () => this.status.set("error"),
    });
  }

  choose(index: number): void {
    this.held = true;
    this.index.set(index);
  }

  accept(value: boolean): void {
    this.accepted.set(value);
    if (value) this.missing.set(false);
  }

  go(terms: HTMLInputElement): void {
    if (!this.accepted()) {
      this.missing.set(true);
      terms.focus();
      return;
    }
    this.subscribe.emit(this.plan()!);
  }

  /** Arranca al verse: así nadie se pierde la primera acelerada */
  private start(): void {
    const plans = this.plans();
    if (!plans.length || this.index() >= 0 || !(this.visible || this.calm)) return;
    const wanted = plans.findIndex(({ id }) => id === Number(this.startId));
    this.index.set(this.home ? 0 : wanted >= 0 ? wanted : plans.length - 1);
  }

  private next(): void {
    if (this.held || !this.visible || document.hidden || this.index() < 0) return;
    this.index.update((index) => (index + 1) % this.plans().length);
  }

  private countTo(plan: PlanView): void {
    cancelAnimationFrame(this.frame);
    const to = { cc: plan.cc ?? 0, price: plan.price };
    if (this.calm) {
      queueMicrotask(() => this.count.set(to));
      return;
    }
    let from: { cc: number; price: number } | null = null;
    let begin = 0;
    const step = (now: number) => {
      from ??= this.count();
      begin ||= now;
      const t = Math.min(1, (now - begin) / COUNT_MS);
      const ease = 1 - (1 - t) ** 3;
      this.count.set(
        t === 1
          ? to
          : {
              cc: Math.round(from.cc + (to.cc - from.cc) * ease),
              price: Math.round(from.price + (to.price - from.price) * ease),
            }
      );
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}
