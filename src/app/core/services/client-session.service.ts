import { Injectable, inject } from "@angular/core";
import { Router } from "@angular/router";
import { WelcomeKind, WelcomeService } from "@/app/shared/welcome/welcome.service";

export interface ClientSession {
  token: string;
  /** Cuenta creada sin sesión: falta confirmar el correo */
  needsVerification?: boolean;
  email?: string;
  client?: { firstName?: string; [key: string]: unknown };
}

/** Guarda la sesión del cliente y lo lleva a su destino con la bienvenida */
@Injectable({ providedIn: "root" })
export class ClientSessionService {
  private readonly router = inject(Router);
  private readonly welcome = inject(WelcomeService);

  start(session: ClientSession, kind: WelcomeKind, returnUrl?: string | null): Promise<void> {
    localStorage.setItem("token", session.token);
    localStorage.setItem("role", this.roleOf(session.token));
    if (session.client) {
      localStorage.setItem("clientData", JSON.stringify(session.client));
    }

    return this.welcome.play(kind, session.client?.firstName, () =>
      this.router.navigateByUrl(returnUrl || "/home")
    );
  }

  private roleOf(token: string): string {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return String(payload?.role || "client").toLowerCase();
    } catch {
      return "client";
    }
  }
}
