// Fills the setup page with this laptop's live addresses from /setup/info.
function links(box, urls, empty) {
  box.replaceChildren();
  if (urls.length === 0) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = empty;
    box.append(p);
    return;
  }
  for (const url of urls) {
    const a = document.createElement("a");
    a.href = url;
    a.textContent = url;
    box.append(a, document.createElement("br"));
  }
}

try {
  const res = await fetch("/setup/info", { cache: "no-store" });
  const info = await res.json();
  document.getElementById("hotspot").textContent = info.hotspotIp;
  if (!info.caAvailable) {
    document.getElementById("ca-links").hidden = true;
    document.getElementById("ca-missing").hidden = false;
  }
  const httpsEmpty = info.https
    ? `No Wi-Fi address found. With Mobile Hotspot it is https://${info.hotspotIp}:${info.httpsPort}`
    : "The secure address is turned off on this laptop.";
  links(document.getElementById("https-urls"), info.httpsUrls, httpsEmpty);
  links(document.getElementById("http-urls"), info.httpUrls,
    `No Wi-Fi address found. With Mobile Hotspot it is http://${info.hotspotIp}:${info.port}`);
} catch {
  document.getElementById("https-urls").textContent = "Could not load the addresses. Is the laptop still running the app?";
}
