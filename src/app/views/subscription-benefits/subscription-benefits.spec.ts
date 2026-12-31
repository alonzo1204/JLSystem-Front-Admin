import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { ApplicationRef, Type } from "@angular/core";
import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
} from "@angular/core/testing";
import {
  ActivatedRoute,
  Router,
  convertToParamMap,
  provideRouter,
} from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { NgbConfig, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { environment } from "@environment/environments";
import { SecurityAuthService } from "@core/services/auth.service";
import { MENU_ITEMS } from "@common/menu-meta";
import { BenefitsDashboardComponent } from "./pages/benefits-dashboard.component";
import { BenefitsEventComponent } from "./pages/benefits-event.component";
import { BenefitsNotificationsComponent } from "./pages/benefits-notifications.component";
import { BenefitsPurchasesComponent } from "./pages/benefits-purchases.component";
import { BenefitsReprocessComponent } from "./pages/benefits-reprocess.component";
import { BenefitsReviewsComponent } from "./pages/benefits-reviews.component";
import { BenefitsTasksComponent } from "./pages/benefits-tasks.component";
import { SUBSCRIPTION_BENEFITS_ROUTES } from "./subscription-benefits.route";

const API = `${environment.apiUrl}/subscriptions/benefits`;
const EVENT_API = `${environment.apiUrl}/subscriptions/retroactive-event`;
const EVENT = { id: 7, name: "Sorteo A", eventCode: "A7" };

const automation = (over: object = {}) => ({
  automationEnabled: true,
  schemaReady: true,
  operational: true,
  blockReason: null,
  changedByAdminId: 1,
  changedAt: "2026-12-30T15:00:00.000Z",
  ...over,
});
const current = (over: object = {}) => ({ event: EVENT, ...automation(over) });
const page = (rows: object[], count = rows.length) => ({
  count,
  limit: 25,
  offset: 0,
  rows,
});

describe("Beneficios de suscripciones", () => {
  let http: HttpTestingController;
  let queryParams: Record<string, string>;

  beforeEach(() => {
    queryParams = {};
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: SecurityAuthService,
          useValue: { getToken: () => "token-de-prueba" },
        },
        {
          provide: ActivatedRoute,
          useFactory: () => ({
            snapshot: { queryParamMap: convertToParamMap(queryParams) },
          }),
        },
      ],
    });
    TestBed.inject(NgbConfig).animation = false;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    TestBed.inject(NgbModal).dismissAll();
    http.verify();
  });

  function create<T>(type: Type<T>): ComponentFixture<T> {
    const fixture = TestBed.createComponent(type);
    fixture.detectChanges();
    return fixture;
  }
  const text = (fixture: ComponentFixture<unknown>): string => {
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent ?? "";
  };
  const get = (url: string): TestRequest =>
    http.expectOne((req) => req.method === "GET" && req.url === url);

  // Modal de confirmación real
  const modal = (): HTMLElement =>
    document.querySelector<HTMLElement>("app-confirm-action")!;
  const submit = (): HTMLButtonElement =>
    modal().querySelector<HTMLButtonElement>("button[type=submit]")!;
  function render(): void {
    tick();
    TestBed.inject(ApplicationRef).tick();
  }
  function typeReason(value: string): void {
    render();
    const input = modal().querySelector("textarea")!;
    input.value = value;
    input.dispatchEvent(new Event("input"));
    render();
  }

  describe("resumen", () => {
    const counts = {
      tasks: { PENDING: 2, RUNNING: 0, DONE: 0, REVIEW: 0, SKIPPED: 0, FAILED: 3 },
      reviews: { OPEN: 4, RESOLVED: 0, DISMISSED: 0 },
      notifications: { PENDING: 0, SENDING: 0, SENT: 9, FAILED: 1, UNCERTAIN: 5, SKIPPED: 0 },
    };
    const dashboard = (over: object = {}) => ({
      event: EVENT,
      automation: automation({ adminSchemaReady: true }),
      purchases: {
        total: 100,
        eligible: 60,
        withBonus: 40,
        potentiallyEligibleWithoutBonus: 20,
        byStatus: {},
        withoutBonusByDiagnosis: { NO_TASK: 20, TASK_FAILED: 0 },
      },
      tickets: { original: 300, originalValidated: 280, bonus: 120 },
      subscriptions: { consumedBenefit: 35 },
      ...counts,
      blockReasons: [{ status: "BLOCKED", reason: "LIMIT_EXHAUSTED", count: 6 }],
      ...over,
    });

    it("carga con la sesión, refresca cada 30 s y se detiene al salir", fakeAsync(() => {
      const fixture = create(BenefitsDashboardComponent);
      tick(0);
      const first = get(`${API}/dashboard`);
      expect(first.request.headers.get("Authorization")).toBe("Bearer token-de-prueba");

      // Con una consulta en curso no se lanza otra
      fixture.componentInstance.refresh();
      tick(30_000);
      http.expectNone(`${API}/dashboard`);

      first.flush(dashboard());
      const shown = text(fixture);
      ["Sorteo A", "Sistema operativo", "300", "120", "35"].forEach((value) =>
        expect(shown).toContain(value)
      );

      tick(30_000);
      get(`${API}/dashboard`).flush(null, { status: 500, statusText: "Error" });
      expect(text(fixture)).toContain("Se muestran los últimos datos");

      fixture.destroy();
      tick(60_000);
      http.expectNone(`${API}/dashboard`);
    }));

    it("sin evento muestra el estado vacío", fakeAsync(() => {
      const fixture = create(BenefitsDashboardComponent);
      tick(0);
      get(`${API}/dashboard`).flush(
        dashboard({
          event: null,
          automation: automation({ operational: false, blockReason: "NO_EVENT_SELECTED" }),
          purchases: null,
          tickets: null,
          subscriptions: null,
          blockReasons: [],
        })
      );
      const shown = text(fixture);
      expect(shown).toContain("Evento no seleccionado");
      expect(shown).toContain("Elegir evento");
      fixture.destroy();
    }));

    it("distingue automatización deshabilitada, bloqueo y esquema", fakeAsync(() => {
      const fixture = create(BenefitsDashboardComponent);
      const cases: [object, string][] = [
        [{ automationEnabled: false, operational: false }, "Automatización deshabilitada"],
        [{ operational: false, blockReason: "EVENT_CLOSED" }, "Evento bloqueado"],
        [{ schemaReady: false, operational: false }, "Esquema no preparado"],
      ];
      for (const [state, label] of cases) {
        tick(30_000);
        get(`${API}/dashboard`).flush(dashboard({ automation: automation(state) }));
        expect(text(fixture)).toContain(label);
      }
      fixture.destroy();
    }));
  });

  describe("compras", () => {
    it("filtra con espera, vuelve a la página 1 y pagina en el servidor", fakeAsync(() => {
      queryParams = { benefitStatus: "BLOCKED" };
      const fixture = create(BenefitsPurchasesComponent);
      const first = get(`${API}/purchases`);
      expect(first.request.params.get("benefitStatus")).toBe("BLOCKED");
      expect(first.request.params.has("dni")).toBeFalse();
      first.flush(page([], 60));

      const { list, filters } = fixture.componentInstance;
      list.goTo(3);
      const third = get(`${API}/purchases`);
      expect(third.request.params.get("offset")).toBe("50");
      third.flush(page([], 60));

      filters["dni"] = "1234";
      list.filterChanged();
      tick(200);
      filters["dni"] = " 12345678 ";
      list.filterChanged();
      tick(399);
      http.expectNone(`${API}/purchases`);
      tick(1);
      const filtered = get(`${API}/purchases`);
      expect(filtered.request.params.get("dni")).toBe("12345678");
      expect(filtered.request.params.get("offset")).toBe("0");
      filtered.flush(page([]));
    }));

    it("sin evento no lo presenta como un error", () => {
      const fixture = create(BenefitsPurchasesComponent);
      get(`${API}/purchases`).flush(
        { code: "NO_EVENT_SELECTED", message: "x" },
        { status: 409, statusText: "Conflict" }
      );
      expect(text(fixture)).toContain("No hay un evento seleccionado");
      expect(fixture.nativeElement.querySelector(".alert-danger")).toBeNull();
    });
  });

  describe("reproceso", () => {
    const summary = {
      evaluated: 2,
      alreadyDuplicated: 1,
      pendingValidation: 0,
      blocked: 0,
      review: 0,
      notEligible: 0,
      failed: 0,
      bonusTickets: 3,
      newUsages: 1,
      reviewReasons: {},
    };
    const item = (purchaseId: number, outcome: string, reason: string | null = null) => ({
      purchaseId, outcome, reason, requiresReview: false, reviewReason: null,
      subscriptionId: 5, eligibility: null, bonusUserId: null, bonusTickets: 3,
      consumesNewUsage: true,
    });
    const preview = {
      simulation: true,
      scope: "CLIENT",
      event: EVENT,
      summary: { ...summary, eligible: 1 },
      subscriptions: [
        { subscriptionId: 5, duplicationLimit: 3, currentUsed: 1, projectedUsed: 2 },
      ],
      purchases: [item(41, "ELIGIBLE")],
      nextAfterPurchaseId: null as number | null,
    };

    function simulate(over: object = {}) {
      queryParams = { dni: "12345678" };
      const fixture = create(BenefitsReprocessComponent);
      get(EVENT_API).flush(current());
      fixture.componentInstance.simulate();
      const request = http.expectOne(`${API}/reprocess/preview`);
      expect(request.request.body).toEqual({ eventId: 7, dni: "12345678" });
      request.flush({ ...preview, ...over });
      fixture.detectChanges();
      return fixture;
    }

    it("simular no ejecuta, y cambiar el destino invalida la simulación", () => {
      const fixture = simulate();
      http.expectNone(`${API}/reprocess`);
      expect(text(fixture)).toContain("Resultado de la simulación");

      fixture.componentInstance.targetValue = "87654321";
      fixture.componentInstance.invalidate();
      fixture.componentInstance.execute();
      expect(fixture.componentInstance.preview).toBeNull();
      expect(modal()).toBeNull();
    });

    it("exige motivo, envía una sola vez y muestra el resultado parcial", fakeAsync(() => {
      const fixture = simulate({ nextAfterPurchaseId: 41 });
      fixture.componentInstance.execute();
      render();
      expect(submit().disabled).toBeTrue();
      typeReason("Caso revisado");
      submit().click();
      submit().click();
      render();
      expect(submit().disabled).toBeTrue();

      get(EVENT_API).flush(current());
      const request = http.expectOne(`${API}/reprocess`);
      expect(request.request.body).toEqual({
        eventId: 7,
        dni: "12345678",
        reason: "Caso revisado",
      });
      request.flush({
        ...preview,
        simulation: false,
        auditId: 9,
        stoppedBy: null,
        summary: { ...summary, applied: 1, failed: 1 },
        purchases: [item(41, "APPLIED"), item(42, "ERROR", "INTERNAL_ERROR")],
        nextAfterPurchaseId: 42,
      });
      render();
      const shown = text(fixture);
      expect(shown).toContain("Resultado parcial");
      expect(shown).toContain("#42");
      expect(shown).toContain("Simular el siguiente grupo");
      // El siguiente grupo no se ejecuta solo, y repetir exige simular
      expect(fixture.componentInstance.preview).toBeNull();
    }));

    it("si el evento cambió después de simular, no ejecuta y pide otra simulación", fakeAsync(() => {
      const fixture = simulate();
      fixture.componentInstance.execute();
      typeReason("Caso revisado");
      submit().click();
      const other = current({ event: { ...EVENT, id: 8 } });
      get(EVENT_API).flush(other);
      http.expectNone(`${API}/reprocess`);
      get(EVENT_API).flush(other);
      render();
      expect(fixture.componentInstance.preview).toBeNull();
      expect(text(fixture)).toContain("Vuelve a simular");
    }));

    it("si el servidor rechaza el evento, también invalida la simulación", fakeAsync(() => {
      const fixture = simulate();
      fixture.componentInstance.execute();
      typeReason("Caso revisado");
      submit().click();
      get(EVENT_API).flush(current());
      http.expectOne(`${API}/reprocess`).flush(
        { code: "EVENT_NOT_SELECTED", currentEventId: 8 },
        { status: 409, statusText: "Conflict" }
      );
      get(EVENT_API).flush(current());
      render();
      expect(fixture.componentInstance.preview).toBeNull();
      expect(text(fixture)).toContain("Vuelve a simular");
    }));
  });

  describe("tareas", () => {
    const task = (over: object = {}) => ({
      id: 3, subscriptionId: 5, source: "SUBSCRIPTION_ACTIVATED", status: "FAILED",
      outcome: null, eventId: 7, attempts: 5, runAt: "2026-12-30T15:00:00.000Z",
      lastError: "Tiempo agotado", evaluated: 2, applied: 1, failed: 1,
      client: { id: 1, firstName: "Ana", lastName: "Paz", dni: "12345678" },
      retryable: true, ...over,
    });

    function open(automationEnabled: boolean) {
      const fixture = create(BenefitsTasksComponent);
      get(`${API}/tasks`).flush(
        page([task(), task({ id: 4, status: "RUNNING" }), task({ id: 5, retryable: false })])
      );
      get(EVENT_API).flush(current({ automationEnabled }));
      return fixture;
    }

    it("solo reintenta lo permitido y avisa si queda en espera", fakeAsync(() => {
      const fixture = open(false);
      const { canRetry, list } = fixture.componentInstance;
      expect(list.rows.map((row) => canRetry.call(fixture.componentInstance, row))).toEqual([
        true, false, false,
      ]);

      fixture.componentInstance.retry(list.rows[0]);
      typeReason("Se corrigió la causa");
      expect(modal().textContent).toContain("quedará en espera");
      submit().click();
      const request = http.expectOne(`${API}/tasks/3/retry`);
      expect(request.request.body).toEqual({ eventId: 7, reason: "Se corrigió la causa" });
      request.flush({ task: task({ status: "PENDING" }), automationEnabled: false });
      get(`${API}/tasks`).flush(page([]));
      render();
      expect(text(fixture)).toContain("quedó en espera");
    }));

    it("con revisiones abiertas ofrece ir a ellas", fakeAsync(() => {
      const fixture = open(true);
      fixture.componentInstance.retry(fixture.componentInstance.list.rows[0]);
      typeReason("Se corrigió la causa");
      submit().click();
      http.expectOne(`${API}/tasks/3/retry`).flush(
        { code: "TASK_HAS_OPEN_REVIEWS", reviewIds: [8] },
        { status: 409, statusText: "Conflict" }
      );
      render();
      expect(text(fixture)).toContain("tiene revisiones abiertas");
      expect(modal()).toBeNull();
    }));
  });

  it("cierra una revisión con nota y avisa que no genera tickets", fakeAsync(() => {
    const review = {
      id: 8, purchaseId: 41, reason: "LIMIT_EXHAUSTED", source: "x", status: "OPEN",
      occurrences: 2, recurredAfterClosure: true, updatedAt: "2026-12-30T15:00:00.000Z",
      purchase: null, client: null, lastClosure: null,
    };
    const fixture = create(BenefitsReviewsComponent);
    get(`${API}/reviews`).flush(page([review]));
    expect(text(fixture)).toContain("Reapareció tras cerrarse");

    fixture.componentInstance.close(fixture.componentInstance.list.rows[0], "RESOLVED");
    typeReason("abc");
    expect(submit().disabled).toBeTrue();
    expect(modal().textContent).toContain("no genera tickets");
    typeReason("Causa corregida");
    submit().click();
    const request = http.expectOne(`${API}/reviews/8/close`);
    expect(request.request.body).toEqual({ status: "RESOLVED", note: "Causa corregida" });
    request.flush({ ...review, status: "RESOLVED", audits: [] });
    get(`${API}/reviews`).flush(page([]));
    render();
  }));

  it("reenviar un aviso sin confirmar exige aceptar el posible duplicado", fakeAsync(() => {
    const row = {
      id: 6, purchaseId: 41, clientId: 1, status: "UNCERTAIN", attempts: 1,
      sentAt: null, lastError: null,
    };
    const fixture = create(BenefitsNotificationsComponent);
    get(`${API}/notifications`).flush(page([row, { ...row, id: 7, status: "SENT" }]));
    const { list } = fixture.componentInstance;
    expect(fixture.componentInstance.canRetry(list.rows[1])).toBeFalse();

    fixture.componentInstance.retry(list.rows[0]);
    typeReason("El cliente no lo recibió");
    expect(submit().disabled).toBeTrue();
    modal().querySelector<HTMLInputElement>("input[type=checkbox]")!.click();
    render();
    submit().click();
    http.expectOne(`${API}/notifications/6/retry`).flush({ id: 6, status: "PENDING" });
    get(`${API}/notifications`).flush(page([]));
    render();
  }));

  it("elegir el evento requiere selección y confirmación explícitas", fakeAsync(() => {
    const event = (id: number, over: object = {}) => ({
      id, name: `E${id}`, status: true, raffleMode: "INCREMENTAL_POOL",
      raffleStatus: "ACTIVE", endDate: "2999-01-01", ...over,
    });
    const fixture = create(BenefitsEventComponent);
    get(EVENT_API).flush(current());
    get(`${environment.apiUrl}/events`).flush([
      event(10),
      event(9, { raffleStatus: "DRAWN" }),
      event(8, { endDate: "2020-01-01" }),
      event(7),
    ]);
    const component = fixture.componentInstance;
    expect(component.options.map((option) => option.id)).toEqual([10]);
    expect(component.chosen).toBeNull();
    expect(text(fixture)).toContain("SUBSCRIPTION_RETROACTIVE_ENABLED");

    component.chosen = component.options[0];
    component.select();
    render();
    http.expectNone(EVENT_API);
    submit().click();
    const request = http.expectOne((req) => req.method === "PUT");
    expect(request.request.body).toEqual({ eventId: 10 });
    request.flush({ code: "QR_ONLY_EVENT", message: "x" }, { status: 409, statusText: "Conflict" });
    render();
    expect(text(fixture)).toContain("El evento es solo QR");

    component.select();
    render();
    submit().click();
    http
      .expectOne((req) => req.method === "PUT")
      .flush(current({ event: event(10) }));
    render();
    expect(component.current?.event?.id).toBe(10);
  }));

  it("muestra la sesión vencida y la falta de permiso sin detalles internos", () => {
    const fixture = create(BenefitsPurchasesComponent);
    const cases: [number, string][] = [
      [401, "sesión venció"],
      [403, "No tienes permiso"],
      [503, "En mantenimiento"],
      [500, "No se pudo cargar la lista"],
    ];
    for (const [status, expected] of cases) {
      get(`${API}/purchases`).flush(
        { message: "En mantenimiento" },
        { status, statusText: "Error" }
      );
      expect(text(fixture)).toContain(expected);
      fixture.componentInstance.list.reload();
    }
    get(`${API}/purchases`).flush(page([]));
  });
});

describe("Acceso a beneficios", () => {
  for (const [role, url] of [
    ["admin", "/subscription-benefits/event"],
    ["seller", "/home"],
    [null, "/login"],
  ] as const) {
    it(`con rol ${role} termina en ${url}`, async () => {
      TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          provideRouter([
            { path: "subscription-benefits", children: SUBSCRIPTION_BENEFITS_ROUTES },
            { path: "**", children: [] },
          ]),
          {
            provide: SecurityAuthService,
            useValue: {
              getToken: () => "t",
              isAuthenticated: () => role !== null,
              getRole: () => role,
              buildLoginUrlTree: (router: Router) => router.createUrlTree(["/login"]),
            },
          },
        ],
      });
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl("/subscription-benefits/event").catch(() => null);
      expect(TestBed.inject(Router).url).toBe(url);
    });
  }

  it("el menú solo lo muestra a administradores", () => {
    const item = MENU_ITEMS.find((entry) => entry.key === "subscription-benefits");
    expect(item?.roles).toEqual(["admin"]);
  });
});
