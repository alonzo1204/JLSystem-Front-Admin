import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  OnInit,
  inject,
  DestroyRef,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router } from "@angular/router";
import {
  NgbDropdownModule,
  NgbModal,
  NgbModalModule,
  NgbOffcanvasModule,
} from "@ng-bootstrap/ng-bootstrap";
import { Store } from "@ngrx/store";
import { SimplebarAngularModule } from "simplebar-angular";
import { LogoBoxComponent } from "@components/logo-box.component";
import { changetheme } from "@/store/layout/layout-action";
import type { LayoutState } from "@/store/layout/layout-reducers";
import { getLayoutColor } from "@/store/layout/layout-selector";
import { logout } from "@/store/authentication/authentication.actions";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { firstValueFrom } from "rxjs";

@Component({
  selector: "app-topbar",
  standalone: true,
  imports: [
    CommonModule,
    NgbOffcanvasModule,
    NgbDropdownModule,
    SimplebarAngularModule,
    NgbModalModule,
    LogoBoxComponent,
  ],
  templateUrl: "./topbar.component.html",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styles: ``,
})
export class TopbarComponent implements OnInit {
  @Input() title!: string;
  @Input() subTitle!: string;
  @Output() settingsButtonClicked = new EventEmitter<void>();
  @Output() mobileMenuButtonClicked = new EventEmitter<void>();

  username = "Usuario";
  color!: string;

  private modalService = inject(NgbModal);
  private router = inject(Router);
  private store = inject(Store);
  private destroyRef = inject(DestroyRef); // ✅ necesario para takeUntilDestroyed

  ngOnInit(): void {
    // username desde localStorage (admin o client)
    const storedUser = localStorage.getItem("username");
    if (storedUser) {
      this.username = storedUser;
    } else {
      try {
        const client = JSON.parse(localStorage.getItem("clientData") || "{}");
        if (client?.firstName || client?.lastName) {
          this.username = [client.firstName, client.lastName]
            .filter(Boolean)
            .join(" ");
        }
      } catch {}
    }

    // escucha cambios de theme sin fugas (✅ pasamos DestroyRef)
    this.store
      .select("layout")
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data: LayoutState) => (this.color = data.LAYOUT_THEME));
  }

  open(content: TemplateRef<any>) {
    this.modalService.open(content, { size: "lg" });
  }

  settingMenu() {
    this.settingsButtonClicked.emit();
  }

  toggleMobileMenu() {
    this.mobileMenuButtonClicked.emit();
  }

  async changeTheme() {
    const current =
      document.documentElement.getAttribute("data-bs-theme") ?? "light";
    const next = current === "light" ? "dark" : "light";
    this.store.dispatch(changetheme({ color: next }));
    // toma el valor confirmado desde el store (por si hay side effects)
    const color = await firstValueFrom(this.store.select(getLayoutColor));
    document.documentElement.setAttribute("data-bs-theme", color);
  }

  logout() {
    // dispara acción global (si tienes efectos)
    this.store.dispatch(logout());

    // cleanup defensivo
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("email");
    localStorage.removeItem("username");
    localStorage.removeItem("clientData");
    localStorage.removeItem("clientToken"); // compat viejo

    // redirige al login admin
    this.router.navigate(["/admin"]);
  }
}
