import { ModuleName, compareByName, getCharacteristicTooltip, getItemTooltip } from "./utils.js";

export let CoC7DrawerPanel = null;

const GRID_COLUMNS = "1fr 3.5em 3.5em 3.5em";

Hooks.on("argonInit", (CoreHUD) => {
    const ARGON = CoreHUD.ARGON;

    CoC7DrawerPanel = class CoC7DrawerPanel extends ARGON.DRAWER.DrawerPanel {

        get title() {
            let title = game.i18n.localize("CoC7.Characteristics");
            if (game.settings.get(ModuleName, "ShowSkillsWithAttribs")) {
                title += ` & ${game.i18n.localize("CoC7.Skills")}`;
            }
            return title;
        }

        get categories() {
            const categories = [];

            const characteristics = this._characteristicButtons();
            if (characteristics.length) {
                categories.push(this._category(game.i18n.localize("CoC7.Characteristics"), characteristics));
            }

            if (game.settings.get(ModuleName, "ShowSkillsWithAttribs")) {
                const skills = this._skillButtons();
                if (skills.length) {
                    categories.push(this._category(game.i18n.localize("CoC7.Skills"), skills));
                }
            }

            return categories;
        }

        _category(label, buttons) {
            return {
                gridCols: GRID_COLUMNS,
                captions: [
                    { label, align: "left" },
                    { label: "%", align: "center" },
                    { label: "½", align: "center" },
                    { label: "⅕", align: "center" }
                ],
                buttons
            };
        }

        /** Cuatro columnas: nombre y valor normal / dificil / extremo. */
        _rowButtons(name, value, roll) {
            const cell = (label, difficulty) => ({
                label,
                onClick: (event) => roll(event, difficulty)
            });
            return [
                cell(name, undefined),
                cell(value, undefined),
                cell(Math.floor(value / 2), 2),
                cell(Math.floor(value / 5), 3)
            ];
        }

        _characteristicButtons() {
            const schema = this.actor.system.schema.getField("characteristics");
            const characteristics = this.actor.system.characteristics ?? {};

            return Object.keys(characteristics)
                .map((key) => ({ key, label: game.i18n.localize(schema?.getField(key)?.label ?? key) }))
                .sort(compareByName)
                .map(({ key, label }) => {
                    const value = Number(characteristics[key].value) || 0;
                    const roll = (event, difficulty) => this.actor.characteristicCheck(
                        key,
                        event.shiftKey,
                        difficulty ? { difficulty } : {}
                    );
                    return new TooltipDrawerButton(
                        this._rowButtons(label, value, roll),
                        () => getCharacteristicTooltip(this.actor, key)
                    );
                });
        }

        _skillButtons() {
            return this.actor.items
                .filter((item) => item.type === "skill")
                .sort(compareByName)
                .map((item) => {
                    const value = Number(item.system.value) || 0;
                    const roll = (event, difficulty) => this.actor.skillCheck(
                        item.uuid,
                        event.shiftKey,
                        difficulty ? { difficulty } : {}
                    );
                    return new TooltipDrawerButton(
                        this._rowButtons(item.name, value, roll),
                        () => getItemTooltip(item)
                    );
                });
        }
    };

    class TooltipDrawerButton extends ARGON.DRAWER.DrawerButton {

        constructor(buttons, tooltipProvider) {
            super(buttons);
            this._tooltipProvider = tooltipProvider;
        }

        get hasTooltip() {
            return true;
        }

        async getTooltipData() {
            return this._tooltipProvider();
        }
    }
});
