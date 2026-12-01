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


