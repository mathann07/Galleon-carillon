(function (global) {
  "use strict";

  const GC = (global.GalleonCarillon = global.GalleonCarillon || {});

  const KEY_BINDINGS = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "up",
    KeyW: "up",
    ArrowDown: "down",
    KeyS: "down",
  };

  function createInput() {
    const active = {
      left: false,
      right: false,
      up: false,
      down: false,
    };

    function onKeyDown(e) {
      const action = KEY_BINDINGS[e.code];
      if (!action) return;
      e.preventDefault();
      active[action] = true;
    }

    function onKeyUp(e) {
      const action = KEY_BINDINGS[e.code];
      if (!action) return;
      active[action] = false;
    }

    function onBlur() {
      active.left = false;
      active.right = false;
      active.up = false;
      active.down = false;
    }

    function attach() {
      global.addEventListener("keydown", onKeyDown, { passive: false });
      global.addEventListener("keyup", onKeyUp);
      global.addEventListener("blur", onBlur);
    }

    function detach() {
      global.removeEventListener("keydown", onKeyDown);
      global.removeEventListener("keyup", onKeyUp);
      global.removeEventListener("blur", onBlur);
      onBlur();
    }

    function getMoveVector() {
      let x = (active.right ? 1 : 0) - (active.left ? 1 : 0);
      let y = (active.down ? 1 : 0) - (active.up ? 1 : 0);

      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }

      return { x: x, y: y };
    }

    return {
      attach: attach,
      detach: detach,
      getMoveVector: getMoveVector,
      active: active,
    };
  }

  GC.Input = {
    createInput: createInput,
  };
})(window);
