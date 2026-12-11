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
  button.setAttribute("aria-label", "Install this app on your device");
  Object.assign(button.style, {
    position: "fixed", right: "14px", bottom: "14px", zIndex: "20", padding: "8px 14px",
    borderRadius: "999px", border: "1px solid var(--line, #dfe3e8)", background: "var(--card, #fff)",
    color: "var(--accent, #1f6feb)", font: "inherit", fontSize: ".9rem", fontWeight: "600",
    boxShadow: "0 2px 8px rgba(0,0,0,.12)", cursor: "pointer",
  });
  button.addEventListener("click", async () => {
    if (!deferred) return;
    button.hidden = true;
    deferred.prompt();
    await deferred.userChoice.catch(() => null);
    deferred = null;
  });
  document.body.append(button);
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
