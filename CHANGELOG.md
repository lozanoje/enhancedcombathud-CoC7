# Changelog

## 2.0.1

### Correcciones
- `module.json`: eliminada la clave `allowBugReporter`, que Foundry v14 ya no reconoce.

### Mejoras
- El hueco del retrato pasa de 375×375 px (cuadrado) a proporción 3:4 (281×375 px), la de los retratos del sistema CoC7, para que no se recorte. El tamaño se ajusta con la variable CSS `--coc7-portrait-height`.
- El panel de movimiento y los indicadores de PV/COR/Suerte se adaptan al nuevo ancho.

## 2.0.0 – Compatibilidad con Foundry v14

**Requiere Foundry VTT v14, Argon – Combat HUD (CORE) ≥ 3.1.0 y el sistema CoC7 (9.x, modelos de datos v2).** Ya no funciona en v12/v13.

### Migración a v14 / CoC7 v2
- `module.json`: compatibilidad 14, dependencia de `enhancedcombathud` ≥ 3.1.0 y del sistema CoC7, URL de bugs del fork.
- `renderTemplate` → `foundry.applications.handlebars.renderTemplate`; tarjetas de chat sin `CONST.CHAT_MESSAGE_TYPES`.
- `TooltipManager.TOOLTIP_DIRECTIONS` y `ActiveEffect#icon` eliminados (el retrato usa ahora los efectos del núcleo de Argon).
- Hook `renderActorSheet` (jQuery) → `renderActorSheetV2` (HTMLElement); registrado una sola vez y compatible con fichas de PNJ/criatura, que usan `data-item-uuid`.
- Datos del sistema CoC7 v2: `system.skills` ya no existe (las habilidades se leen de los Items), munición en `system.ammo` / `system.bullets`, etiquetas de características desde el esquema, `Item#getChatData`/`sendToChat` sustituidos por una tarjeta propia, API de recarga en `item.system`.
- Tiradas de habilidad por UUID (`actor.skillCheck(uuid)`) y de características/atributos con la API actual (`poolModifier`/`difficulty`).
- Icono de Mythos actualizado (el antiguo ya no existe en el sistema).

### Correcciones
- La iniciativa se tira mediante `Combat#rollInitiative` (el sistema redefine `Actor#rollInitiative`).
- Estado muerto/moribundo leído de `system.conditions`; el botón de muerte lanza una tirada de CON.
- `attacksPerRound` (texto) se convierte a número.
- Detección de fuente de luz (Torch) asíncrona y protegida; ya no se registran hooks por cada render.
- Plantilla del acordeón con HTML válido; tooltip de recarga localizado (estaba en alemán).
- Claves de idioma mal formadas (`...desc`) y eventos globales `event` implícitos.
- Eliminado código muerto (`scripts/buttons/CoC7ItemButton.js`) y claves de idioma heredadas sin uso.

### Mejoras
- Tooltips enriquecidos: valores normal/difícil/extremo de características y habilidades, daño, alcance, munición y propiedades de armas.
- Categoría «Otras» en el panel de habilidades para las que no pertenecen a ningún grupo; categorías vacías ocultas.
- Cajón de características con cabeceras de columna y orden alfabético correcto (acentos).
- Traducción al español completa y alemán completado.
