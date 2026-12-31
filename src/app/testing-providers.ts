import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter } from "@angular/router";
import { NgbActiveOffcanvas } from "@ng-bootstrap/ng-bootstrap";
import { provideStore } from "@ngrx/store";
import { rootReducer } from "@/store";

/** Solo para pruebas: lo que app.config.ts da a los componentes, sin red real. */
export const TESTING_PROVIDERS = [
  provideHttpClient(),
  provideHttpClientTesting(),
  provideRouter([]),
  provideNoopAnimations(),
  provideStore(rootReducer),
  NgbActiveOffcanvas,
];
