import { ModuleName } from "./utils.js";

Hooks.once("init", () => {
    // Foundry localiza automaticamente las claves i18n que se pasan en name/hint.
    game.settings.register(ModuleName, "ShowSkills", {
        name: `${ModuleName}.Settings.ShowSkills.name`,
        hint: `${ModuleName}.Settings.ShowSkills.descrp`,
        scope: "client",
        config: true,
        type: Boolean,
        default: false,
        requiresReload: true
    });

    game.settings.register(ModuleName, "ShowSkillsWithAttribs", {
        name: `${ModuleName}.Settings.ShowSkillsWithAttribs.name`,
        hint: `${ModuleName}.Settings.ShowSkillsWithAttribs.descrp`,
        scope: "client",
        config: true,
        type: Boolean,
        default: false,
        requiresReload: true
    });
});
