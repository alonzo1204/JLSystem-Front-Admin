import { Component, ViewEncapsulation } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { FooterComponent } from "@/app/shared/footer/footer.component";
import { HeaderComponent } from "@/app/shared/header/header.component";

/** Marco de motos nuevas y seminuevas. Sus páginas y piezas usan los estilos de aquí (prefijo mt-) */
@Component({
  selector: "app-motos",
  standalone: true,
  imports: [HeaderComponent, FooterComponent, RouterOutlet],
  template: `
    <app-header></app-header>
    <main class="mt"><router-outlet /></main>
    <app-footer></app-footer>
  `,
  styleUrls: ["../../../styles-landing.scss", "./motos.component.scss"],
  encapsulation: ViewEncapsulation.None,
})
export class MotosComponent {}
