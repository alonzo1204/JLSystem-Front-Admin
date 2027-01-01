import { firstValueFrom } from "rxjs";
import { SendEntryQrPayload, UserService } from "@core/services/user.service";
import { User } from "@/app/models/user.model";

type Ticket = SendEntryQrPayload["tickets"][number];

/** Aviso si el correo con los números de sorteo no salió al validar; null si salió */
export function raffleEmailProblem(response: any): string | null {
  const email = response?.raffleEmail;
  // Sin destinatarios no es una falla: la compra se registró sin correo
  if (!email?.attempted || email.sent || !email.recipients?.length) return null;
  return `La compra quedó validada, pero no se pudo enviar el correo con los números a ${email.recipients.join(", ")}.`;
}

/** Envía las entradas QR de una compra. Devuelve qué falló, o null. */
export async function sendQrTickets(
  userService: UserService,
  user: User,
  eventName: string,
  tickets: Ticket[],
  expected: number
): Promise<string | null> {
  const problems: string[] = [];
  const missing = expected - tickets.length;
  if (missing > 0) {
    problems.push(`No se pudo crear el PDF de ${missing} de ${expected} entradas.`);
  }

  const email = user.email?.trim();
  if (!tickets.length) {
    problems.push("No se envió ningún correo.");
  } else if (!email) {
    problems.push(
      "La compra no tiene correo: descarga las entradas y entrégalas por otro medio."
    );
  } else {
    try {
      await firstValueFrom(
        userService.sendEntryQrEmail({
          email,
          fullName: `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim(),
          eventName,
          customMessage:
            "Tus entradas ya están disponibles. Ábrelas con los botones de este correo.",
          tickets,
        })
      );
    } catch {
      problems.push(
        `Las entradas se crearon, pero no se pudo enviar el correo a ${email}.`
      );
    }
  }
  return problems.length ? problems.join("\n") : null;
}
