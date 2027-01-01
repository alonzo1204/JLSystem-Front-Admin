import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { FirebaseApp } from "@angular/fire/app";
import { provideRouter } from "@angular/router";
import { ClientSessionService } from "@core/services/client-session.service";
import { CompleteProfileComponent } from "./complete-profile.component";

describe("Registro con Google o Facebook", () => {
  let http: HttpTestingController;
  let start: jasmine.Spy;

  beforeEach(() => {
    start = jasmine.createSpy("start").and.resolveTo();
    TestBed.configureTestingModule({
      imports: [CompleteProfileComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: FirebaseApp, useValue: {} },
        { provide: ClientSessionService, useValue: { start } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  const open = () => {
    const fixture = TestBed.createComponent(CompleteProfileComponent);
    fixture.componentRef.setInput("account", {
      provider: "google",
      idToken: "id-token",
      profile: { email: "ana@example.com", firstName: "Ana", lastName: "Prueba", imageUrl: null },
    });
    fixture.detectChanges();
    fixture.componentInstance.form.patchValue({ phone: "987654321" });
    return fixture;
  };

  ["", "1234567", "abcdefgh"].forEach((dni) =>
    it(`con el DNI «${dni}» no crea la cuenta`, () => {
      const fixture = open();
      fixture.componentInstance.form.patchValue({ dni });
      fixture.componentInstance.save();
      fixture.detectChanges();
      http.expectNone(() => true);
      expect(start).not.toHaveBeenCalled();
      expect(fixture.nativeElement.textContent).toContain("Sin él no podemos crear tu cuenta");
    })
  );

  const chooseCe = (fixture: ReturnType<typeof open>) => {
    const radio: HTMLInputElement = fixture.nativeElement.querySelector('input[type=radio][value="CE"]');
    radio.click();
    fixture.detectChanges();
  };

  ["", "1234567", "1234567890123"].forEach((number) =>
    it(`con el carné «${number}» no crea la cuenta`, () => {
      const fixture = open();
      chooseCe(fixture);
      fixture.componentInstance.form.patchValue({ dni: number });
      fixture.componentInstance.save();
      fixture.detectChanges();
      http.expectNone(() => true);
      expect(fixture.nativeElement.textContent).toContain("Escribe el número de tu carné");
    })
  );

  it("con carné de extranjería crea la cuenta y conserva los ceros", () => {
    const fixture = open();
    chooseCe(fixture);
    const field: HTMLInputElement = fixture.nativeElement.querySelector("#social-dni");
    field.value = "001 234 567";
    field.dispatchEvent(new Event("input"));
    fixture.componentInstance.save();
    const request = http.expectOne((req) => req.url.endsWith("/clients/google/register"));
    expect(request.request.body.dni).toBe("001234567");
    request.flush({ token: "t", client: { firstName: "Ana" } });
  });

  it("al volver a DNI no queda el carné recortado", () => {
    const fixture = open();
    chooseCe(fixture);
    fixture.componentInstance.form.patchValue({ dni: "001234567" });
    expect(fixture.componentInstance.form.controls.dni.valid).toBeTrue();
    fixture.nativeElement.querySelector('input[type=radio][value="DNI"]').click();
    expect(fixture.componentInstance.form.controls.dni.value).toBe("");
    expect(fixture.componentInstance.form.controls.dni.valid).toBeFalse();
  });

  it("con el DNI completo crea la cuenta e inicia sesión", () => {
    const fixture = open();
    fixture.componentInstance.form.patchValue({ dni: "12345678" });
    fixture.componentInstance.save();
    const request = http.expectOne((req) => req.url.endsWith("/clients/google/register"));
    expect(request.request.body).toEqual(
      jasmine.objectContaining({ idToken: "id-token", dni: "12345678" })
    );
    request.flush({ token: "t", client: { firstName: "Ana" } });
    expect(start).toHaveBeenCalled();
  });
});
