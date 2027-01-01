import { Component, DestroyRef, ElementRef, HostListener, OnDestroy, OnInit, computed, inject, signal, viewChild } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink, RouterOutlet } from "@angular/router";
import { Store } from "@ngrx/store";
import { filter } from "rxjs";
import { MENU_GROUPS, MenuItemType } from "@common/menu-meta";
import { SecurityAuthService } from "@core/services/auth.service";
import { PendingPaymentsService } from "@core/services/pending-payments.service";
import { VehicleSubmissionService } from "@core/services/vehicle-submission.service";
import { logout } from "@/store/authentication/authentication.actions";

/** Pantallas con botón «Agregar» en la barra superior */
interface AdminView {
  openAdd?: () => void;
}

@Component({
  selector: "app-main-layout",
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  templateUrl: "./main-layout.component.html",
})
export class MainLayoutComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly auth = inject(SecurityAuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly pending = inject(PendingPaymentsService);
  readonly submissions = inject(VehicleSubmissionService);

  private readonly main = viewChild.required<ElementRef<HTMLElement>>("main");
  private readonly tabs = viewChild.required<ElementRef<HTMLElement>>("tabs");

  readonly year = new Date().getFullYear();
  readonly groups = this.visibleGroups();
  readonly username = this.readUsername();

  readonly view = signal<AdminView | null>(null);
  readonly accountOpen = signal(false);
  private readonly url = signal(this.router.url);

  readonly group = computed(
    () =>
      this.groups.find((group) => group.items.some((item) => this.isActive(item))) ??
      this.groups[0]
  );

  ngOnInit(): void {
    // El panel siempre es oscuro
    document.documentElement.setAttribute("data-bs-theme", "dark");
    document.documentElement.classList.add("adm-on");

    this.pending.load();
    this.submissions.loadCounts();
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.url.set(this.router.url);
        this.accountOpen.set(false);
        this.main().nativeElement.scrollTop = 0;
        this.showActiveTab();
      });
    this.showActiveTab();
  }

  ngOnDestroy(): void {
    document.documentElement.classList.remove("adm-on");
  }

  isActive(item: MenuItemType): boolean {
    const path = this.url().split(/[?#]/)[0];
    return path === item.url || path.startsWith(`${item.url}/`);
  }

  onActivate(component: AdminView): void {
    // El outlet se activa mientras se pinta la plantilla
    queueMicrotask(() => this.view.set(component));
  }

  toggleAccount(event: MouseEvent): void {
    event.stopPropagation();
    this.accountOpen.update((open) => !open);
  }

  @HostListener("document:click")
  @HostListener("document:keydown.escape")
  closeAccount(): void {
    this.accountOpen.set(false);
  }

  logout(): void {
    this.store.dispatch(logout());
    this.router.navigate(["/admin"]);
  }

  /** En celular las secciones se deslizan: deja a la vista la actual */
  private showActiveTab(): void {
    setTimeout(() => {
      const tabs = this.tabs().nativeElement;
      const active = tabs.querySelector<HTMLElement>(".is-active");
      if (active) tabs.scrollLeft = active.offsetLeft - tabs.offsetLeft - 40;
    });
  }

  private visibleGroups() {
    const role = this.auth.getRole() ?? "guest";
    return MENU_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
    })).filter((group) => group.items.length);
  }

  private readUsername(): string {
    const stored = localStorage.getItem("username");
    if (stored) return stored;
    try {
      const client = JSON.parse(localStorage.getItem("clientData") || "{}");
      return [client?.firstName, client?.lastName].filter(Boolean).join(" ") || "Usuario";
    } catch {
      return "Usuario";
    }
  }
}
