# Prompt history — Erick Laureano Lechuga

> Raw, unedited transcript. False starts and bad prompts are signal, not embarrassment.
>
> This file is also the audit required by `INIT.md`: it records every human–AI
> interaction from the first prompt, verbatim. It is append-only. The fields marked
> `HUMANO` are for the human to fill in; the AI must never fill them.
>
> The mandatory final section from `SUBMISSION.md` (`What Claude (or your AI tool) got
> wrong`) is added by the human at the end of the project, before submission. The AI
> must not create or fill it. See `adr/0003-prompt-history-final-section.md`.

## Tool(s) used

- [ ] Claude Code
- [ ] Claude.ai
- [ ] Cursor
- [ ] Copilot
- [ ] ChatGPT
- [ ] Aider
- [x] Other: OpenCode — DeepSeek V4.1 Flash Free

## How much of the work was AI-assisted

- [ ] Most of it
- [ ] About half
- [ ] Less than half — used it for specific tasks
- [ ] None at all

> HUMANO: seleccionar una opción.

---

## Sessions

### Iteration 1 - Lectura inicial, contradicciones y propuesta de AGENTS.md

- **The prompt:**
````
lee @INIT.md para iniciar con este proyecto

Adjunto: INIT.md
## Purpose

Este proyecto contiene una prueba tecnica para arquitecto, esta permitido usar IA con limites muy claros, tu primer objetivo es generar AGENTS.md con la base solida para iniciar este proyecto, agrega todas las reglas que se deben cumplir, la estructura del proyecto.

## Read before changing anything
- Primero lee README.md y todas sus referencias a otros archivos para comprender las reglas que requiere este proyecto. 
- Si encuentras contradicciones indica cuales son y donde se ubican.

## Mandatory
- No se crea, modifica o elimina nada sin autorización humana
- No ejecutes ninguna prueba, instalacion o ejecucion del entorno sin solicitud humana.
- no se realizan trabajos paralelos o de multiples unidades, el orden de revision y ejecucion es importante
- todo el trabajo se va a versionar con git por commits realizados unicamente por el humano.
- si consideras que se esta avanzando mucho y es necesario un commit para asegurar la trazabilidad del proyecto indicalo al humano.
- se tiene que crear un registro a modo auditoria de toda la interaccion humano - IA incluido desde el primer prompt, el archivo de auditoria se describe en la seccion Audit.

## Audit
Debes crear y mantener actulizado un archivo con nombre prompt_history.md el cual va a incluir todos los prompts y respuestas con la siguiente estructura:

> ### Iteration 1 - <topic>
> - **The prompt:**
> ```
>    <paste verbatim>
> ```
> - **What Claude returned:**
> ```
>    <paste verbatim>
> ```
> - **What was wrong with it**: <-- EMPTY FIELD, HUMAN WRITE THIS
> - **How I caught it**: <-- EMPTY FIELD, HUMAN WRITE THIS
> - **What I did instead**: <-- EMPTY FIELD, HUMAN WRITE THIS
>
> ### Iteration 2 - <topic>
> - **The prompt:**
> ```
>    <paste verbatim>
> ```
> - **What Claude returned:**
> ```
>    <paste verbatim>
> ```
> - **What was wrong with it**: <-- EMPTY FIELD, HUMAN WRITE THIS
> - **How I caught it**: <-- EMPTY FIELD, HUMAN WRITE THIS
> - **What I did instead**: <-- EMPTY FIELD, HUMAN WRITE THIS



````
- **What the AI returned:**
````
## Estado

Leí `README.md` y sus referencias: `EVALUATION.md`, `SUBMISSION.md`, las cuatro plantillas, `docs/api.md`, `docs/architecture.md`, `src/**`, `test/orders.test.ts`, `public/**`, `package.json`, `tsconfig.json`, `.gitignore`, `.gitattributes` e `INIT.md`. También revisé `git status` y `git log` en modo lectura.

**No creé, modifiqué ni eliminé nada. No ejecuté `npm install`, tests, build, seed ni el servidor. No hice commits.**

La única razón por la que no creé ya `AGENTS.md` y `prompt_history.md` es `INIT.md:10`: no se crea nada sin autorización humana.

---

## 1. Contradicciones y tensiones detectadas

