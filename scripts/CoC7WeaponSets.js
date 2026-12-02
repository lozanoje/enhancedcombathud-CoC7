import { ModuleName } from "./utils.js";

export let CoC7WeaponSets = null;

Hooks.on("argonInit", (CoreHUD) => {
    const ARGON = CoreHUD.ARGON;

    CoC7WeaponSets = class CoC7WeaponSets extends ARGON.WeaponSets {

        async getDefaultSets() {
            const weapons = this.actor.items.filter((item) => item.type === "weapon");

            return {
                1: {
                    primary: weapons[0]?.uuid ?? null,
                    secondary: weapons[1]?.uuid ?? null
                },
                2: {
                    primary: weapons[2]?.uuid ?? null,
                    secondary: weapons[3]?.uuid ?? null
                }
            };
        }

        async _onSetChange({ sets, active }) {
            // Los botones de arma se actualizan solos mediante el hook argon-onSetChangeUpdateItem
        }

        get template() {
            return `modules/${ModuleName}/templates/CoC7WeaponSets.hbs`;
        }
    };
});

/**
 * Permite arrastrar las armas de la ficha (personaje y PNJ/criatura) a los
 * conjuntos de armas del HUD. Se registra una sola vez, no por cada HUD.
 */
Hooks.on("renderActorSheetV2", (sheet, element) => {
    const rows = element.querySelectorAll(".weapon-row[data-item-uuid], .combat-row[data-item-uuid]");
    for (const row of rows) {
        if (row.dataset.echDrag) continue;
        row.dataset.echDrag = "1";
        row.draggable = true;
        row.addEventListener("dragstart", (event) => {
            event.dataTransfer.setData("text/plain", JSON.stringify({
                type: "Item",
                uuid: row.dataset.itemUuid
            }));
        });
    }
});
