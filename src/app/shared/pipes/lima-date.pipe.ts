import { formatDate } from "@angular/common";
import { Pipe, PipeTransform } from "@angular/core";

/** Fecha del backend (UTC) en America/Lima, que no usa horario de verano. */
@Pipe({ name: "limaDate", standalone: true })
export class LimaDatePipe implements PipeTransform {
  transform(
    value: string | null | undefined,
    format = "dd/MM/yyyy HH:mm"
  ): string {
    return value ? formatDate(value, format, "en-US", "-0500") : "—";
  }
}
