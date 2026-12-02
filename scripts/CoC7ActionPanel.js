import { getSpecialActions, getSkillGroups } from "./specialitems.js";
import {
    ModuleName,
    SystemId,
    compareByName,
    consumeAction,
    getActionTooltip,
    getItemTooltip,
    postItemCard
} from "./utils.js";

export let CoC7ActionPanel = null;

Hooks.on("argonInit", (CoreHUD) => {
    const ARGON = CoreHUD.ARGON;

    /* -------------------------------------------- */
    /*  Integracion opcional con el modulo Torch    */
    /* -------------------------------------------- */

    const torchActive = () => !!game.modules.get("torch")?.active && !!game.Torch;

    function torchIds(actor) {
        const token = ui.ARGON?._token;
        const tokenId = token?.id ?? canvas.scene?.tokens.find((t) => t.actorId === actor.id)?.id;
        return { sceneId: canvas.scene?.id, tokenId };
    }

    async function isLightSource(actor, item) {
        if (!torchActive()) return false;
        try {
            const { sceneId, tokenId } = torchIds(actor);
            if (!sceneId || !tokenId) return false;
            return (await game.Torch.inventory(sceneId, tokenId, item.name)) !== 0;
        } catch (error) {
            console.warn(`${ModuleName} | Torch no disponible`, error);
            return false;
        }
    }

    /* -------------------------------------------- */
    /*  Panel de acciones                           */
    /* -------------------------------------------- */

    CoC7ActionPanel = class CoC7ActionPanel extends ARGON.MAIN.ActionPanel {

        constructor(...args) {
            super(...args);
            this.actionsUsed = 0;
        }

        get label() {
            return `${ModuleName}.hud.actions.name`;
        }

        get maxActions() {
            // attacksPerRound es un texto en NPC/criaturas (p. ej. "2") y no existe en personajes
            const attacks = parseInt(this.actor?.system?.special?.attacksPerRound, 10);
            return Number.isFinite(attacks) && attacks > 0 ? attacks : 1;
        }

        get currentActions() {
            return Math.max(0, this.maxActions - this.actionsUsed);
        }

        _onNewRound(combat) {
            this.actionsUsed = 0;
            this.updateActionUse();
        }

        async _getButtons() {
            const { mythos, dodge, skills } = getSpecialActions();

            const buttons = [
                new CoC7WeaponItemButton({ item: null, isWeaponSet: true, isPrimary: true }),
                new CoC7WeaponItemButton({ item: null, isWeaponSet: true, isPrimary: false }),
                new ARGON.MAIN.BUTTONS.SplitButton(
                    new CoC7SpecialActionButton(mythos),
                    new CoC7SpecialActionButton(dodge)
                ),
                new CoC7ItemButtonPanelButton({ type: "weapon", color: 0 }),
                new CoC7ItemButtonPanelButton({ type: "item", color: 0 })
            ];

            if (game.settings.get(ModuleName, "ShowSkills")) {
                buttons.push(new CoC7SkillButtonPanelButton(skills, getSkillGroups()));
            }

            return buttons;
        }
    };

    /* -------------------------------------------- */
    /*  Botones de objeto                           */
    /* -------------------------------------------- */

    class CoC7ItemButton extends ARGON.MAIN.BUTTONS.ItemButton {

        get hasTooltip() {
            return true;
        }

        get targets() {
            return this.item?.type === "weapon" ? 1 : null;
        }

        get usesAmmo() {
            return this.item?.type === "weapon" && Number(this.item.system.bullets) > 0;
        }

        get quantity() {
            return this.usesAmmo ? this.item.system.ammo : null;
        }

        async getData() {
            const data = await super.getData();
            data.hasAmmo = this.usesAmmo;
            return data;
        }

        async getTooltipData() {
            return getItemTooltip(this.item);
        }

        async _onLeftClick(event) {
            if (this.item.type !== "item") return;
            await postItemCard(this.actor, this.item, this.token?.document);
            consumeAction("action");
        }

        get template() {
            return `modules/${ModuleName}/templates/CoC7ItemButton.hbs`;
        }
    }

    class CoC7LightSourceButton extends CoC7ItemButton {

        async _onLeftClick(event) {
            if (!torchActive()) return super._onLeftClick(event);

            const { sceneId, tokenId } = torchIds(this.actor);
            const name = this.item.name;
            try {
                if ((await game.Torch.currentSource(sceneId, tokenId)) !== name) {
                    await game.Torch.extinguish(sceneId, tokenId);
                    await game.Torch.selectSource(sceneId, tokenId, name);
                }
                if (!(await game.Torch.sourceExhausted(sceneId, tokenId, name))) {
                    await game.Torch.toggle(sceneId, tokenId);
                } else {
                    ui.notifications.warn(game.i18n.localize("torch.help.supplyExhausted.body"));
                }
                consumeAction("action");
            } catch (error) {
                console.warn(`${ModuleName} | Error al usar Torch`, error);
                return super._onLeftClick(event);
            }
        }
    }

    class CoC7SkillItemButton extends CoC7ItemButton {

        async _onLeftClick(event) {
            consumeAction("action");
            return this.actor.skillCheck(this.item.uuid, event.shiftKey);
        }
    }

    class CoC7WeaponItemButton extends CoC7ItemButton {

        _isReloadClick(event) {
            return !!event.target?.closest?.(".reload-weapon");
        }

        async _onPreLeftClick(event) {
            if (this._isReloadClick(event)) {
                if (event.shiftKey) await this.item.system.reload();
                else await this.item.system.addAmmunition();
                consumeAction("action");
                return;
            }
            return super._onPreLeftClick(event);
        }

        async _onRightClick(event) {
            if (this._isReloadClick(event)) {
                const ammo = event.shiftKey ? 0 : Math.max(0, (this.item.system.ammo ?? 0) - 1);
                await this.item.system.setBullets(ammo);
                consumeAction("action");
                return;
            }
            return super._onRightClick(event);
        }

        async _onLeftClick(event) {
            if (this.usesAmmo && !(this.item.system.ammo > 0)) {
                ui.notifications.warn(game.i18n.localize("CoC7.OutOfAmmo"));
                return;
            }
            consumeAction("action");
            return this.actor.weaponCheck({ id: this.item.id }, event.shiftKey);
        }
    }

    /* -------------------------------------------- */
    /*  Botones que abren paneles                   */
    /* -------------------------------------------- */

    class CoC7ButtonPanelButton extends ARGON.MAIN.BUTTONS.ButtonPanelButton {

        constructor({ type, color }) {
            super();
            this.type = type;
            this.color = color;
        }

        get colorScheme() {
            return this.color;
        }

        get template() {
            return `modules/${ModuleName}/templates/CoC7ButtonPanelButton.hbs`;
        }
    }

    class CoC7ItemButtonPanelButton extends CoC7ButtonPanelButton {

        get label() {
            return `${ModuleName}.types.item.${this.type}`;
        }

        get icon() {
            switch (this.type) {
                case "item": return "modules/enhancedcombathud/icons/svg/backpack.svg";
                case "weapon": return "modules/enhancedcombathud/icons/svg/crossed-swords.svg";
            }
        }

        async getData() {
            return { ...(await super.getData()), label: this.label };
        }

        async _getPanel() {
            const items = this.actor.items
                .filter((item) => item.type === this.type)
                .sort((a, b) => a.sort - b.sort);

            const buttons = [];
            for (const item of items) {
                if (this.type === "weapon") {
                    buttons.push(new CoC7WeaponItemButton({ item }));
                } else if (await isLightSource(this.actor, item)) {
                    buttons.push(new CoC7LightSourceButton({ item }));
                } else {
                    buttons.push(new CoC7ItemButton({ item }));
                }
            }
            return new ARGON.MAIN.BUTTON_PANELS.ButtonPanel({ buttons });
        }
    }

    class CoC7SkillButtonPanelButton extends CoC7ButtonPanelButton {

        constructor(action, groups) {
            super({ type: "skill", color: 0 });
            this.action = action;
            this.groups = groups;
        }

        get label() {
            return this.action.name;
        }

        get icon() {
            return this.action.img;
        }

        get hasTooltip() {
            return true;
        }

        async getTooltipData() {
            return getActionTooltip(this.action);
        }

        async _getPanel() {
            const skillItems = this.actor.items.filter((item) => item.type === "skill");
            const used = new Set();
            const categories = [];

            const makeCategory = (label, skills) => new CoC7SkillAccordionPanelCategory({
                label,
                buttons: skills.map((item) => new CoC7SkillItemButton({ item }))
            });

            for (const group of [...this.groups].sort(compareByName)) {
                const skills = skillItems
                    .filter((item) => {
                        const cocid = item.flags?.[SystemId]?.cocidFlag?.id ?? "";
                        return group.skillIds.some((skillId) => cocid.startsWith(`i.skill.${skillId}`));
                    })
                    .sort(compareByName);
                if (!skills.length) continue;
                skills.forEach((item) => used.add(item.id));
                categories.push(makeCategory(group.name, skills));
            }

            // Habilidades que no pertenecen a ningun grupo (personalizadas, combate, idiomas...)
            const others = skillItems.filter((item) => !used.has(item.id)).sort(compareByName);
            if (others.length) {
                categories.push(makeCategory(game.i18n.localize(`${ModuleName}.items.OtherSkills.name`), others));
            }

            return new ARGON.MAIN.BUTTON_PANELS.ACCORDION.AccordionPanel({ accordionPanelCategories: categories });
        }
    }

    class CoC7SkillAccordionPanelCategory extends ARGON.MAIN.BUTTON_PANELS.ACCORDION.AccordionPanelCategory {

        get template() {
            return `modules/${ModuleName}/templates/CoC7SkillAccordionPanelCategory.hbs`;
        }
    }

    /* -------------------------------------------- */
    /*  Acciones especiales (Mythos, Esquivar)      */
    /* -------------------------------------------- */

    class CoC7SpecialActionButton extends ARGON.MAIN.BUTTONS.ActionButton {

        constructor(action) {
            super();
            this.action = action;
        }

        get label() {
            return this.action.name;
        }

        get icon() {
            return this.action.img;
        }

        get hasTooltip() {
            return true;
        }

        get colorScheme() {
            switch (this.action.actiontype) {
                case "maneuver": return 1;
                case "react": return 3;
                default: return 0;
            }
        }

        async getTooltipData() {
            return getActionTooltip(this.action);
        }

        async _onLeftClick(event) {
            if (!this.action.skillId) return;
            consumeAction(this.action.actiontype);
            return this.actor.skillCheck({ name: this.action.skillId }, event.shiftKey);
        }
    }
});
