export let CoC7MovementHud = null;

// MOV tipico de un humano adulto, usado solo si el actor no tiene MOV definido
const FALLBACK_MOV = 8;

Hooks.on("argonInit", (CoreHUD) => {
    const ARGON = CoreHUD.ARGON;

    CoC7MovementHud = class CoC7MovementHud extends ARGON.MovementHud {

        get movementMax() {
            const mov = Number(this.actor?.system?.attribs?.mov?.value);
            return mov > 0 ? mov : FALLBACK_MOV;
        }
    };
});
