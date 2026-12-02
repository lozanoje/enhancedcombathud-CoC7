import { ModuleName } from "./utils.js";

export let CoC7PortraitPanel = null;

Hooks.on("argonInit", (CoreHUD) => {
    const ARGON = CoreHUD.ARGON;

    CoC7PortraitPanel = class CoC7PortraitPanel extends ARGON.PORTRAIT.PortraitPanel {

        get classes() {
            return [...super.classes, "coc7-portrait"];
        }

        get description() {
            const { system } = this.actor;
            const occupation = this.actor.items.find((item) => item.type === "occupation")?.name
                ?? system.infos?.occupation
                ?? "";

            const parts = [];
            if (occupation) parts.push(occupation);
            if (system.infos?.age) parts.push(`${game.i18n.localize("CoC7.Age")} ${system.infos.age}`);
            return parts.join(", ");
        }

        get isDead() {
            return !!this.actor.system.conditions?.dead?.value;
        }

        get isDying() {
            return !!this.actor.system.conditions?.dying?.value;
        }

        /** Un investigador moribundo debe superar una tirada de CON para seguir con vida. */
        async _onDeathSave(event) {
            if (this.isDead) return;
            await this.actor.characteristicCheck("con", event.shiftKey);
        }

        async getStatBlocks() {
            return [];
        }

        async _getButtons() {
            return [
                {
                    id: "roll-initiative",
                    icon: "fas fa-dice-d20",
                    label: game.i18n.localize(`${ModuleName}.hud.initiativeroll.name`),
                    onClick: () => this._rollInitiative()
                },
                {
                    id: "open-sheet",
                    icon: "fas fa-suitcase",
                    label: game.i18n.localize(`${ModuleName}.hud.charactersheet.name`),
                    onClick: () => this.actor.sheet.render(true)
                },
                {
                    id: "toggle-minimize",
                    icon: "fas fa-caret-down",
                    label: game.i18n.localize(`${ModuleName}.hud.minimize.name`),
                    onClick: () => ui.ARGON.toggleMinimize()
                }
            ];
        }

        /**
         * El sistema CoC7 sustituye Actor#rollInitiative (devuelve un valor en lugar de
         * gestionar el combate), por lo que se tira a traves del Combat, que el sistema adapta.
         */
        async _rollInitiative() {
            const token = this.token;
            if (!token || !canvas.scene) return;

            let combat = game.combat;
            if (!combat) {
                combat = await getDocumentClass("Combat").create({ scene: canvas.scene.id });
                await combat.activate({ render: true });
            }

            let combatant = combat.combatants.find((c) => c.tokenId === token.id);
            if (!combatant) {
                [combatant] = await combat.createEmbeddedDocuments("Combatant", [{
                    tokenId: token.id,
                    sceneId: canvas.scene.id,
                    actorId: this.actor.id,
                    hidden: token.document.hidden
                }]);
            }

            if (combatant.initiative != null) {
                const confirmed = await foundry.applications.api.DialogV2.confirm({
                    window: { title: game.i18n.localize("enhancedcombathud.confirmRerollInitiativeTitle") },
                    content: game.i18n.localize("enhancedcombathud.confirmRerollInitiativeContent"),
                    defaultYes: false
                });
                if (!confirmed) return;
            }

            await combat.rollInitiative([combatant.id]);
        }

        _sideStats() {
            const { attribs } = this.actor.system;
            const value = (stat) => stat?.value ?? "-";
            const check = (attribute) => (event) => this.actor.attributeCheck(attribute, event.shiftKey);

            return {
                left: [
                    { text: game.i18n.localize("CoC7.HP") },
                    { text: value(attribs.hp) },
                    { text: "/" },
                    { text: attribs.hp?.max ?? "-" }
                ],
                center: [
                    { text: game.i18n.localize("CoC7.SAN"), onclick: check("san") },
                    { text: value(attribs.san), onclick: check("san") },
                    { text: "/", onclick: check("san") },
                    { text: attribs.san?.max ?? "-", onclick: check("san") }
                ],
                right: [
                    { text: game.i18n.localize("CoC7.Luck"), onclick: check("lck") },
                    { text: value(attribs.lck), onclick: check("lck") }
                ]
            };
        }

        async _renderInner(data) {
            await super._renderInner(data);

            const tooltips = {
                center: `${ModuleName}.items.SanityCheck.name`,
                right: `${ModuleName}.items.LuckCheck.name`
            };

            for (const [position, stats] of Object.entries(this._sideStats())) {
                const container = document.createElement("div");
                container.classList.add("coc7-portrait-stats", `coc7-portrait-stats-${position}`);

                const block = document.createElement("div");
                block.classList.add("portrait-stat-block", "coc7-portrait-stat");
                if (tooltips[position]) block.dataset.tooltip = game.i18n.localize(tooltips[position]);

                for (const stat of stats) {
                    const span = document.createElement("span");
                    span.textContent = stat.text;
                    if (stat.onclick) {
                        span.classList.add("clickable");
                        span.addEventListener("click", stat.onclick);
                    }
                    block.appendChild(span);
                }

                container.appendChild(block);
                this.element.appendChild(container);
            }
        }
    };
});
