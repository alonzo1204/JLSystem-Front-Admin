import {
  Component,
  HostListener,
  OnDestroy,
  OnInit
} from "@angular/core";

import {
  Router,
  RouterModule
} from "@angular/router";

import { CommonModule } from "@angular/common";

import { SecurityAuthService } from "@core/services/auth.service";


type ClientData = {
  id?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  imageUrl?: string;

  [key: string]: any;
};


@Component({
  selector: "app-header",

  standalone: true,

  imports: [
    CommonModule,
    RouterModule
  ],

  templateUrl: "./header.component.html",

  styleUrls: [
    "./header.component.scss"
  ]
})
export class HeaderComponent implements OnInit, OnDestroy {


  /* =====================================================
     HEADER
  ===================================================== */

  isScrolled = false;


  /* =====================================================
     DROPDOWNS
  ===================================================== */

  servicesDropdownOpen = false;

  userDropdownOpen = false;

  mobileMenuOpen = false;


  /* =====================================================
     AUTH
  ===================================================== */

  isLoggedIn = false;

  clientData: ClientData = {};


  constructor(
    private router: Router,
    private auth: SecurityAuthService
  ) { }


  /* =====================================================
     INIT
  ===================================================== */

  ngOnInit(): void {

    this.syncAuthState();

    window.addEventListener(
      "storage",
      this.onStorage
    );

    this.updateScrollState();

  }


  /* =====================================================
     DESTROY
  ===================================================== */

  ngOnDestroy(): void {

    window.removeEventListener(
      "storage",
      this.onStorage
    );

  }


  /* =====================================================
     STORAGE
  ===================================================== */

  private onStorage = (
    event: StorageEvent
  ): void => {

    if (
      !event.key ||
      [
        "token",
        "role",
        "clientData",
        "clientToken"
      ].includes(event.key)
    ) {

      this.syncAuthState();

    }

  };


  /* =====================================================
     AUTH
  ===================================================== */

  private syncAuthState(): void {

    const token =
      localStorage.getItem("token") ||
      localStorage.getItem("clientToken");


    const role =
      (
        localStorage.getItem("role") ||
        ""
      ).toLowerCase();


    this.isLoggedIn =
      !!token &&
      !this.auth.isTokenExpired() &&
      (
        role === "client" ||
        role === "admin"
      );


    try {

      this.clientData =
        JSON.parse(
          localStorage.getItem(
            "clientData"
          ) || "{}"
        ) || {};

    } catch {

      this.clientData = {};

    }

  }


  /* =====================================================
     SCROLL
  ===================================================== */

  @HostListener(
    "window:scroll",
    []
  )
  onWindowScroll(): void {

    this.updateScrollState();

  }


  private updateScrollState(): void {

    const offset =
      window.pageYOffset ||
      document.documentElement.scrollTop ||
      0;


    this.isScrolled =
      offset > 40;

  }


  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.closeDropdowns();
    this.mobileMenuOpen = false;
  }


  /* =====================================================
     CLICK FUERA
  ===================================================== */

  @HostListener(
    "document:click",
    ["$event"]
  )
  onDocumentClick(
    event: MouseEvent
  ): void {

    const target =
      event.target as HTMLElement;


    if (
      !target.closest(
        ".jl-header-dropdown"
      )
    ) {

      this.servicesDropdownOpen = false;

    }


    if (
      !target.closest(
        ".jl-header-user"
      )
    ) {

      this.userDropdownOpen = false;

    }

  }


  /* =====================================================
     SERVICIOS
  ===================================================== */

  toggleServicesDropdown(): void {

    this.servicesDropdownOpen =
      !this.servicesDropdownOpen;


    if (
      this.servicesDropdownOpen
    ) {

      this.userDropdownOpen = false;

    }

  }


  /* =====================================================
     USUARIO
  ===================================================== */

  toggleUserDropdown(): void {

    this.userDropdownOpen =
      !this.userDropdownOpen;


    if (
      this.userDropdownOpen
    ) {

      this.servicesDropdownOpen = false;

    }

  }


  /* =====================================================
     CERRAR MENUS
  ===================================================== */

  closeDropdowns(): void {

    this.servicesDropdownOpen = false;

    this.userDropdownOpen = false;

  }


  /* =====================================================
     PROFILE TAB ACTIVA
  ===================================================== */

  isServicePage(): boolean {
    return /^\/(product|new-motorcycles|used-motorcycles|questions)(?![\w-])/.test(
      this.router.url
    );
  }


  isProfileTab(
    tab: "qrs" | "tickets"
  ): boolean {

    const tree =
      this.router.parseUrl(
        this.router.url
      );


    const path =
      tree.root.children["primary"]
        ?.segments
        .map(segment => segment.path)
        .join("/") || "";


    const currentTab =
      tree.queryParams["tab"];


    return (
      path === "profile" &&
      currentTab === tab
    );

  }


  /* =====================================================
     LOGOUT
  ===================================================== */

  logout(): void {

    this.auth.logout(false);


    this.isLoggedIn = false;

    this.clientData = {};


    this.closeDropdowns();


    this.router.navigate([
      "/home"
    ]);

  }


  /* =====================================================
     NOMBRE
  ===================================================== */

  get firstNameOnly(): string {

    return (
      this.clientData.firstName ||
      ""
    )
      .split(" ")[0] ||
      "";

  }


  get lastNameOnly(): string {

    return (
      this.clientData.lastName ||
      ""
    )
      .split(" ")[0] ||
      "";

  }

}