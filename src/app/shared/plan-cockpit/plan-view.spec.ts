import type { Plan } from "@/app/models/plan.model";
import { toPlanViews } from "./plan-view";

const plan = (data: Partial<Plan>) =>
  ({ id: 1, code: "X", name: "Plan", interval: "month", intervalCount: 1, currency: "PEN", ...data }) as Plan;

describe("toPlanViews", () => {
  const views = toPlanViews([
    plan({ id: 4, name: "Plan 1000cc Superbike", interval: "year", price: "50.00" as unknown as number }),
    plan({ id: 1, name: "Plan 125cc Rider", price: "5.00" as unknown as number }),
    plan({ id: 2, name: "Plan 300cc Street", interval: "quarter", price: 13 }),
  ]);

  it("ordena por duración y saca la cilindrada del nombre", () => {
    expect(views.map(({ id, cc, name }) => [id, cc, name])).toEqual([
      [1, 125, "125cc Rider"], [2, 300, "300cc Street"], [4, 1000, "1000cc Superbike"],
    ]);
  });

  it("calcula el ahorro frente a pagar mes a mes", () => {
    expect(views.map(({ saving }) => saving)).toEqual([0, 2, 10]);
    expect(views[2].perMonth).toBe(4.17);
  });

  it("indica en cuántos sorteos se duplican los tickets", () => {
    expect(views.map(({ doubles }) => doubles)).toEqual([1, 3, 12]);
  });

  it("acepta los planes que guardan los meses en intervalCount", () => {
    expect(toPlanViews([plan({ interval: "year", intervalCount: 12, price: 50 })])[0].months).toBe(12);
  });

  it("no inventa ahorro sin plan mensual ni cilindrada sin cc", () => {
    const [only] = toPlanViews([plan({ name: "Plan Familiar", interval: "year", price: 50 })]);
    expect([only.saving, only.cc, only.gear]).toEqual([0, null, "Familiar"]);
  });
});
