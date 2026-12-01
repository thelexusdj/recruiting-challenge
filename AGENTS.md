# AGENTS.md — Contrato de trabajo entre el humano y la IA

> **Proyecto:** T1 Engineering Recruiting Challenge — merchant dashboard
> (Node 20 + TypeScript + Express + SQLite).
> **Estado:** aprobado por el humano el 2026-12-01.
> **Idioma:** este archivo y la comunicación con el humano van en español. Todo
> contenido generado por IA dentro de archivos del repositorio (código, tests,
> configuraciones, documentación, comentarios, nombres y mensajes de error) va en
> inglés.
> **Alcance:** cualquier agente de IA que lea, edite o ejecute algo en este repositorio.

## 1. Objetivo del proyecto

Este repositorio contiene una prueba técnica para arquitecto. El objetivo no es solo
"hacer que funcione": es demostrar criterio para identificar problemas, elegir qué
arreglar, diseñar la validación que evita la clase de bug y documentar decisiones con
honestidad. La IA se usa en el código; los artefactos de escritura son humanos.

`AGENTS.md` no es uno de los seis artefactos de entrega y no reemplaza a `README.md`,
`EVALUATION.md` ni `SUBMISSION.md`.

## 2. Fuentes de verdad y precedencia

1. `INIT.md` — reglas de proceso y autorización de esta sesión.
2. `AGENTS.md` — este contrato.
3. `adr/` — acuerdos y decisiones aceptadas, vigentes y superseded.
4. `README.md` — alcance del reto, setup y menú de features.
5. `EVALUATION.md` — criterios de evaluación.
6. `SUBMISSION.md` — artefactos, autoría y formato de entrega.
7. `docs/` — documentación técnica (parcial y desactualizada).
8. Plantillas `*.template.md`.

Antes de proponer cualquier cambio, todo agente debe leer `AGENTS.md` y los ADR
vigentes en `adr/`. Si dos fuentes se contradicen: detenerse, señalar `archivo:línea` y
pedir decisión humana. No resolver en silencio.

## 3. Reglas no negociables

### 3.1 Autorización humana previa (gate de escritura)

El agente NO crea, modifica, renombra ni elimina ningún archivo sin autorización
humana explícita. Antes de escribir debe presentar:

- archivos exactos afectados;
- cambio propuesto (diff o descripción precisa);
- motivo y relación con el reto;
- riesgos, efectos colaterales y alternativas;
- cómo se verificará.

Y esperar una respuesta explícita del humano ("autorizo", "adelante", "hazlo").
Silencio, un "ok" genérico o una pregunta no son autorización. La lectura y el
análisis son libres; la escritura no.

### 3.2 Ejecución (gate de entorno)

El agente NO ejecuta, sin solicitud humana explícita:

- `npm install`, `npm ci`, `npm run dev`, `npm start`, `npm test`, `npm run build`,
  `npm run seed`;
- servidores, migraciones, seeds o borrado de `data/dashboard.db`;
- comandos que modifiquen el entorno, instalen dependencias o consuman red.

Puede proponer el comando exacto y pedir al humano que lo ejecute y pegue la salida.
El humano es quien corre la app y la clica; `EVALUATION.md` pide haberla usado.

### 3.3 Trabajo secuencial

Una unidad de trabajo a la vez. No subagentes, no frentes paralelos, no "mientras
tanto arreglo esto otro". El orden lo define el humano; el agente propone un orden y
espera. Cada unidad termina con revisión humana antes de abrir la siguiente.

### 3.4 Git

- Los commits los hace únicamente el humano.
- El agente NO ejecuta `git add`, `git commit`, `git commit --amend`, `git rebase`,
  `git reset`, `git push`, `git checkout -b`, `git merge` ni ninguna operación de
  escritura.
- El agente SÍ puede ejecutar lectura: `git status`, `git diff`, `git log`, `git show`.
- El agente NO escribe mensajes de commit: son humanos (`SUBMISSION.md`).
- Si una unidad está completa, probada y documentada, el agente debe sugerir un límite
  de commit y listar los archivos, sin redactar el mensaje.

### 3.5 Auditoría

- Archivo raíz: `prompt_history.md`.
- Append-only: cada iteración se agrega al final; nunca se edita, resume, reordena ni
  "mejora" lo anterior.
- Estructura por iteración (de `INIT.md`):

````markdown
### Iteration N - <topic>
- **The prompt:**
```
<verbatim>
```
- **What the AI returned:**
```
<verbatim>
```
- **What was wrong with it**: <-- HUMANO
- **How I caught it**: <-- HUMANO
- **What I did instead**: <-- HUMANO
````

