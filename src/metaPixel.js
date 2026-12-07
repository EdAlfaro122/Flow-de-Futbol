const pixelId = "3359571030908894";
const storageKey = "flow-marketing";

let consent;
let initialized = false;

export function marketingConsent() {
  if (consent !== undefined) return consent;
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function setMarketingConsent(value) {
  consent = value;
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    // La preferencia sigue disponible durante la visita.
  }
  if (initialized) window.fbq("consent", value === "yes" ? "grant" : "revoke");
}

export function trackMeta(event) {
  if (marketingConsent() !== "yes") return;
  if (!initialized) {
    const queue = function (...args) {
      if (queue.callMethod) queue.callMethod(...args);
      else queue.queue.push(args);
    };
    queue.queue = [];
    queue.push = queue;
    queue.loaded = true;
    queue.version = "2.0";
    window.fbq = window._fbq = queue;
    queue("set", "autoConfig", false, pixelId);
    queue("init", pixelId);
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.append(script);
    initialized = true;
  }
  window.fbq("trackSingle", pixelId, event);
}
