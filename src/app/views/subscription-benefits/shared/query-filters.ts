import { inject } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { BenefitFilters } from "@/app/models/subscription-benefit.model";

/** Filtros de una lista, con los valores iniciales de la URL. */
export function queryFilters(...keys: string[]): BenefitFilters {
  const query = inject(ActivatedRoute).snapshot.queryParamMap;
  return Object.fromEntries(keys.map((key) => [key, query.get(key)]));
}
