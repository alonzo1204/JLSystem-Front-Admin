import type { Routes } from "@angular/router";
import { MotoDetailComponent } from "./moto-detail.component";
import { MotoListComponent } from "./moto-list.component";
import { MotosComponent } from "./motos.component";

export const MOTOS_ROUTES: Routes = [
  {
    path: "",
    component: MotosComponent,
    children: [
      { path: "", component: MotoListComponent },
      { path: ":id", component: MotoDetailComponent },
    ],
  },
];
