import { ModuleName, SystemId } from "./utils.js";

/**
 * Los mundos pueden sobrescribir la descripcion de las acciones del HUD creando
 * un objeto de mundo llamado "_argonUI_<Clave>" (p. ej. "_argonUI_DodgeCheck").
 */
export const ItemReplacementID = "_argonUI_";

function describe(key) {
    const replacement = game.items?.find((item) => item.name === ItemReplacementID + key);
    return replacement?.system?.description?.value || game.i18n.localize(`${ModuleName}.items.${key}.desc`);
}

function entry(key, data = {}) {
    return {
        key,
        name: game.i18n.localize(`${ModuleName}.items.${key}.name`),
        description: describe(key),
        actiontype: "action",
        ...data
    };
}

/**
 * Acciones especiales del HUD. Son descriptores simples (no documentos Item):
 * se construyen al usarse para que los textos respeten el idioma activo.
 */
export function getSpecialActions() {
    return {
        mythos: entry("CthulhuMythosCheck", {
            img: `systems/${SystemId}/assets/game-icons/lorc/tentacles-skull.svg`,
            skillId: "i.skill.cthulhu-mythos"
        }),
        dodge: entry("DodgeCheck", {
            img: "modules/enhancedcombathud/icons/dodging.webp",
            skillId: "i.skill.dodge"
        }),
        skills: entry("Skills", {
            img: "modules/enhancedcombathud/icons/mighty-force.webp"
        })
    };
}

/**
 * Grupos de habilidades del panel de habilidades. `skillIds` son prefijos del
 * CoC ID de cada habilidad (i.skill.<prefijo>...).
 */
const SKILL_GROUPS = {
    AcademicSkills: ["anthropology", "archaeology", "history", "science-"],
    ArtCraftSkills: ["art-craft-"],
    AthleticSkills: ["climb", "jump", "swim"],
    DeceiveSkills: ["fast-talk", "disguise", "sleight-of-hand"],
    MedicalSkills: ["first-aid", "medicine"],
    NatureTransportSkills: ["drive-auto", "track-", "natural-world", "navigate", "pilot", "ride", "survival"],
    NoticeSkills: ["spot-hidden", "listen"],
    PsychologySkills: ["psychology", "psychoanalysis", "hypnosis"],
    ResearchSkills: ["law", "library-use", "accounting"],
    ScienceSkills: ["science-"],
    SocialSkills: ["charm", "intimidate", "fast-talk", "persuade", "credit-rating"],
    StealthSkills: ["stealth", "locksmith"],
    TechnologySkills: ["mechanical-repair", "electrical-repair", "electronics", "operate-heavy-machinery"]
};

export function getSkillGroups() {
    return Object.entries(SKILL_GROUPS).map(([key, skillIds]) => entry(key, { skillIds }));
}
