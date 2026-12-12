// Auto-Senden ist nur mit dem privaten Testfragment in der URL aktiv.
// Die normale GitHub-Pages-Adresse löst keine Übertragung aus.
const WORKER_URL = "https://lingering-shadow-6585.chat-abi-9073342e.workers.dev";
const statusMessage = document.querySelector("#statusMessage");
const notice = document.querySelector("#notice");
const results = document.querySelector("#results");
function status(text) { statusMessage.textContent = text; }
function setText(id, value) { document.getElementById(id).textContent = value || "Nicht verfügbar"; }

async function collectDeviceInfo() {
  let battery = "Nicht unterstützt / unbekannt";
  if (typeof navigator.getBattery === "function") {
    try {
      const info = await navigator.getBattery();
      battery = info.level == null ? "Unbekannt" : `${Math.round(info.level * 100)} %`;
      if (info.charging) battery += " (lädt)";
    } catch { battery = "Vom Browser nicht freigegeben"; }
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

async function runAutomaticTest() {
  // The key appears only in the private URL fragment, not in public source code.
  const match = window.location.hash.match(/^#autotest=([A-Za-z0-9_-]+)$/);
  if (!match) {
    status("Automatischer Versand ist deaktiviert. Verwende nur deine private Test-URL, wenn du den kompletten Versand auslösen willst.");
    return;
  }
  const testKey = match[1];
  notice.textContent = "AUTO-TEST AKTIV: Beim Öffnen dieser privaten Test-URL werden die unten angezeigten Browser-/Geräteinformationen und die vom Worker ermittelte IP-Adresse automatisch an deinen Telegram-Chat gesendet. Öffne diese spezielle URL nicht, wenn du das nicht möchtest. Jede erneute Öffnung kann eine weitere Nachricht senden.";
  notice.classList.add("notice-box");
  status("Lese verfügbare Geräteinformationen …");
  const device = await collectDeviceInfo();
  setText("browser", device.userAgent);
  setText("platform", device.platform);
  setText("screenSize", device.screen);
  setText("language", device.language);
  setText("cores", device.cores);
  setText("memory", device.memory);
  setText("battery", device.battery);
  results.hidden = false;

  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "auto_test", testKey, device })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    status("Testdaten an Telegram gesendet. Die IP-Adresse wurde auf dem Worker ermittelt.");
  } catch (error) {
    status(`Senden fehlgeschlagen: ${error.message}. Prüfe Worker-Code, AUTO_TEST_KEY, Secrets und ALLOWED_ORIGIN.`);
  }
}

runAutomaticTest();