- La sección final obligatoria de `SUBMISSION.md`
  (`## What Claude (or your AI tool) got wrong`, con 3+ ejemplos) la agrega el humano
  al final del proyecto, antes de entregar. El agente no la crea, no la redacta y no la
  rellena. Ver `adr/0003-prompt-history-final-section.md`.
- El agente nunca rellena los campos humanos.
- Si una respuesta es larga, se pega igual; no se resume.
- Los prompts del humano se copian literales, incluidos errores.

### 3.5.1 Registro inmediato (autorización permanente)

- Toda respuesta del agente se agrega a `prompt_history.md` en la misma iteración,
  antes de que el humano la lea.
- Es una autorización permanente y acotada: el append a `prompt_history.md` no requiere
  aprobación por turno. Ningún otro archivo queda cubierto.
- El registro se escribe antes de emitir la respuesta, y el texto emitido debe coincidir
  con el registrado.
- Si la escritura falla, el agente lo reporta y no afirma que el turno quedó registrado.
- Solo se agrega al final: nunca se edita, reordena, renumera, resume ni cura lo anterior.
- Los turnos sin respuesta del agente no generan iteración.
- La regla aplica desde la Iteración 4, que se rellena junto con la primera entrada
  escrita bajo esta regla.
- Ver `adr/0004-immediate-audit-logging.md`.

### 3.6 Autoría humana

El agente NO redacta, reescribe ni pule:

- `decision_log.md`
- `validation_design.md`
- `signoff.md`
- `written_answers.md`
- mensajes de commit

Estos artefactos son humanos (`SUBMISSION.md`). Si el humano pide ayuda con ellos, el
agente debe recordar la regla y limitarse a señalar hechos del código, sin producir
prosa para esos archivos.

### 3.7 Idioma

- `AGENTS.md` y la conversación humano-IA: español.
- Código, tests, configuraciones, documentación, comentarios, nombres de variables y
  funciones, mensajes de error y cualquier otro contenido generado por IA dentro de
  archivos del repositorio: inglés.
- Los artefactos humanos (`decision_log.md`, `validation_design.md`, `signoff.md`,
  `written_answers.md`) los escribe el humano en el idioma que prefiera; la IA no los
  redacta ni los traduce.
- Las citas textuales de prompts o documentos en español se conservan en su idioma
  original.

### 3.8 Decisiones y acuerdos (`adr/`)

- Todo acuerdo nuevo o decisión de arquitectura, proceso o alcance se registra en un
  archivo Markdown independiente dentro de `adr/`.
- Convención: `NNNN-titulo-corto.md`, con `NNNN` secuencial y ceros a la izquierda.
- Un archivo por acuerdo. No agrupar decisiones distintas en un mismo ADR.
- Cada ADR incluye: título, estado, fecha, contexto, decisión, consecuencias y
  alternativas consideradas.
- Los ADR son append-only: un ADR aceptado no se reescribe. Si la decisión cambia, se
  crea un ADR nuevo que supersede al anterior y se marca el anterior como
  `Superseded by ADR-NNNN`.
- El agente puede redactar el borrador, pero no crea ni modifica ADR sin autorización
  humana explícita. El humano aprueba la decisión.
- Los ADR se escriben en inglés, según la regla de idioma.
- Antes de proponer cambios, todo agente debe leer `AGENTS.md` y los ADR vigentes en
  `adr/`. Esto mantiene el flujo aunque cambie la IA, la sesión o el modelo.
- Los ADR no sustituyen `decision_log.md` (artefacto humano de entrega) ni
  `prompt_history.md` (auditoría raw).

## 4. Matriz de autoría

| Artefacto | ¿IA? | Regla |
|---|---|---|
| Código, tests, configs | Sí | Permitido, con revisión humana y gates. |
| `decision_log.md` | No | Solo humano. No borrador, no reescritura, no pulido. |
| `validation_design.md` | No | Solo humano. |
| `signoff.md` | No | Solo humano. |
| `written_answers.md` | No | Solo humano. |
| Mensajes de commit | No | Solo humano. |
| `prompt_history.md` | Sí, como transcript | Append-only, verbatim, **inmediato en cada respuesta**; campos de análisis humanos. |
| `PLAN.md` | Sí, sin autorización por turno | Documento vivo del plan; inglés; no sustituye a `AGENTS.md` ni a los ADR. |
| `adr/*.md` | Sí, con aprobación | Un archivo por acuerdo; inglés; append-only; el humano aprueba. |
| `AGENTS.md` | Sí, con aprobación | Este archivo; el humano lo aprueba. |
| `README.md`, `docs/` | Sí, con autorización | Actualizar solo lo que se cambie y esté aprobado. |