| # | Ubicación | Conflicto | Resolución propuesta |
|---:|---|---|---|
| 1 | `INIT.md:3` vs `INIT.md:10` y `INIT.md:18` | Pide generar `AGENTS.md` y crear `prompt_history.md`, pero prohíbe crear/modificar sin autorización humana. | Tratar la autorización como gate: propongo el contenido y espero tu “autorizo”. |
| 2 | `INIT.md:11` vs `README.md:22-41` | Prohíbe ejecutar tests/instalación/entorno; el README indica `npm install`, `npm run dev`, `npm test`. | La IA no ejecuta nada; el humano ejecuta y pega la salida. |
| 3 | `INIT.md:12` vs `README.md:13-16` | Prohíbe trabajos paralelos o de múltiples unidades; el reto pide ≥3 issues + 1 feature + docs. | Trabajo secuencial: una unidad aprobada a la vez, en el orden que definas. |
| 4 | `INIT.md:18-44` vs `SUBMISSION.md:79-88` y `prompt_history.template.md:30-79` | INIT define iteraciones con campos de análisis; SUBMISSION exige transcript raw y una sección final obligatoria “What Claude got wrong” con 3+ ejemplos. | Cuerpo con estructura INIT + sección final de SUBMISSION; append-only y verbatim. |
| 5 | `INIT.md:18` vs `SUBMISSION.md:17` | “Mantener actualizado” puede implicar editar; “raw, unedited” prohíbe curar o reescribir. | Append-only: nunca editar entradas anteriores. |
| 6 | `INIT.md:18` (“What Claude returned”) vs el modelo real de este entorno (DeepSeek V4.1 Flash Free) | Nombre del modelo. | Usar “What the AI returned”, o mantener “Claude” como etiqueta genérica del reto. |
| 7 | `docs/api.md:5` vs `docs/api.md:8` y `src/server.ts:18-20` | “All endpoints require `X-Merchant-Id`” vs `/api/health` sin auth. | Documentar `/api/health` como excepción; corregir docs cuando se autorice. |
| 8 | `README.md:13` vs `EVALUATION.md:67` | “At least 3 quality issues” vs “Two thoughtful improvements … beat five sloppy ones”. | Apuntar a 3 solo si la calidad se sostiene; documentar el tradeoff. |
| 9 | `docs/architecture.md:16` vs árbol real | Describe `lib/` como existente/reservado; no existe `src/lib/`. | Actualizar docs o crear `lib/` solo si se autoriza. |

### Mismatches doc/código (no son contradicciones de reglas, pero afectan el trabajo)

- `README.md:37` vs `src/scripts/seed.ts:26-27`: el README dice “delete the file to reseed”; `seedIfEmpty` solo mira si hay órdenes, no si faltan merchants.
- `docs/api.md:11` vs `src/dal/orders-dal.ts:23-35`: `from` y `to` se documentan como opcionales individuales, pero el DAL solo filtra si ambos existen.
- `docs/api.md:19` vs `src/dal/orders-dal.ts:54-63`: “total revenue” es ambiguo; la suma incluye `refund` como positivo.

---

## 2. Observaciones iniciales de código (read-only; **no autorizan cambios**)

- **Posible IDOR / fuga entre tenants:** `src/routes/orders.ts:16-23` + `src/dal/orders-dal.ts:38-40`. `getById` no filtra por `merchant_id`; un merchant podría leer una orden ajena si conoce el ID.
- **Refunds suman como ingreso:** `src/dal/orders-dal.ts:54-63`, `src/routes/revenue.ts:19-26`, `src/routes/metrics.ts:27-31` y `47-53`. No hay filtro `type='sale'` ni resta de refunds.
- **Rango de fechas:** `src/dal/orders-dal.ts:27` usa `>= from AND < to`; `public/app.js:26-29` pasa `to=hoy`, por lo que excluye el día de hoy. Falta documentar si el rango es inclusivo/exclusivo.
- **Segunda conexión SQLite:** `src/routes/metrics.ts:4-5` abre `metricsDb` readonly y no usa el DAL; `src/server.ts:9-10` inicializa esquema después de importar. Riesgo en primer arranque, `:memory:` y tests.
- **XSS potencial:** `public/app.js:35-40` usa `innerHTML` con `customer_email` y `type` provenientes de la DB.
- **Validación de entrada:** `src/routes/orders.ts:7-13` no valida rango de `limit`; `:25-34` permite montos negativos/no enteros y no valida `type`; `src/routes/metrics.ts:43` no valida `limit`.
- **Auth placeholder:** `src/auth.ts:16-23` confía en `X-Merchant-Id` y no valida que el merchant exista. Está documentado como placeholder, pero es superficie de seguridad.
- **Docs y tests:** `docs/api.md` y `docs/architecture.md` están incompletos/desactualizados; `test/orders.test.ts` solo cubre dos casos de DAL. No hay tests de rutas, tenancy, revenue, metrics ni XSS. `package.json:15,20` mezcla Express 4 con `@types/express` 5. No hay CI ni lint.

