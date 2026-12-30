import {
  ApplicationConfig,
  importProvidersFrom,
  isDevMode,
  provideZoneChangeDetection,
} from "@angular/core";
import { provideRouter, withViewTransitions } from "@angular/router";
import { provideStoreDevtools } from "@ngrx/store-devtools";
import { BrowserAnimationsModule } from "@angular/platform-browser/animations";

import { routes } from "./app.routes";
import { provideStore } from "@ngrx/store";
import { rootReducer } from "@/store";
import { localStorageSyncReducer } from "@/store/layout/layout-reducers";
import { provideEffects } from "@ngrx/effects";
import { AuthenticationEffects } from "@/store/authentication/authentication.effects";
import {
  HTTP_INTERCEPTORS,
  provideHttpClient,
  withFetch,
} from "@angular/common/http";
import { DecimalPipe } from "@angular/common";
import { CookieService } from "ngx-cookie-service";
import { BrowserModule } from "@angular/platform-browser";
import { AuthInterceptor } from "@/app/interceptors/auth.interceptor";
import { SecurityAuthInterceptor } from "@/app/interceptors/securityAuth.interceptor";

export const appConfig: ApplicationConfig = {
  providers: [
    DecimalPipe,
    CookieService,
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withViewTransitions({ skipInitialTransition: true })
    ),
    provideStore(rootReducer, { metaReducers: [localStorageSyncReducer] }),
    importProvidersFrom(BrowserAnimationsModule, BrowserModule),
    provideStoreDevtools({ maxAge: 25, logOnly: !isDevMode() }),
    provideEffects(AuthenticationEffects),
    provideHttpClient(withFetch()),
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: SecurityAuthInterceptor,
      multi: true,
    },
  ],
};
