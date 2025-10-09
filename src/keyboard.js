export function subscribeKeydown(send) {
  function handler(event) {
    send(event.key);
  }
  window.addEventListener("keydown", handler);
  return function () {
    window.removeEventListener("keydown", handler);
  };
}

export function subscribeKeyup(send) {
  function handler(event) {
    send(event.key);
  }
  window.addEventListener("keyup", handler);
  return function () {
    window.removeEventListener("keyup", handler);
  };
}

