import { Injectable, inject, isDevMode, signal } from "@angular/core";
import { FirebaseApp } from "@angular/fire/app";
import { environment } from "../../../environments/environments";

export type SocialProvider = "google" | "facebook";

export interface SocialProfile {
  /** Facebook puede no entregarlo: entonces se pide */
  email: string | null;
  firstName: string;
  lastName: string;
  imageUrl: string | null;
}

/** Identidad confirmada a la que todavía le falta el DNI para ser una cuenta */
export interface PendingSocialAccount {
  provider: SocialProvider;
  idToken: string;
  profile: SocialProfile;
}

export const PROVIDER_NAMES: Record<SocialProvider, string> = {
  google: "Google",
  facebook: "Facebook",
};

/** El usuario cerró la ventana: no es un error que mostrar */
export class SocialCancelledError extends Error {}

@Injectable({ providedIn: "root" })
export class SocialAuthService {
  private readonly app = inject(FirebaseApp);
  private sdk?: ReturnType<SocialAuthService["load"]>;

  /** En desarrollo se ven todos; en la web, solo los ya configurados */
  readonly providers: SocialProvider[] = isDevMode()
    ? ["google", "facebook"]
    : (environment.socialProviders as SocialProvider[]);

  /** Solo en memoria: al recargar o salir no queda nada a medias */
  readonly pending = signal<PendingSocialAccount | null>(null);

  /** Correo por confirmar; "" si no se conoce y null si no hay nada pendiente */
  readonly unconfirmedEmail = signal<string | null>(null);

  /** Se llama al abrir la pantalla: si el SDK carga tras el clic, el navegador bloquea la ventana */
  preload(): void {
    this.sdk ??= this.load();
    this.sdk.catch(() => (this.sdk = undefined));
  }

  async signIn(provider: SocialProvider): Promise<string> {
    if (this.isEmbeddedBrowser()) {
      throw new Error(
        `Esta app no permite entrar con ${PROVIDER_NAMES[provider]}. Abre la página en Chrome o Safari, o usa tu correo.`
      );
    }

    try {
      this.preload();
      const { sdk, auth } = await this.sdk!;
      const social =
        provider === "google"
          ? new sdk.GoogleAuthProvider()
          : new sdk.FacebookAuthProvider();
      if (provider === "facebook") social.addScope("email");
      social.setCustomParameters(
        provider === "google" ? { prompt: "select_account" } : { display: "popup" }
      );

      const { user } = await sdk.signInWithPopup(auth, social);
      const idToken = await user.getIdToken();
      // La sesión la lleva nuestro servidor, no Firebase
      await sdk.signOut(auth);
      return idToken;
    } catch (error) {
      throw this.translate(error, provider);
    }
  }

  private async load() {
    const sdk = await import("@angular/fire/auth");
    const auth = sdk.initializeAuth(this.app, {
      persistence: sdk.inMemoryPersistence,
      popupRedirectResolver: sdk.browserPopupRedirectResolver,
    });
    auth.languageCode = "es";
    return { sdk, auth };
  }

  /** Google rechaza el acceso dentro de los navegadores de estas apps */
  private isEmbeddedBrowser(): boolean {
    return /FBAN|FBAV|FB_IAB|Instagram|musical_ly|BytedanceWebview/i.test(
      navigator.userAgent
    );
  }

  private translate(error: unknown, provider: SocialProvider): Error {
    const name = PROVIDER_NAMES[provider];
    const code = (error as { code?: string })?.code ?? "";
    switch (code) {
      case "auth/popup-closed-by-user":
      case "auth/cancelled-popup-request":
      case "auth/user-cancelled":
        return new SocialCancelledError();
      case "auth/popup-blocked":
        return new Error(
          `Tu navegador bloqueó la ventana de ${name}. Permite las ventanas emergentes e inténtalo de nuevo.`
        );
      case "auth/account-exists-with-different-credential":
        return new Error(
          "Ese correo ya tiene una cuenta. Entra con tu contraseña o con la opción que usaste antes."
        );
      case "auth/network-request-failed":
        return new Error("No hay conexión. Revisa tu internet e inténtalo de nuevo.");
      default:
        console.error(`Acceso con ${name}:`, error);
        return new Error(
          `El acceso con ${name} no está disponible por ahora. Usa tu correo y contraseña.`
        );
    }
  }
}
