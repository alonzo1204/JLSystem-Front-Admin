import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { SecurityAuthService } from "@core/services/auth.service";
import type { VehicleSubmission } from "@/app/models/vehicle-submission.model";
import { VehicleSubmissionService } from "./vehicle-submission.service";

const item = (data: Partial<VehicleSubmission>) =>
  ({ id: 1, status: "PENDING", revision: 1, clientSeenAt: null, ...data }) as VehicleSubmission;

describe("VehicleSubmissionService", () => {
  let service: VehicleSubmissionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SecurityAuthService, useValue: { getToken: () => "t" } },
      ],
    });
    service = TestBed.inject(VehicleSubmissionService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it("cuenta como novedad solo las respuestas sin leer", () => {
    service.loadMine().subscribe();
    http.expectOne((req) => req.url.endsWith("/vehicle-submissions/mine")).flush([
      item({ id: 1 }),
      item({ id: 2, status: "APPROVED" }),
      item({ id: 3, status: "REJECTED" }),
      item({ id: 4, status: "APPROVED", clientSeenAt: "2026-12-31" }),
      item({ id: 5, status: "WITHDRAWN" }),
    ]);
    expect(service.news().map(({ id }) => id)).toEqual([2, 3]);
  });

  it("aprueba y rechaza indicando la versión revisada", () => {
    service.approve(item({ id: 9, revision: 4 })).subscribe();
    const approve = http.expectOne((req) => req.url.endsWith("/9/approve"));
    expect(approve.request.body).toEqual({ revision: 4 });
    expect(approve.request.headers.get("Authorization")).toBe("Bearer t");
    approve.flush({});

    service.reject(item({ id: 9, revision: 4 }), "Fotos borrosas").subscribe();
    const reject = http.expectOne((req) => req.url.endsWith("/9/reject"));
    expect(reject.request.body).toEqual({ revision: 4, reason: "Fotos borrosas" });
    reject.flush({});
  });

  it("corrige con PUT y crea con POST", () => {
    service.send({} as never, 7).subscribe();
    expect(http.expectOne((req) => req.url.endsWith("/7")).request.method).toBe("PUT");
    service.send({} as never).subscribe();
    expect(http.expectOne((req) => req.url.endsWith("/vehicle-submissions")).request.method).toBe("POST");
  });
});
