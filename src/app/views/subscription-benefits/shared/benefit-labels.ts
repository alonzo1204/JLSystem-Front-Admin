import { BenefitAutomation } from "@/app/models/subscription-benefit.model";

// Textos en español de los códigos del backend. Un código sin traducción se
// muestra tal cual: puede ser nuevo.

export interface StatusLabel {
  label: string;
  /** Clase de Bootstrap para el distintivo */
  badge: string;
  help?: string;
}

const NEUTRAL = "bg-secondary";

export const PURCHASE_STATUS: Record<string, StatusLabel> = {
  APPLIED: { label: "Con bonus", badge: "bg-success", help: "Ya recibió su bonus" },
  POTENTIALLY_ELIGIBLE: {
    label: "Podría recibir bonus",
    badge: "bg-info",
    help: "Validada y cubierta por una suscripción, pero sin bonus. Simula para confirmarlo",
  },
  PENDING_VALIDATION: {
    label: "Pago sin validar",
    badge: "bg-warning",
    help: "Primero hay que validar la compra",
  },
  BLOCKED: {
    label: "Bloqueada",
    badge: "bg-danger",
    help: "Hay suscripción, pero no puede conceder el bonus",
  },
  NOT_ELIGIBLE: {
    label: "No corresponde",
    badge: "bg-light text-dark",
    help: "No le corresponde bonus. No es un error",
  },
  REVIEW: {
    label: "En revisión",
    badge: "bg-warning",
    help: "Un administrador debe decidir el caso",
  },
};

export const OUTCOME: Record<string, StatusLabel> = {
  ELIGIBLE: { label: "Recibiría bonus", badge: "bg-info" },
  APPLIED: { label: "Bonus concedido", badge: "bg-success" },
  ALREADY_DUPLICATED: { label: "Ya tenía bonus", badge: NEUTRAL },
  PENDING_VALIDATION: PURCHASE_STATUS["PENDING_VALIDATION"],
  BLOCKED: PURCHASE_STATUS["BLOCKED"],
  REVIEW: PURCHASE_STATUS["REVIEW"],
  NOT_ELIGIBLE: PURCHASE_STATUS["NOT_ELIGIBLE"],
  ERROR: { label: "Falló", badge: "bg-danger" },
};

export const TASK_STATUS: Record<string, StatusLabel> = {
  PENDING: { label: "En cola", badge: "bg-warning" },
  RUNNING: { label: "En proceso", badge: "bg-info" },
  DONE: { label: "Terminada", badge: "bg-success" },
  REVIEW: { label: "En revisión", badge: "bg-warning" },
  SKIPPED: { label: "Omitida", badge: NEUTRAL },
  FAILED: { label: "Fallida", badge: "bg-danger" },
};

export const REVIEW_STATUS: Record<string, StatusLabel> = {
  OPEN: { label: "Abierta", badge: "bg-warning" },
  RESOLVED: { label: "Resuelta", badge: "bg-success" },
  DISMISSED: { label: "Descartada", badge: NEUTRAL },
};

export const NOTIFICATION_STATUS: Record<string, StatusLabel> = {
  PENDING: { label: "Pendiente", badge: "bg-warning" },
  SENDING: { label: "Enviando", badge: "bg-info" },
  SENT: { label: "Enviado", badge: "bg-success" },
  FAILED: { label: "Falló", badge: "bg-danger" },
  UNCERTAIN: {
    label: "Sin confirmar",
    badge: "bg-warning",
    help: "El envío se interrumpió: el correo pudo haber salido",
  },
  SKIPPED: { label: "Omitido", badge: NEUTRAL },
};

export const DIAGNOSIS: Record<string, string> = {
  EVENT_SELECTED_LATE: "El evento se eligió después de activar la suscripción",
  NO_TASK: "La suscripción se activó sin dejar tarea",
  AUTOMATION_DISABLED: "La automatización está apagada",
  TASK_PENDING: "La tarea está en cola",
  TASK_FAILED: "La tarea agotó sus intentos",
  VALIDATED_WITHOUT_BENEFIT: "Se validó sin conceder el beneficio",
};

export const SOURCE: Record<string, string> = {
  PURCHASE_VALIDATION: "Validación de la compra",
  SUBSCRIPTION_ACTIVATION: "Activación de la suscripción",
  RENEWAL_EFFECTIVE_START: "Inicio de la renovación",
  ADMIN_REPROCESS: "Reproceso administrativo",
  NOTIFICATION: "Aviso por correo",
};

export const USAGE: Record<string, string> = {
  NEW_USAGE: "Gastó un uso",
  EVENT_ALREADY_CONSUMED: "Uso ya gastado en el evento",
};

