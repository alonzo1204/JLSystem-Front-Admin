import { Injectable, signal } from "@angular/core";

export type WelcomeKind = "login" | "register";
export type WelcomePhase = "in" | "lights" | "go" | "out";

export interface WelcomeState {
  kind: WelcomeKind;
  phase: WelcomePhase;
  name: string;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

@Injectable({ providedIn: "root" })
export class WelcomeService {
  readonly state = signal<WelcomeState | null>(null);

  /**
   * Cubre la pantalla, ejecuta `whileCovered` (el cambio de página) y la destapa.
   * Al registrarse, antes se encienden y apagan las luces de partida.
   */
  async play(
    kind: WelcomeKind,
    name = "",
    whileCovered: () => unknown = () => undefined
  ): Promise<void> {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phase = (value: WelcomePhase) =>
      this.state.set({ kind, name: name.trim().split(/\s+/)[0] ?? "", phase: value });

    try {
      phase("in");
      await wait(calm ? 50 : 520);
      if (kind === "register" && !calm) {
        phase("lights");
        await wait(1350);
      }
      phase("go");
      await whileCovered();
      await wait(kind === "register" ? 1500 : 850);
      phase("out");
      await wait(calm ? 50 : 520);
    } finally {
      this.state.set(null);
    }
  }
}
