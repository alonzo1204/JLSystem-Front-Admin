# MP06-B: módulo administrativo de beneficios de suscripciones

| | |
| --- | --- |
| Commit base (frontend, `dev`) | `a44c39a` |
| Commit de referencia (backend) | `cd4a5d79c3c010cf5708d52e7556c6b2589e28ff` |
| Contrato | `docs/subscriptions/ADMIN_BENEFITS_API.md`, en el repositorio backend |
| Rama | `feat/subscription-benefits-admin` |

## Arquitectura

Sección nueva **Beneficios de suscripciones**, con carga diferida y componentes standalone. Solo la ven y abren
administradores (`AuthGuard` + `RoleGuard`). El backend sigue siendo quien autoriza cada operación.

- Tipos: `src/app/models/subscription-benefit.model.ts`
- API: `src/app/core/services/subscription-benefit.service.ts`, único punto de acceso a los endpoints de beneficios
- Errores: `src/app/core/helper/api-error.ts`. El comportamiento se decide por `code`; el texto sale de `message` o
  `error`. En los 500 se muestra un texto propio
- Fechas: `src/app/shared/pipes/lima-date.pipe.ts`, siempre en hora de Lima
- Piezas comunes, en `src/app/views/subscription-benefits/shared/`:
  - `paged-list.ts`: tabla paginada en el servidor, con espera de 400 ms al filtrar
  - `confirm-action.component.ts`: confirmación con motivo y un solo envío
  - `list-state`, `audit-list`, `query-filters` y `benefit-labels` (textos en español de cada código)

El token se envía con cabecera explícita, como en los demás servicios. Los interceptores de clase de `app.config` no están
activos: `provideHttpClient` se registra sin `withInterceptorsFromDi()`.

## Rutas

Todas bajo `/subscription-benefits`.

| Ruta | Pantalla | Endpoints |
| --- | --- | --- |
| `dashboard` | Resumen. Se actualiza cada 30 s mientras está visible | `GET benefits/dashboard` |
| `purchases` | Compras, filtros y detalle | `GET benefits/purchases` |
| `reprocess` | Simulación y reproceso, por compra o cliente | `POST benefits/reprocess/preview`, `POST benefits/reprocess` |
| `tasks` | Tareas y reintento | `GET benefits/tasks[/:id]`, `POST benefits/tasks/:id/retry` |
| `reviews` | Revisiones: resolver, descartar, reabrir | `GET benefits/reviews[/:id]`, `POST .../close`, `POST .../reopen` |
| `notifications` | Avisos y reenvío | `GET benefits/notifications`, `POST .../:id/retry` |
| `audits` | Auditoría | `GET benefits/audits` |
| `event` | Evento actual | `GET`, `PUT`, `DELETE retroactive-event` |

Los endpoints van precedidos de `/api/subscriptions/`.

### Reglas del reproceso

- No se puede ejecutar sin simular antes. Cambiar el destino invalida la simulación.
- Justo antes de ejecutar se vuelve a consultar el evento actual. Si cambió, no se ejecuta y se pide otra simulación.
- Se ejecuta el mismo grupo que se simuló. El siguiente grupo exige su propia simulación y confirmación.
- Si hay compras fallidas o el proceso se detuvo, se muestra «Resultado parcial».

## Cambios en pantallas existentes

| Pantalla | Cambio |
| --- | --- |
| Generador (campañas) | `campaign.service` envía la sesión. Desde MP06-A el backend la exige, y el panel recibía 401 |
| Usuarios suscritos | Editar envía solo lo que cambió; antes reenviaba todo y recalculaba el periodo. Permite decidir la compensación, recarga si cambió el consumo y muestra la suscripción que se cruza. El error al validar un pago ahora se ve |
| Usuarios generales y no validados | Muestran el motivo del backend. Una compra con bonus no ofrece eliminar (en la lista general, o tras el rechazo del servidor). Un bonus no genera entradas QR |
| Usuarios registrados | El DNI es de solo lectura. Si el cliente tiene historial, se ofrece desactivar la cuenta |
| Planes | Muestran el motivo. Si el plan tiene suscripciones, se ofrece desactivarlo |
| Eventos | Modalidad «solo QR» (`qrOnly`) al crear y editar, separada de «Generación de QR» (`qrEnabled`), con aviso si hay números |

