import { Component, inject } from "@angular/core";
import { WelcomeService } from "./welcome.service";

const COLORS = ["#d00a11", "#ffffff", "#2a3fd0"];

/** Bienvenida a pantalla completa al iniciar sesión o registrarse */
@Component({
  selector: "app-welcome",
  standalone: true,
  template: `
    @if (service.state(); as state) {
      <div class="welcome" [class]="'is-' + state.phase" role="status">
        <i class="panel is-blue"></i>
        <i class="panel is-red"></i>
        <i class="panel is-black"></i>

        @if (state.phase === "lights") {
          <div class="lights" aria-hidden="true">
            @for (light of lights; track light) {
              <i [style.--n]="light"></i>
            }
          </div>
        }

        @if (state.phase === "go" || state.phase === "out") {
          @if (state.kind === "register") {
            <div class="confetti" aria-hidden="true">
              @for (piece of confetti; track $index) {
                <i
                  [style.--x]="piece.x"
                  [style.--y]="piece.y"
                  [style.--r]="piece.r"
                  [style.--d]="piece.d"
                  [style.background]="piece.color"
                ></i>
              }
            </div>
          }
          <div class="message">
            <img src="assets/img/logoJL.webp" alt="" width="120" height="120" />
            <p class="title">
              {{ state.kind === "register" ? "¡Ya estás en carrera" : "¡Hola" }}{{ state.name ? ", " + state.name : "" }}!
            </p>
            @if (state.kind === "register") {
              <p class="note">Tu cuenta está lista.</p>
            }
            <i class="flag" aria-hidden="true"></i>
          </div>
        }
      </div>
    }
  `,
  styleUrl: "./welcome.component.scss",
})
export class WelcomeComponent {
  readonly service = inject(WelcomeService);
  readonly lights = [0, 1, 2, 3, 4];
  readonly confetti = Array.from({ length: 36 }, (_, i) => ({
    x: `${Math.round(Math.random() * 100 - 50)}vw`,
    y: `${Math.round(-20 - Math.random() * 45)}vh`,
    r: `${Math.round(Math.random() * 900 - 450)}deg`,
    d: `${Math.round(Math.random() * 180)}ms`,
    color: COLORS[i % COLORS.length],
  }));
}
