import { Route } from "@angular/router";
import { HomeContentComponent } from "./home-content.component";

export const HOME_CONTENT_ROUTES: Route[] = [
  {
    path: "",
    component: HomeContentComponent,
    data: { roles: ["admin"] },
  },
];