export const REASON: Record<string, string> = {
  // Evento
  NO_EVENT_SELECTED: "No hay un evento seleccionado",
  EVENT_NOT_SELECTED: "No es el evento actual",
  EVENT_NOT_FOUND: "El evento no existe",
  EVENT_CLOSED: "El evento está cerrado",
  EVENT_ENDED: "El evento terminó",
  QR_ONLY_EVENT: "El evento es solo QR",
  LEGACY_NUMBERS_ALREADY_GENERATED: "Los números ya se generaron",
  AUTHORIZED_EVENT_CHANGED: "Cambió el evento autorizado",
  // Compra
  NO_SUBSCRIPTION: "Sin suscripción que la cubra",
  NO_TICKETS: "La compra no tiene tickets",
  AUTO_ENROLLED: "Inscripción automática",
  BENEFIT_MODE_NONE: "La compra no lleva beneficio",
  PURCHASE_NOT_VALIDATED: "La compra no está validada",
  PURCHASE_EVENT_CHANGED: "La compra cambió de evento",
  TECHNICAL_ERROR: "Error técnico: se revirtió y puede repetirse",
  // Suscripción
  DUPLICATION_LIMIT_REACHED: "La suscripción no tiene usos disponibles",
  AMBIGUOUS_SUBSCRIPTION: "Hay más de una suscripción vigente",
  SUBSCRIPTION_NOT_FOUND: "La suscripción no existe",
  SUBSCRIPTION_NOT_PAID: "La suscripción no está pagada",
  SUBSCRIPTION_NOT_IN_PERIOD: "La suscripción aún no empieza",
  SUBSCRIPTION_NOT_EFFECTIVE: "La suscripción no está vigente",
  SUBSCRIPTION_EXPIRED: "La suscripción venció",
  SUBSCRIPTION_DEACTIVATED: "La suscripción fue desactivada",
  SUBSCRIPTION_ENDED_EARLY: "La suscripción terminó antes de tiempo",
  SUBSCRIPTION_OWNER_MISMATCH: "La suscripción es de otro titular",
  SUBSCRIPTION_MISMATCH: "La suscripción no coincide",
  SUBSCRIPTION_STATUS_NOT_ELIGIBLE: "El estado de la suscripción no lo permite",
  RETROACTIVE_SUBSCRIPTION_EXPIRED: "La suscripción venció antes de validar la compra",
  // Historial
  HISTORICAL_EVIDENCE_MISSING: "Falta evidencia de la suscripción al comprar",
  SNAPSHOT_INCONSISTENT: "Los datos guardados al comprar no coinciden",
  SNAPSHOT_NOT_PAID: "La suscripción no estaba pagada al comprar",
  SNAPSHOT_STATUS_NOT_ELIGIBLE: "La suscripción no era válida al comprar",
  DUPLICATION_COUNTER_MISMATCH: "El contador de usos no coincide",
  UNRECORDED_BONUS_USAGE: "Hay un bonus sin registrar en el historial",
  EXISTING_BONUS_MISMATCH: "El bonus existente no coincide",
  DUPLICATE_EVENT_USAGE: "El evento consta dos veces en el historial",
  REVERTED_USAGE_WITH_BONUS: "Un uso revertido conserva su bonus",
  LOGGED_BONUS_MISSING: "El historial cita un bonus que no existe",
  // Avisos y tareas
  NOTIFICATION_RECIPIENT_UNVERIFIED: "El titular no tiene un correo verificado",
  ATTEMPTS_EXHAUSTED: "Agotó sus intentos",
};

export const AUDIT_ACTION: Record<string, string> = {
  EVENT_SELECTED: "Evento seleccionado",
  EVENT_CHANGED: "Evento cambiado",
  EVENT_CLEARED: "Selección desactivada",
  REPROCESS: "Reproceso",
  TASK_RETRY: "Reintento de tarea",
  REVIEW_RESOLVED: "Revisión resuelta",
  REVIEW_DISMISSED: "Revisión descartada",
  REVIEW_REOPENED: "Revisión reabierta",
  NOTIFICATION_RETRY: "Reenvío de aviso",
  DUPLICATION_LIMIT_CONFIRMED: "Límite de usos confirmado",
};

export const AUDIT_TARGET: Record<string, string> = {
  EVENT: "Evento",
  PURCHASE: "Compra",
  CLIENT: "Cliente",
  TASK: "Tarea",
  REVIEW: "Revisión",
  SUBSCRIPTION: "Suscripción",
  NOTIFICATION: "Aviso",
};

export const AUDIT_STATE: Record<string, string> = {
  STARTED: "Interrumpido: repetirlo es seguro",
  COMPLETED: "Completado",
  STOPPED: "Detenido antes de terminar",
};

export const statusOf = (
  map: Record<string, StatusLabel>,
  code: string
): StatusLabel => map[code] ?? { label: code, badge: NEUTRAL };

export const textOf = (
  map: Record<string, string>,
  code: string | null | undefined
): string => (code ? map[code] ?? code : "—");

/** Situación general, de lo más a lo menos urgente. */
export function systemState(automation: BenefitAutomation): StatusLabel {
  if (!automation.schemaReady || automation.adminSchemaReady === false) {
    return {
      label: "Esquema no preparado",
      badge: "bg-danger",
      help: "Faltan tablas en la base de datos. Se crean al reiniciar el servicio.",
    };
  }
  if (automation.blockReason === "NO_EVENT_SELECTED") {
    return {
      label: "Evento no seleccionado",
      badge: NEUTRAL,
      help: "Elige el evento actual para conceder beneficios retroactivos.",
    };
  }
  if (automation.blockReason) {
    return {
      label: "Evento bloqueado",
      badge: "bg-danger",
      help: `${textOf(REASON, automation.blockReason)}.`,
    };
  }
  if (!automation.automationEnabled) {
    return {
      label: "Automatización deshabilitada",
      badge: "bg-warning",
      help: "Los beneficios retroactivos no se conceden solos. El reproceso manual sí funciona.",
    };
  }
  return {
    label: "Sistema operativo",
    badge: "bg-success",
    help: "Los beneficios retroactivos se conceden automáticamente.",
  };
}
