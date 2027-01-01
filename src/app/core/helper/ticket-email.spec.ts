import { of, throwError } from "rxjs";
import { raffleEmailProblem, sendQrTickets } from "./ticket-email";

describe("avisos de correo al validar una compra", () => {
  const ticket = { number: "A", pdfUrl: "https://x.test/a.pdf" };
  const user = { firstName: "Ana", lastName: "Ruiz", email: " ana@example.com " } as any;
  const service = (result: any) => ({
    sendEntryQrEmail: jasmine.createSpy().and.returnValue(result),
  }) as any;

  it("envía las entradas y no avisa si todo salió bien", async () => {
    const api = service(of({}));
    expect(await sendQrTickets(api, user, "E", [ticket], 1)).toBeNull();
    expect(api.sendEntryQrEmail.calls.mostRecent().args[0].email).toBe("ana@example.com");
  });

  it("avisa si falla el correo, falta un PDF o la compra no tiene correo", async () => {
    expect(await sendQrTickets(service(throwError(() => new Error())), user, "E", [ticket], 1))
      .toContain("no se pudo enviar el correo");
    expect(await sendQrTickets(service(of({})), user, "E", [ticket], 2)).toContain("1 de 2");
    const api = service(of({}));
    expect(await sendQrTickets(api, { ...user, email: null }, "E", [ticket], 1))
      .toContain("no tiene correo");
    expect(api.sendEntryQrEmail).not.toHaveBeenCalled();
  });

  it("avisa de los números solo cuando había a quién enviarlos", () => {
    const failed = { attempted: true, sent: false, recipients: ["a@example.com"] };
    expect(raffleEmailProblem({ raffleEmail: failed })).toContain("a@example.com");
    expect(raffleEmailProblem({ raffleEmail: { ...failed, recipients: [] } })).toBeNull();
    expect(raffleEmailProblem({ raffleEmail: { ...failed, sent: true } })).toBeNull();
    expect(raffleEmailProblem({})).toBeNull();
  });
});