---

## 3. Propuesta de `AGENTS.md`

> Borrador propuesto por IA. No es válido hasta que lo apruebes.

```markdown
# AGENTS.md — Contrato de trabajo entre el humano y la IA

> **Proyecto:** T1 Engineering Recruiting Challenge — merchant dashboard
> (Node 20 + TypeScript + Express + SQLite).
> **Estado:** borrador propuesto por IA. Requiere aprobación humana explícita.
> **Fecha:** 2026-12-01.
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
3. `README.md` — alcance del reto, setup y menú de features.
4. `EVALUATION.md` — criterios de evaluación.
5. `SUBMISSION.md` — artefactos, autoría y formato de entrega.
6. `docs/` — documentación técnica (parcial y desactualizada).
7. Plantillas `*.template.md`.

Si dos fuentes se contradicen: detenerse, señalar `archivo:línea` y pedir decisión
humana. No resolver en silencio.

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

  ```markdown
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
  ```

- Antes de entregar se añade la sección obligatoria de `SUBMISSION.md`:
  `## What Claude (or your AI tool) got wrong`, con 3+ ejemplos específicos.
- El agente nunca rellena los campos humanos.
- Si una respuesta es larga, se pega igual; no se resume.
- Los prompts del humano se copian literales, incluidos errores.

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

## 4. Matriz de autoría

| Artefacto | ¿IA? | Regla |
|---|---|---|
| Código, tests, configs | Sí | Permitido, con revisión humana y gates. |
| `decision_log.md` | No | Solo humano. No borrador, no reescritura, no pulido. |
| `validation_design.md` | No | Solo humano. |
| `signoff.md` | No | Solo humano. |
| `written_answers.md` | No | Solo humano. |
| Mensajes de commit | No | Solo humano. |
| `prompt_history.md` | Sí, como transcript | Append-only, verbatim; campos de análisis humanos. |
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
6. **Auditoría:** append de la iteración a `prompt_history.md`.
7. **Commit humano:** el agente sugiere el límite; el humano commitea.
8. **Signoff humano:** el humano añade su línea.

## 6. Estructura del proyecto

```text
/
├── INIT.md                     # instrucciones del humano (untracked)
├── README.md                   # reto, setup, menú de features
├── EVALUATION.md               # criterios de evaluación
├── SUBMISSION.md               # artefactos y reglas de autoría
├── AGENTS.md                   # este contrato
├── prompt_history.md           # auditoría (append-only)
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
- [ ] `prompt_history.md` actualizado con la iteración.
- [ ] El humano ejecutó la verificación y la pegó.
- [ ] El humano hizo el commit (o decidió no hacerlo).
- [ ] El humano añadió la línea de `signoff.md` si aplica.

## 13. Prohibiciones absolutas

- Crear, modificar o borrar sin autorización.
- Ejecutar install/test/dev/build/seed sin solicitud.
- Commitear, pushear o reescribir historia.
- Escribir o pulir artefactos humanos.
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

- [ ] El humano aprueba este `AGENTS.md`.
- Fecha:
- Observaciones:
```

---

## 4. Propuesta de `prompt_history.md` — Iteración 1

```markdown
### Iteration 1 - Lectura inicial, contradicciones y propuesta de AGENTS.md

- **The prompt:**
```

lee @INIT.md para iniciar con este proyecto

[adjunto: INIT.md — pegar contenido íntegro]

```
- **What the AI returned:**
```

[pegar esta respuesta completa, verbatim]

```
- **What was wrong with it**: <-- HUMANO
- **How I caught it**: <-- HUMANO
- **What I did instead**: <-- HUMANO
```

Al final del archivo se añadirá la sección obligatoria de `SUBMISSION.md` con 3+ ejemplos.

---

## 5. Autorización que necesito

Para cumplir `INIT.md:10`, no escribí nada. Necesito que me confirmes:

1. **¿Autorizas crear `AGENTS.md` y `prompt_history.md` con el contenido propuesto?**
2. **¿Autorizas que mantenga `prompt_history.md` en modo append-only después de cada iteración, sin pedir permiso cada vez?**
3. Por defecto usaré: `AGENTS.md` en español, auditoría con estructura de `INIT.md` + sección final de `SUBMISSION.md`, y “What the AI returned” en lugar de “What Claude returned”. Si prefieres otra cosa, dímelo.