## Pruebas

| Comprobación | Resultado |
| --- | --- |
| Specs de MP06-B y guards (HTTP simulado) | 34 de 34 |
| Suite completa | 37 de 47 |
| Compilación de producción | Correcta |
| Recorrido en navegador contra backend y PostgreSQL locales | Correcto |

La suite completa no compilaba antes de MP06-B: tres specs usaban símbolos que ya no existen. Se repararon `auth.guard`,
`role.guard` y `app.component`. Los 10 fallos restantes son specs generados por plantilla que no declaran proveedores
(`Store`, `HttpClient`, `ActivatedRoute`…): `AppComponent`, `ForgotPassword`, `HorizontalLayout`, `HorizontalNav`, `Layout`,
`MainLayout`, `RightSidebar`, `Sidebar`, `Topbar` y `VerifyEmail`.

El recorrido local usó el backend `cd4a5d7` con PostgreSQL 18, una base desechable y el correo sustituido. Cubrió: inicio de
sesión, selección de evento, simulación y reproceso de dos clientes, reintento de tarea, reenvío de aviso, revisiones,
auditoría, compensación al cambiar de plan, cruces de fechas, borrados protegidos y evento solo QR. Para tener casos que
mostrar, se forzaron en la base una tarea `FAILED`, un aviso `UNCERTAIN` y una revisión abierta.

**No se probó contra producción**, ni con correos reales, ni con la automatización habilitada.

## Limitaciones

- `GET /api/subscriptions/canceled` respondió 500 en la base local nueva: consulta el estado `canceled`, que no existe en el
  enum actual. Es código del backend anterior a esta etapa. Hay que comprobar si ocurre en producción; allí el enum podría
  conservar ese valor.
- En «Usuarios no validados» no se anticipa qué compras tienen bonus: se sabe cuando el servidor rechaza el borrado.
- El selector de evento oculta los que claramente no sirven, pero no distingue los de solo QR, porque el listado no lo
  indica. El backend los rechaza y se muestra el motivo.
- `src/environments/environments.ts` apunta a producción en todas las compilaciones, incluida `ng serve`. Para probar en local
  hay que cambiarlo temporalmente.

## Requisitos para MP06-C

1. Integrar la rama en `dev` y decidir cómo llega a `main`, que está 85 commits por detrás de `dev`.
2. Publicar el panel y comprobar con una cuenta de administrador el resumen, las compras y las campañas.
3. Seleccionar el evento actual y simular un caso conocido antes de reprocesar.
4. Decidir si se habilita `SUBSCRIPTION_RETROACTIVE_ENABLED` en Railway.
5. Revisar `GET /api/subscriptions/canceled` en el backend.

## Integración en `dev` (MP06-C, 31/12/2026)

- Integrado sobre `f8da62d`, sin conflictos de texto. `main` no se modificó.
- El menú lateral leía el rol decodificando el token por su cuenta y ocultaba los enlaces de administrador con algunos
  tokens válidos. Ahora usa `SecurityAuthService.getRole()`.
- Los 10 specs de plantilla que fallaban reciben sus proveedores de `src/app/testing-providers.ts`. Suite completa: 48 de 48.
- Compilación de producción correcta con instalación limpia (`npm ci`).
- Recorrido en Chrome con API simulada: módulo en modo oscuro, claro y 390 px, reproceso, guards, cierre de sesión y
  JL Originals. No se probó contra producción.
- Pendiente: en modo oscuro, el botón «Aceptar» del aviso de cookies queda blanco sobre blanco.
