// Trage hier nach dem Erstellen deines Cloudflare Workers dessen URL ein.
// Beispiel: https://device-inspector-api.DEIN-NAME.workers.dev
const WORKER_URL = "https://lingering-shadow-6585.chat-abi-9073342e.workers.dev";

const scanButton = document.querySelector("#scanButton");
const sendButton = document.querySelector("#sendButton");
const results = document.querySelector("#results");
const statusMessage = document.querySelector("#statusMessage");

let deviceData = null;

function setText(id, value) {
  document.getElementById(id).textContent = value || "Nicht verfügbar";
}
function displayStatus(message) {
  statusMessage.textContent = message;
}

async function collectDeviceInfo() {
  let battery = "Nicht unterstützt / unbekannt";
  if (typeof navigator.getBattery === "function") {
    try {
      const batteryInfo = await navigator.getBattery();
      battery = batteryInfo.level == null ? "Unbekannt" : `${Math.round(batteryInfo.level * 100)} %`;
      if (batteryInfo.charging) battery += " (lädt)";
    } catch {
      battery = "Vom Browser nicht freigegeben";
    }
  }

  return {
    userAgent: navigator.userAgent || "Nicht verfügbar",
    platform: navigator.userAgentData?.platform || navigator.platform || "Nicht verfügbar",
    screen: `${window.screen.width} × ${window.screen.height} (${window.devicePixelRatio || 1}x)`,
    language: navigator.language || "Nicht verfügbar",
    cores: navigator.hardwareConcurrency ? String(navigator.hardwareConcurrency) : "Nicht verfügbar",
    memory: navigator.deviceMemory ? `ca. ${navigator.deviceMemory} GB` : "Nicht verfügbar",
    battery
  };
}

scanButton.addEventListener("click", async () => {
  scanButton.disabled = true;
  displayStatus("Lese lokal verfügbare Informationen …");
  deviceData = await collectDeviceInfo();
  setText("browser", deviceData.userAgent);
  setText("platform", deviceData.platform);
  setText("screenSize", deviceData.screen);
  setText("language", deviceData.language);
  setText("cores", deviceData.cores);
  setText("memory", deviceData.memory);
  setText("battery", deviceData.battery);
  results.hidden = false;
  scanButton.disabled = false;
  sendButton.disabled = false;
  displayStatus("Die Anzeige war lokal. Es wurde noch nichts gesendet.");
});

sendButton.addEventListener("click", async () => {
  // The clearly labeled button is the user's explicit action to send the displayed data.
  if (!deviceData) {
    displayStatus("Bitte zeige zuerst die Geräteinformationen an.");
    return;
  }
  if (!WORKER_URL.startsWith("https://") || WORKER_URL.includes("PASTE_YOUR")) {
    displayStatus("Noch nicht eingerichtet: Trage zuerst die URL deines Cloudflare Workers in script.js ein.");
    return;
  }

  sendButton.disabled = true;
  displayStatus("Sende die angezeigten Informationen …");
  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consented: true, device: deviceData })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    displayStatus("Erfolgreich gesendet. Du kannst diese Seite jetzt schließen.");
  } catch (error) {
    displayStatus(`Senden fehlgeschlagen: ${error.message}. Prüfe Worker-URL, Secrets und ALLOWED_ORIGIN.`);
  } finally {
    sendButton.disabled = false;
  }
});


// Beim Öffnen nur eine feste Testnachricht senden. Es werden dabei keine
// IP- oder Geräteinformationen an Telegram übertragen.
async function sendPageOpenTestPing() {
  if (!WORKER_URL.startsWith("https://") || WORKER_URL.includes("PASTE_YOUR")) {
    displayStatus("Automatischer Test noch nicht eingerichtet: Prüfe die Worker-URL in script.js.");
    return;
  }
  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "page_open" })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    displayStatus("Automatischer Telegram-Test gesendet. Dabei wurden keine Geräteinformationen übertragen.");
  } catch (error) {
    displayStatus(`Automatischer Telegram-Test fehlgeschlagen: ${error.message}. Prüfe Worker-URL, Secrets und ALLOWED_ORIGIN.`);
  }
}

sendPageOpenTestPing();