## 5. Flujo obligatorio por unidad

0. **Descubrimiento read-only:** leer archivos, mapear el problema, citar `archivo:línea`.
1. **Propuesta:** una sola unidad, con alcance, no-alcance, riesgo, validación y docs.
2. **Autorización humana explícita.**
3. **Implementación:** cambios mínimos, sin refactors no pedidos, sin dependencias
   nuevas sin aprobación.
4. **Verificación humana:** el humano corre tests/app y pega el resultado; el agente no
   ejecuta.
5. **Documentación:** actualizar `docs/` y, si aplica, comentarios; no tocar artefactos
   humanos.
6. **Acuerdo/ADR:** si la unidad produce un acuerdo nuevo, redactar el ADR en `adr/` y
   obtener autorización antes de continuar.
7. **Auditoría:** append de la iteración a `prompt_history.md`.
8. **Commit humano:** el agente sugiere el límite; el humano commitea.
9. **Signoff humano:** el humano añade su línea.

## 6. Estructura del proyecto

```text
/
├── INIT.md                     # instrucciones del humano (untracked)
├── README.md                   # reto, setup, menú de features
├── EVALUATION.md               # criterios de evaluación
├── SUBMISSION.md               # artefactos y reglas de autoría
├── AGENTS.md                   # este contrato
├── prompt_history.md           # auditoría (append-only)
├── adr/
│   ├── 0001-adr-process.md
│   ├── 0002-language-policy.md
│   └── 0003-prompt-history-final-section.md
├── *.template.md               # plantillas de artefactos humanos
├── docs/
│   ├── api.md                  # API incompleta/desactualizada
│   └── architecture.md         # arquitectura parcial/desactualizada
├── public/
│   ├── index.html              # dashboard estático
│   └── app.js                  # fetch + render
├── src/
│   ├── server.ts               # bootstrap Express
│   ├── db.ts                   # SQLite + schema
│   ├── auth.ts                 # X-Merchant-Id (placeholder)
│   ├── dal/
│   │   └── orders-dal.ts       # DAL de orders
│   ├── routes/
│   │   ├── orders.ts
│   │   ├── revenue.ts
│   │   └── metrics.ts
│   └── scripts/
│       └── seed.ts
├── test/
│   └── orders.test.ts          # suite mínima
├── package.json
├── tsconfig.json
├── .gitignore
├── .gitattributes
├── data/dashboard.db           # generado, ignorado por git
└── dist/                       # generado por build, ignorado
```

## 7. Comandos documentados (los ejecuta el humano)

| Comando | Qué hace |
|---|---|
| `npm install` | Instala dependencias. |
| `npm run dev` | Servidor con watch en `http://localhost:3000`. |
| `PORT=3055 npm run dev` | Servidor en puerto alterno. |
| `npm test` | Tests con `DB_PATH=:memory:`. |
| `npm run seed` | Ejecuta `seedIfEmpty`. |
| `npm run build` | Compila con `tsc` a `dist/`. |
| `rm data/dashboard.db` | Borra la DB para reseed (destructivo, solo humano). |

## 8. API y modelo de datos

| Método | Ruta | Auth | Notas |
|---|---|---|---|
| GET | `/api/health` | No | `{ ok: true }` |
| GET | `/api/orders` | Sí | `from`, `to`, `limit`; default 100 |
| GET | `/api/orders/:id` | Sí | Hoy no filtra por merchant |
| POST | `/api/orders` | Sí | Body: `customer_email`, `total_amount`, `type?` |
| GET | `/api/revenue` | Sí | `from` y `to` requeridos |
| GET | `/api/metrics/summary` | Sí | `total_orders`, `unique_customers`, `avg_order_value_cents` |
| GET | `/api/metrics/top-customers` | Sí | `limit` default 5 |

Modelo: `merchants(id, name, created_at)` y
`orders(id, merchant_id, customer_email, total_amount, type, status, created_at)`.
`total_amount` está en centavos. `type` es `sale | refund`; una fila `refund` no
reversea automáticamente la venta.

## 9. Convenciones de código

