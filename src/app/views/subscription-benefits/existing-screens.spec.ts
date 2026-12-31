import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { NgbActiveModal, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { environment } from "@environment/environments";
import { CampaignService } from "@core/services/campaign.service";
import { FirebaseStorageService } from "@core/services/firebase-storage.service";
import { Event as EventModel } from "@/app/models/event.model";
import { Subscription } from "@/app/models/subscription.model";
import { User } from "@/app/models/user.model";
import { EditEventComponent } from "@views/events/components/edit-events/edit-events.component";
import { PlansComponent } from "@views/plans/plans.component";
import { RegisteredUsersComponent } from "@views/registered-users/registered-users.component";
import { EditSubscribedUsersComponent } from "@views/subscribed-users/components/edit-subscribed-users/edit-subscribed-users.component";
import { SubscribedUsersComponent } from "@views/subscribed-users/subscribed-users.component";
import { ListUsersComponent } from "@views/users/components/list-users/list-users.component";
import { UsersComponent } from "@views/users/users.component";

const API = environment.apiUrl;
const CONFLICT = { status: 409, statusText: "Conflict" };

describe("Pantallas existentes con las reglas de beneficios", () => {
  let http: HttpTestingController;
  const activeModal = jasmine.createSpyObj<NgbActiveModal>("modal", ["close", "dismiss"]);

  beforeEach(() => {
    activeModal.close.calls.reset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NgbActiveModal, useValue: activeModal },
        { provide: FirebaseStorageService, useValue: {} },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  describe("editar suscripción", () => {
    const subscription = {
      id: 5, clientId: 1, planId: 2, status: "active", autoRenew: false,
      // 29 de diciembre en Lima, 30 en UTC
      startAt: "2026-12-30T03:00:00.000Z", duplicationLimit: 5, duplicationUsed: 2,
    } as Subscription;
    const url = `${API}/subscriptions/5`;

    function open() {
      const fixture = TestBed.createComponent(EditSubscribedUsersComponent);
      fixture.componentInstance.subscription = subscription;
      fixture.detectChanges();
      return fixture;
    }
    const decision = {
      code: "DUPLICATION_COMPENSATION_DECISION_REQUIRED",
      currentLimit: 5, previousPlanLimit: 3, newPlanLimit: 6, currentCompensation: 2,
      duplicationUsed: 2, minLimit: 6, maxLimit: 12,
    };

    it("envía solo lo que cambió, para no recalcular el periodo", () => {
      const { componentInstance: form } = open();
      expect(form.formData.startAt).toBe("2026-12-29");
      form.save();
      expect(activeModal.close).toHaveBeenCalled();

      form.formData.autoRenew = true;
      form.save();
      const request = http.expectOne(url);
      expect(request.request.body).toEqual({ autoRenew: true });
      request.flush({});
    });

    it("muestra la compensación y solo cambia el plan con el límite confirmado", () => {
      const fixture = open();
      const form = fixture.componentInstance;
      form.formData.planId = 3;
      form.save();
      const first = http.expectOne(url);
      expect(first.request.body).toEqual({ planId: 3, recalcEnd: true });
      first.flush(decision, CONFLICT);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain("Compensación actual");
      expect(form.confirmedLimit).toBe(8);

      form.confirmedLimit = 13;
      form.save();
      http.expectNone(url);

      form.confirmedLimit = 7;
      form.save();
      const second = http.expectOne(url);
      expect(second.request.body).toEqual({
        planId: 3, recalcEnd: true, confirmedDuplicationLimit: 7,
      });
      second.flush({});

      // Otro plan necesita otra decisión
      form.onPlanChange();
      expect(form.decision).toBeNull();
    });

    it("si el consumo cambió, recarga la suscripción", () => {
      const { componentInstance: form } = open();
      form.formData.planId = 3;
      form.save();
      http.expectOne(url).flush({ code: "DUPLICATION_USAGE_CHANGED" }, CONFLICT);
      http
        .expectOne(`${API}/subscriptions/client/1`)
        .flush([{ ...subscription, duplicationUsed: 3 }]);
      expect(form.errorMsg).toContain("3 de 5");
      expect(form.formData.planId).toBe(3);
    });

    it("muestra con qué suscripción se cruza", () => {
      const fixture = open();
      fixture.componentInstance.formData.startAt = "2026-12-20";
      fixture.componentInstance.save();
      const request = http.expectOne(url);
      expect(request.request.body.startAt).toBe("2026-12-20T00:00:00-05:00");
      request.flush(
        {
          code: "SUBSCRIPTION_OVERLAP_DETECTED",
          message: "Se cruza",
          overlappingSubscription: {
            id: 9, startAt: "2026-12-01T05:00:00.000Z", endAt: "2027-01-01T05:00:00.000Z",
          },
        },
        CONFLICT
      );
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain("Suscripción #9");
    });
  });

  it("validar un pago con periodos cruzados muestra el motivo", () => {
    const fixture = TestBed.createComponent(SubscribedUsersComponent);
    fixture.detectChanges();
    const lists = () =>
      ["active-clients", "pending-clients", "canceled"].forEach((path) =>
        http.expectOne(`${API}/subscriptions/${path}`).flush([])
      );
    lists();
    fixture.componentInstance.onTogglePayment({ id: 5 } as Subscription);
    http
      .expectOne(`${API}/subscriptions/5/validate-payment`)
      .flush({ code: "SUBSCRIPTION_DATE_OVERLAP", message: "Se cruza con otra" }, CONFLICT);
    lists();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain("Se cruza con otra");
  });

  describe("compras protegidas", () => {
    it("no ofrece eliminar la que tiene bonus", () => {
      const fixture = TestBed.createComponent(ListUsersComponent);
      const users = [
        { id: 1, status: true },
        { id: 2, status: true, isSubscriptionBonus: true, subscriptionBonusOfUserId: 1 },
        { id: 3, status: true },
      ] as User[];
      fixture.componentInstance.users = users;
      fixture.componentInstance.displayedUsers = users;
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;
      const removeButton = () =>
        root.querySelector<HTMLButtonElement>(".md-actions .is-danger");
      const disabledFor = (index: number) => {
        root.querySelectorAll<HTMLButtonElement>(".md-item")[index].click();
        fixture.detectChanges();
        return removeButton()?.disabled;
      };
      expect(disabledFor(0)).toBeTrue();
      expect(disabledFor(1)).withContext("bonus").toBeUndefined();
      expect(disabledFor(2)).toBeFalse();
    });

    it("al rechazarla el servidor, muestra el motivo y retira el botón", () => {
      const users = TestBed.createComponent(UsersComponent).componentInstance;
      users.userIdToDelete = 1;
      users.confirmDeleteUser({ close: () => fail("no debe cerrarse") });
      http
        .expectOne(`${API}/users/1`)
        .flush({ code: "PURCHASE_HAS_BONUS", error: "Tiene un bonus" }, CONFLICT);
      expect(users.errorMessage).toBe("Tiene un bonus");
      expect(users.deleteBlocked).toBeTrue();
    });

    it("validar un bonus no genera entradas QR", async () => {
      const users = TestBed.createComponent(UsersComponent).componentInstance;
      users.events = [{ id: 7, eventCode: "A", qrEnabled: true } as EventModel];
      users.selectedEventCode = "A";
      users.onToggleUserStatus({ id: 2, status: true, isSubscriptionBonus: true } as User);
      http.expectOne(`${API}/users/2`).flush({});
      expect(users.qrBusy.size).toBe(0);
    });
  });

  it("cliente con historial: ofrece desactivarlo", () => {
    const view = TestBed.createComponent(RegisteredUsersComponent).componentInstance;
    const close = jasmine.createSpy("close");
    spyOn(TestBed.inject(NgbModal), "open").and.returnValue({ close } as never);
    view.openDelete({ id: 1, isActive: true } as never);
    view.confirmDelete();
    http
      .expectOne(`${API}/clients/1`)
      .flush({ code: "CLIENT_HAS_HISTORY", message: "Tiene historial" }, CONFLICT);
    expect(view.hasHistory).toBeTrue();
    expect(view.errorMessage).toBe("Tiene historial");

    view.deactivationReason = "Lo pidió el cliente";
    view.deactivateClient();
    const request = http.expectOne(`${API}/clients/profile/1/deactivate`);
    expect(request.request.body).toEqual({ reason: "Lo pidió el cliente" });
    request.flush({});
    http.expectOne(`${API}/clients`).flush([]);
    expect(close).toHaveBeenCalled();
  });

  it("plan con suscripciones: ofrece desactivarlo solo si está activo", () => {
    const view = TestBed.createComponent(PlansComponent).componentInstance;
    view.planToDelete = { id: 2, isActive: false } as never;
    view.confirmDelete();
    http
      .expectOne(`${API}/plans/2`)
      .flush({ code: "PLAN_HAS_SUBSCRIPTIONS", message: "En uso" }, CONFLICT);
    expect(view.hasSubscriptions).toBeTrue();
    expect(view.errorMessage).toBe("En uso");
    view.deactivatePlan();
    http.expectNone(`${API}/plans/2/toggle`);
  });

  describe("modalidad solo QR", () => {
    const event = {
      id: 7, name: "A", startDate: "2026-12-01", endDate: "2026-12-31", price: 1,
      ticketCount: 1, ticketsPerSlot: 1, status: true, qrEnabled: true,
      accessType: "public", autoEnrollAnchor: "event_start", raffleCurrentCapacity: 100,
    } as EventModel;

    function open() {
      const fixture = TestBed.createComponent(EditEventComponent);
      fixture.componentRef.setInput("selectedEvent", { ...event });
      fixture.detectChanges();
      return fixture;
    }

    it("consulta el valor guardado y lo envía solo si cambió", () => {
      const fixture = open();
      http.expectOne(`${API}/events/7`).flush({ ...event, qrOnly: false });
      const form = fixture.componentInstance;
      form.updateEvent();
      const unchanged = http.expectOne(`${API}/events/7`);
      expect("qrOnly" in unchanged.request.body).toBeFalse();
      unchanged.flush({ error: "x" }, CONFLICT);

      form.qrOnly = true;
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain("Ya tiene números de sorteo");
      form.updateEvent();
      const changed = http.expectOne(`${API}/events/7`);
      expect(changed.request.body.qrOnly).toBeTrue();
      expect(changed.request.body.qrEnabled).toBeTrue();
      changed.flush({ code: "RAFFLE_MODE_LOCKED", error: "Ya hay números" }, CONFLICT);
      expect(form.errorMessage).toBe("Ya hay números");
    });

    it("si no se conoce, no se puede cambiar por accidente", () => {
      const form = open().componentInstance;
      http.expectOne(`${API}/events/7`).flush(null, { status: 500, statusText: "Error" });
      expect(form.qrOnly).toBeNull();
      expect(form.modalityChanged).toBeFalse();
    });
  });

  it("las campañas envían la sesión del administrador", () => {
    const campaign = TestBed.inject(CampaignService);
    [campaign.start(1), campaign.getProgress(), campaign.pause(), campaign.resume(), campaign.cancel()]
      .forEach((call) => call.subscribe());
    const requests = http.match((req) => req.url.startsWith(`${API}/campaign`));
    expect(requests.length).toBe(5);
    requests.forEach(({ request }) =>
      expect(request.headers.get("Authorization")).toMatch(/^Bearer /)
    );
  });
});