Con un **“autorizo”** explícito procedo a crear ambos archivos en un solo paso, sin tocar código ni ejecutar nada.
````
- **What was wrong with it**: <-- HUMANO
- **How I caught it**: <-- HUMANO
- **What I did instead**: <-- HUMANO

---

### Iteration 2 - Autorización y creación de AGENTS.md / prompt_history.md

- **The prompt:**
````
Autorizo, solo aclaro un punto extra ANGENTS.md si puede estar en español y nuestra comunicacion es en español, pero el código, pruebas u otro contenido generado por IA en archivos si debe estar en ingles.
````
- **What the AI returned:**
````
Autorización recibida. Creé `AGENTS.md` y `prompt_history.md`.

- `AGENTS.md`: contrato en español, con la regla de idioma que aclaraste (español para este archivo y para nuestra comunicación; inglés para todo contenido generado por IA dentro de archivos del repo: código, tests, configs, docs, comentarios, nombres y mensajes de error).
- `prompt_history.md`: Iteraciones 1 y 2 con prompts y respuestas verbatim. Los campos de análisis humano quedaron vacíos y la sección final obligatoria de `SUBMISSION.md` quedó pendiente para que la completes.
- El checklist de "How much of the work was AI-assisted" quedó sin marcar para que lo completes tú.
- Para la Iteración 1 extraje la respuesta anterior del registro de la sesión en solo lectura, para que quedara verbatim.
- No toqué código, no ejecuté install/tests/build/dev/seed y no hice commits. Ambos archivos quedan sin commit; el commit lo haces tú.

Siguiente paso: dime qué unidad revisamos primero. Mi recomendación es empezar por la fuga entre tenants (`GET /api/orders/:id`), porque es la de mayor riesgo y permite diseñar un gate de tenancy reutilizable. Si prefieres otro orden, lo respeto.
````
- **What was wrong with it**: <-- HUMANO
- **How I caught it**: <-- HUMANO
- **What I did instead**: <-- HUMANO

---

### Iteration 3 - Eliminación de la sección final y adopción de ADRs

- **The prompt:**
````
del archivo @prompt_history.md elimine mandatory final section, esta seccion la agrego yo una vez que termine el proyecto completo para entregarlo. Adicional, vamos a crear una carpeta de nombre "adr" en esta se deben incluir todos los nuevos acuerdos a los que llegemos, toma de decisiones, se debe generar un archivo .md por cada nuevo acuerdo y agrega a AGENTS.md esta indicacion para que no importe cualquier cambio de IA, session, modelo, se mantenga el flujo de trabajo definido.

Adjunto: prompt_history.md — el contenido completo es el de este mismo archivo antes de esta iteración; no se duplica para evitar recursión.
````
- **What the AI returned:**
````
Confirmado: la sección final obligatoria ya no está en `prompt_history.md`. Solo dejé una nota en el encabezado para que quede claro que la agregas tú al final del proyecto y que la IA no debe crearla ni rellenarla.

Creé la carpeta `adr/` con un archivo por acuerdo:

- `adr/0001-adr-process.md` — proceso ADR, convención `NNNN-titulo-corto.md`, append-only y aprobación humana.
- `adr/0002-language-policy.md` — español para `AGENTS.md` y la comunicación; inglés para todo contenido generado por IA dentro de archivos del repo.
- `adr/0003-prompt-history-final-section.md` — la sección final obligatoria se difiere al cierre del proyecto.

Incluí el acuerdo de idioma como ADR para que el registro quede completo. Los ADR quedaron en inglés por la regla que definiste; `AGENTS.md` y esta conversación siguen en español.

Actualicé `AGENTS.md` para que cualquier agente, sesión o modelo:

- lea `AGENTS.md` y los ADR vigentes en `adr/` antes de proponer cambios;
- registre cada acuerdo nuevo como un archivo independiente en `adr/`;
- no edite ADR aceptados: los supersede con uno nuevo;
- trate los ADR como documentación generada por IA, en inglés, con tu aprobación.

No toqué código, no ejecuté tests/install/build/dev/seed y no hice commits. `AGENTS.md`, `prompt_history.md` y `adr/` quedan sin commit; el commit lo haces tú.

Siguiente paso: dime qué unidad revisamos primero. Mi recomendación sigue siendo la fuga entre tenants (`GET /api/orders/:id`).
````
- **What was wrong with it**: <-- HUMANO
- **How I caught it**: <-- HUMANO
- **What I did instead**: <-- HUMANO

---
