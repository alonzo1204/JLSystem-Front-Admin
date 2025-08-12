import { inject, Inject, Injectable } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { catchError, exhaustMap, map, of } from "rxjs";
import {
  login,
  loginFailure,
  loginSuccess,
  logout,
  logoutSuccess,
} from "./authentication.actions";
import { SecurityAuthService } from "@core/services/auth.service";
import { tap } from "rxjs/operators";

@Injectable()
export class AuthenticationEffects {
  private actions$ = inject(Actions);

  constructor(
    private authService: SecurityAuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(login),
      exhaustMap(({ email, password }) =>
        this.authService.login(email, password).pipe(
          map((res) => {
            const returnUrl =
              this.route.snapshot.queryParams["returnUrl"] || "/events";
            this.router.navigateByUrl(returnUrl);

            const user = {
              id: this.authService.getUserId() || "",
              role: this.authService.getUserRole() as "admin" | "client",
              email,
            };

            return loginSuccess({ user });
          }),
          catchError((error) =>
            of(loginFailure({ error: error.error.message }))
          )
        )
      )
    )
  );

  logout$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(logout),
        tap(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("role");
          localStorage.removeItem("email");
          localStorage.removeItem("username");
          localStorage.removeItem("clientData");
          localStorage.removeItem("clientToken"); // compat viejo
          this.router.navigate(["/admin"]);
        })
      ),
    { dispatch: false }
  );
}
