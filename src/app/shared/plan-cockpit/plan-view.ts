import type { Plan } from "@/app/models/plan.model";

/** Plan listo para mostrarse, con lo que se puede calcular de sus datos */
export interface PlanView {
  id: number;
  name: string;
  /** Cilindrada del nombre: "Plan 125cc Rider" → 125 */
  cc: number | null;
  /** Lo corto para los botones: "125" o el nombre si no tiene cilindrada */
  gear: string;
  price: number;
  months: number;
  duration: string;
  perMonth: number;
  /** Cuánto menos cuesta que pagar el plan mensual durante el mismo tiempo */
  saving: number;
  /** Sorteos en los que se duplican los tickets */
  doubles: number;
}

const MONTHS: Record<Plan["interval"], number> = { week: 0.25, month: 1, quarter: 3, semester: 6, year: 12 };

/** Igual que LIMIT_BY_INTERVAL en utils/subscriptionEligibility.js del back */
const DOUBLES: Record<Plan["interval"], number> = { week: 0, month: 1, quarter: 3, semester: 6, year: 12 };

/** Algunos planes antiguos guardan en intervalCount los meses y no la cantidad de periodos */
function monthsOf({ interval, intervalCount }: Plan): number {
  const count = Number(intervalCount) || 1;
  const unit = MONTHS[interval] ?? 1;
  return unit >= 3 && [3, 6, 12].includes(count) ? count : unit * count;
}

export function toPlanViews(plans: Plan[]): PlanView[] {
  const views = plans.map((plan) => {
    const months = monthsOf(plan);
    const price = Number(plan.price) || 0;
    const cc = Number(/(\d+)\s*cc/i.exec(plan.name)?.[1]) || null;
    return {
      id: plan.id!,
      name: plan.name.replace(/^plan\s+/i, ""),
      cc,
      gear: cc ? String(cc) : plan.name.replace(/^plan\s+/i, ""),
      price,
      months,
      duration: months < 1 ? "1 semana" : months === 1 ? "1 mes" : `${months} meses`,
      perMonth: months > 1 ? Math.round((price / months) * 100) / 100 : price,
      saving: 0,
      doubles: DOUBLES[plan.interval] ?? 0,
    };
  });
  const monthly = views.find((plan) => plan.months === 1);
  for (const plan of views) {
    if (monthly && plan.months > 1) {
      plan.saving = Math.max(0, Math.round((monthly.price * plan.months - plan.price) * 100) / 100);
    }
  }
  return views.sort((a, b) => a.months - b.months || a.price - b.price);
}

export const soles = (value: number) =>
  `S/ ${value.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`;
