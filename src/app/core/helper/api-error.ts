import { HttpErrorResponse } from "@angular/common/http";

type ErrorBody = Record<string, unknown>;

function bodyOf(error: unknown): ErrorBody {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  return body && typeof body === "object" ? (body as ErrorBody) : {};
}

const textOf = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

/** Código estable del backend. El comportamiento se decide con él. */
export function apiErrorCode(error: unknown): string | null {
  return textOf(bodyOf(error)["code"]);
}

/** Datos adicionales que acompañan al código, sin validar. */
export function apiErrorData(error: unknown): Readonly<ErrorBody> {
  return bodyOf(error);
}

/** Texto para mostrar. Según la ruta, el backend lo envía en message o error. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const status = error instanceof HttpErrorResponse ? error.status : null;

  if (status === 0) return "No hay conexión con el servidor.";
  if (status === 401) return "Tu sesión venció. Vuelve a iniciar sesión.";
  if (status === 403) return "No tienes permiso para realizar esta acción.";

  // El texto de un 500 puede contener detalles internos
  if (status !== null && status >= 500 && status !== 503) return fallback;

  const body = bodyOf(error);
  return textOf(body["message"]) ?? textOf(body["error"]) ?? fallback;
}
