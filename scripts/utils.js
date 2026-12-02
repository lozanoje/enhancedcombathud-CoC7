export const ModuleName = "enhancedcombathud-CoC7";
export const SystemId = "CoC7";

const localize = (key) => game.i18n.localize(key);

/* -------------------------------------------- */
/*  Helpers genericos (API de Foundry v14)      */
/* -------------------------------------------- */

export function enrichHTML(html) {
    return foundry.applications.ux.TextEditor.implementation.enrichHTML(html ?? "", {});
}

export function renderModuleTemplate(path, data) {
    return foundry.applications.handlebars.renderTemplate(path, data);
}

export function compareByName(a, b) {
    return (a.name ?? "").localeCompare(b.name ?? "", game.i18n.lang);
}

/**
 * Consume una accion del panel de acciones (si existe).
 * @param {string} type  Solo "action" consume actualmente.
 */
export function consumeAction(type = "action") {
    if (type !== "action") return;
    const panel = ui.ARGON?.components?.main?.find((component) => typeof component.actionsUsed === "number");
    if (!panel) return;
    panel.actionsUsed++;
    panel.updateActionUse();
}

/**
 * Publica en el chat una tarjeta con la descripcion de un objeto.
 * @param {Actor} actor
 * @param {Item} item
 * @param {TokenDocument|null} tokenDocument
 */
export async function postItemCard(actor, item, tokenDocument = null) {
    const description = await enrichHTML(item.system.description?.value);
    const content = await renderModuleTemplate(`modules/${ModuleName}/templates/item-card.hbs`, {
        actor,
        item,
        description
    });
    return ChatMessage.create({
        content,
        speaker: ChatMessage.getSpeaker({ actor, token: tokenDocument ?? actor.token }),
        flags: { "core.canPopout": true }
    });
}

/* -------------------------------------------- */
/*  Tooltips                                    */
/* -------------------------------------------- */

function itemTypeLabel(type) {
    const key = CONFIG.Item.typeLabels?.[type] ?? `TYPES.Item.${type}`;
    const label = localize(key);
    return label === key ? type : label;
}

/** Valores de dificultad normal / dificil / extrema para un porcentaje. */
function difficultyDetails(value) {
    const percent = Number(value);
    if (!Number.isFinite(percent)) return [];
    return [
        { label: "CoC7.RollDifficultyRegular", value: percent },
        { label: "CoC7.RollDifficultyHard", value: Math.floor(percent / 2) },
        { label: "CoC7.RollDifficultyExtreme", value: Math.floor(percent / 5) }
    ];
}

/** Propiedades booleanas activas de un objeto, con la etiqueta que define el sistema. */
function activeProperties(item) {
    const schema = item.system.schema?.getField?.("properties");
    const properties = [];
    for (const [key, value] of Object.entries(item.system.properties ?? {})) {
        if (value !== true) continue;
        const label = schema?.getField?.(key)?.label;
        if (label) properties.push({ label });
    }
    return properties;
}

function joinValues(values) {
    return values.filter((value) => value !== "" && value != null).join(" / ");
}

const baseTooltip = () => ({
    title: "",
    description: "",
    subtitle: "",
    details: [],
    properties: [],
    propertiesLabel: `${ModuleName}.tooltip.properties.name`,
    footerText: ""
});

export function getCharacteristicTooltip(actor, key) {
    const field = actor.system.schema.getField("characteristics")?.getField(key);
    return {
        ...baseTooltip(),
        title: localize(field?.hint ?? field?.label ?? key),
        subtitle: localize("CoC7.Characteristic"),
        details: difficultyDetails(actor.system.characteristics?.[key]?.value)
    };
}

export async function getItemTooltip(item) {
    if (!item?.system) return null;

    const system = item.system;
    const tooltip = {
        ...baseTooltip(),
        title: item.name,
        subtitle: itemTypeLabel(item.type),
        description: await enrichHTML(system.description?.value),
        properties: activeProperties(item)
    };

    switch (item.type) {
        case "skill":
            tooltip.subtitle = localize("CoC7.Skill");
            tooltip.details = difficultyDetails(system.value);
            break;

        case "weapon": {
            const skill = system.skillMain;
            if (skill) {
                tooltip.details.push({
                    label: "CoC7.Skill",
                    value: `${skill.name} (${skill.system?.value ?? "?"}%)`
                });
            }
            const ranges = Object.values(system.range ?? {});
            const damage = joinValues(ranges.map((range) => range.damage));
            if (damage) tooltip.details.push({ label: `${ModuleName}.tooltip.damage.name`, value: damage });
            const range = joinValues(ranges.map((entry) => entry.value));
            if (range) tooltip.details.push({ label: `${ModuleName}.tooltip.range.name`, value: range });
            if (Number(system.bullets) > 0) {
                tooltip.details.push({ label: `${ModuleName}.tooltip.ammo.name`, value: `${system.ammo ?? 0} / ${system.bullets}` });
            }
            if (system.properties?.rngd === false) {
                tooltip.properties.unshift({ label: "CoC7.Weapon.Property.Melee" });
            }
            break;
        }

        case "item":
            if (Number.isFinite(Number(system.quantity))) {
                tooltip.details.push({ label: `${ModuleName}.tooltip.quantity.name`, value: system.quantity });
            }
            break;
    }

    return tooltip;
}

/** Tooltip de una accion especial del HUD (ver specialitems.js). */
export function getActionTooltip(action) {
    return {
        ...baseTooltip(),
        title: action.name,
        description: action.description ?? ""
    };
}
