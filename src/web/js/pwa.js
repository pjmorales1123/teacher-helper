// Registers the service worker (HTTPS or localhost only) and shows a small
// "Install app" button when the browser offers installation.
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((err) => {
    console.warn("Service worker not registered:", err);
  });
}

let deferred = null;
let button = null;

function installButton() {
  if (button) return button;
  button = document.createElement("button");
  button.type = "button";
  button.textContent = "Install app";
  button.className = "install-app";
  button.setAttribute("aria-label", "Install this app on your device");
  button.addEventListener("click", async () => {
    if (!deferred) return;
    button.hidden = true;
    deferred.prompt();
    await deferred.userChoice.catch(() => null);
    deferred = null;
  });
  // A page can keep a place for it in its own layout (the sign-in page does), so it covers nothing.
  const slot = document.querySelector("[data-install-slot]");
  if (slot) { button.classList.add(slot.dataset.installSlot === "header" ? "in-header" : "in-flow"); slot.append(button); } else document.body.append(button);
  return button;
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault(); // keep it unobtrusive: our own small button instead of the banner
  deferred = event;
  installButton().hidden = false;
});

window.addEventListener("appinstalled", () => {
  deferred = null;
  if (button) button.hidden = true;
});