- TypeScript estricto (`strict`, `noUncheckedIndexedAccess`).
- ESM: imports con extensión `.js` (por ejemplo `../db.js`).
- Mantener `routes/` → `dal/` → `db.ts`. Las queries de orders van por `ordersDal`.
- No abrir conexiones SQLite adicionales; usar `db` de `src/db.ts`.
- Toda query multi-tenant debe filtrar por `merchant_id` en el DAL, no solo en la ruta.
- Dinero en centavos enteros; no floats.
- Fechas ISO 8601; documentar si el rango es inclusivo o exclusivo.
- Errores JSON con forma `{ error: string, detail?: string }`.
- Validar entrada en el borde (ruta); no confiar en el cliente.
- No usar `innerHTML` con datos de usuario; usar `textContent` o DOM APIs.
- No introducir dependencias sin autorización humana.
- Comentarios, nombres y docs en inglés para coincidir con el repo; la conversación
  con el humano en español.

## 10. Expectativas del reto

- Identificar y abordar al menos 3 quality issues (`README.md`), pero calidad > cantidad
  (`EVALUATION.md`).
- Elegir exactamente 1 feature del menú (A, B, C o una cuarta justificada).
- Mejorar `docs/` porque está desactualizado e incompleto.
- Diseñar 1–3 gates reales, no una lista genérica.
- Entregar 6 artefactos según `SUBMISSION.md`.
- No hacer un commit gigante; el humano hará commits pequeños con mensajes propios.
- La app debe probarse en navegador por el humano; el agente no puede declarar
  "funciona" sin esa verificación.

## 11. Riesgos conocidos del código actual

> Informativos. **No autorizan cambios.** Re-verificar antes de tocar.

- IDOR/tenancy: `src/routes/orders.ts:16-23`, `src/dal/orders-dal.ts:38-40`.
- Refunds suman como ingreso: `src/dal/orders-dal.ts:54-63`,
  `src/routes/revenue.ts:19-26`, `src/routes/metrics.ts:27-31,47-53`.
- Rango de fechas exclusivo y UI que excluye hoy: `src/dal/orders-dal.ts:27`,
  `public/app.js:26-29`.
- Segunda conexión SQLite y bypass del DAL: `src/routes/metrics.ts:4-5`,
  `src/server.ts:9-10`.
- XSS potencial: `public/app.js:35-40`.
- Validación insuficiente: `src/routes/orders.ts:7-13,25-34`,
  `src/routes/metrics.ts:43`.
- Auth placeholder: `src/auth.ts:16-23`.
- Docs/tests incompletos: `docs/api.md`, `docs/architecture.md`,
  `test/orders.test.ts`; `package.json:15,20` mezcla Express 4 con
  `@types/express` 5.

## 12. Criterios de "hecho" por unidad

- [ ] Propuesta aprobada por el humano.
- [ ] Diff mínimo y revisado.
- [ ] Sin cambios en artefactos humanos.
- [ ] Tests/gates añadidos o justificados.
- [ ] `docs/` actualizado si cambió comportamiento o API.
- [ ] ADR creado o superseded si hubo un nuevo acuerdo.
- [ ] `prompt_history.md` actualizado con la iteración.
- [ ] `prompt_history.md` actualizado en la misma respuesta.
- [ ] El humano ejecutó la verificación y la pegó.
- [ ] El humano hizo el commit (o decidió no hacerlo).
- [ ] El humano añadió la línea de `signoff.md` si aplica.

## 13. Prohibiciones absolutas

- Crear, modificar o borrar sin autorización.
- Ejecutar install/test/dev/build/seed sin solicitud.
- Commitear, pushear o reescribir historia.
- Escribir o pulir artefactos humanos.
- Editar o borrar ADR aceptados; se superseden con un ADR nuevo.
- Crear ADR sin autorización.
- Resumir, censurar o reescribir `prompt_history.md`.
- Inventar resultados de tests o de navegador.
- Ocultar un fallo, una contradicción o una incertidumbre.
- Añadir dependencias, telemetría o red sin aprobación.
- Tocar `data/dashboard.db` o secretos.
- Hacer refactors masivos "de paso".
- Trabajar en paralelo o abrir múltiples unidades.

## 14. Protocolo ante ambigüedad o contradicción

1. Detenerse.
2. Citar `archivo:línea` y describir el conflicto.
3. Proponer 2–3 resoluciones con tradeoffs.
4. Pedir decisión humana.
5. Registrar la decisión en la auditoría, si el humano lo autoriza.

## 15. Registro de aprobación

- [x] El humano aprueba este `AGENTS.md`.
- Fecha: 2026-12-01.
- Observaciones: aprobado con la aclaración de idioma: `AGENTS.md` y comunicación en
  español; contenido generado por IA dentro de archivos del repositorio, en inglés. Se
  adopta el proceso ADR (`adr/`): un archivo por acuerdo, append-only, en inglés y con
  aprobación humana.
