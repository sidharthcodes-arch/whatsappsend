const S = window.BBScraperShared;

const BIGRI_BATTA_APP_URL = "https://whatsappsend-beta.vercel.app";

const els = {
  mapsStatusPill: document.getElementById("mapsStatusPill"),
  queryLabel: document.getElementById("queryLabel"),
  batchLimit: document.getElementById("batchLimit"),
  startBatchBtn: document.getElementById("startBatchBtn"),
  extractAllBtn: document.getElementById("extractAllBtn"),
  rangeBtn: document.getElementById("rangeBtn"),
  stopBtn: document.getElementById("stopBtn"),
  onlyMobile: document.getElementById("onlyMobile"),
  dedupPhones: document.getElementById("dedupPhones"),
  statusText: document.getElementById("statusText"),
  progressFill: document.getElementById("progressFill"),
  savedCount: document.getElementById("savedCount"),
  scannedCount: document.getElementById("scannedCount"),
  skippedCount: document.getElementById("skippedCount"),
  previewCard: document.getElementById("previewCard"),
  previewList: document.getElementById("previewList"),
  clearBtn: document.getElementById("clearBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  rangeInfo: document.getElementById("rangeInfo"),
  openAppBtn: document.getElementById("openAppBtn"),
};

let cachedLeads = [];
let activeMapsTabId = null;

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isGoogleMapsUrl(url) {
  return Boolean(url && /https?:\/\/(www\.)?google\.com\/maps|https?:\/\/maps\.google\.com/i.test(url));
}

async function ensureInjected(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["shared.js", "content.js"],
  });
}

async function syncPageContext() {
  const tab = await getActiveTab();
  if (!tab || !isGoogleMapsUrl(tab.url)) {
    activeMapsTabId = null;
    els.mapsStatusPill.textContent = "Not on Maps";
    els.mapsStatusPill.className = "pill warn";
    els.startBatchBtn.disabled = true;
    els.extractAllBtn.disabled = true;
    els.rangeBtn.disabled = true;
    return;
  }

  activeMapsTabId = tab.id;
  els.mapsStatusPill.textContent = "Maps Ready";
  els.mapsStatusPill.className = "pill";
  els.startBatchBtn.disabled = false;
  els.extractAllBtn.disabled = false;
  els.rangeBtn.disabled = false;

  try {
    await ensureInjected(tab.id);
    chrome.tabs.sendMessage(tab.id, { action: "GET_PAGE_CONTEXT" }, (resp) => {
      if (chrome.runtime.lastError || !resp) return;
      if (resp.query && (!els.queryLabel.value.trim() || (!resp.isRunning && cachedLeads.length === 0))) {
        els.queryLabel.value = resp.query;
        chrome.storage.local.set({ queryLabel: resp.query });
      }
    });
  } catch {
    // Ignore transient scripting error
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPreview(leads) {
  if (!leads || leads.length === 0) {
    els.previewCard.style.display = "none";
    els.previewList.innerHTML = "";
    return;
  }
  els.previewCard.style.display = "block";
  const recent = leads.slice(-40).reverse();
  els.previewList.innerHTML = recent
    .map((l) => {
      const meta = [l.category, l.rating ? `${l.rating}★` : "", l.reviews ? `(${l.reviews})` : ""]
        .filter(Boolean)
        .join(" ");
      const tags = [
        l.website ? '<span class="tag tag-web">WEB</span>' : "",
        l.instagram ? '<span class="tag tag-ig">IG</span>' : "",
        l.facebook ? '<span class="tag tag-fb">FB</span>' : "",
      ].join("");
      return `
        <div class="preview-item">
          <div class="lead-main">
            <div class="lead-name">${escapeHtml(l.title)}</div>
            <div class="lead-meta">${escapeHtml(meta || l.address || "Google Maps")}</div>
          </div>
          <div class="lead-right">
            <div class="lead-phone">${escapeHtml(l.phone)}</div>
            ${tags ? `<div class="badges">${tags}</div>` : ""}
          </div>
        </div>
      `;
    })
    .join("");
}

function restoreUI() {
  chrome.storage.local.get(
    [
      "isScraping",
      "isFinished",
      "statusText",
      "current",
      "total",
      "scannedCount",
      "skippedCount",
      "leads",
      "queryLabel",
      "onlyMobile",
      "dedupPhones",
      "rangeStartKey",
      "rangeEndKey",
      "rangeStartTitle",
      "rangeEndTitle",
    ],
    (data) => {
      cachedLeads = Array.isArray(data.leads) ? data.leads : [];
      const isScraping = Boolean(data.isScraping);

      if (data.queryLabel && document.activeElement !== els.queryLabel) {
        els.queryLabel.value = data.queryLabel;
      }
      if (typeof data.onlyMobile === "boolean") {
        els.onlyMobile.checked = data.onlyMobile;
      }
      if (typeof data.dedupPhones === "boolean") {
        els.dedupPhones.checked = data.dedupPhones;
      }

      els.savedCount.textContent = String(cachedLeads.length);
      els.scannedCount.textContent = String(data.scannedCount || 0);
      els.skippedCount.textContent = String(data.skippedCount || 0);
      els.statusText.textContent = data.statusText || "Ready to scrape Google Maps.";
      els.downloadBtn.disabled = cachedLeads.length === 0;

      const total = data.total || 0;
      const current = data.current || 0;
      const pct = isScraping
        ? total > 0
          ? Math.round((current / total) * 100)
          : 15
        : data.isFinished && cachedLeads.length > 0
          ? 100
          : 0;
      els.progressFill.style.width = `${Math.min(100, pct)}%`;

      els.stopBtn.style.display = isScraping ? "inline-flex" : "none";
      els.startBatchBtn.style.display = isScraping ? "none" : "inline-flex";
      els.extractAllBtn.style.display = isScraping ? "none" : "inline-flex";

      if (data.rangeStartKey && data.rangeEndKey) {
        els.rangeBtn.textContent = "Scrape Marked Range";
        els.rangeInfo.textContent = `Range: ${data.rangeStartTitle || "Start"} → ${data.rangeEndTitle || "End"}`;
      } else {
        els.rangeBtn.textContent = "Mark Range (Start → End)";
        els.rangeInfo.textContent = "10 columns auto-mapped";
      }

      renderPreview(cachedLeads);
    },
  );
}

async function triggerScrape(mode) {
  if (!activeMapsTabId) return;
  await ensureInjected(activeMapsTabId);
  const queryLabel = els.queryLabel.value.trim();
  const batchLimit = Math.max(1, Number(els.batchLimit.value) || 25);
  const onlyMobile = els.onlyMobile.checked;
  const dedupPhones = els.dedupPhones.checked;

  await chrome.storage.local.set({ queryLabel, onlyMobile, dedupPhones });

  chrome.tabs.sendMessage(activeMapsTabId, {
    action: "START_SCRAPING",
    options: { mode, batchLimit, onlyMobile, dedupPhones, queryLabel },
  });
}

els.startBatchBtn.addEventListener("click", () => triggerScrape("batch"));
els.extractAllBtn.addEventListener("click", () => triggerScrape("all"));

els.rangeBtn.addEventListener("click", async () => {
  if (!activeMapsTabId) return;
  await ensureInjected(activeMapsTabId);
  chrome.storage.local.get(["rangeStartKey", "rangeEndKey"], (data) => {
    if (data.rangeStartKey && data.rangeEndKey) {
      triggerScrape("range");
    } else {
      chrome.tabs.sendMessage(activeMapsTabId, { action: "START_RANGE_PICK" });
      window.close();
    }
  });
});

els.stopBtn.addEventListener("click", () => {
  if (!activeMapsTabId) return;
  chrome.tabs.sendMessage(activeMapsTabId, { action: "STOP_SCRAPING" });
});

els.queryLabel.addEventListener("input", () => {
  chrome.storage.local.set({ queryLabel: els.queryLabel.value.trim() });
});
els.onlyMobile.addEventListener("change", () => {
  chrome.storage.local.set({ onlyMobile: els.onlyMobile.checked });
});
els.dedupPhones.addEventListener("change", () => {
  chrome.storage.local.set({ dedupPhones: els.dedupPhones.checked });
});

els.clearBtn.addEventListener("click", () => {
  chrome.storage.local.set({
    isScraping: false,
    isFinished: false,
    statusText: "Session cleared. Ready on Google Maps.",
    current: 0,
    total: 0,
    scannedCount: 0,
    skippedCount: 0,
    leads: [],
    seenKeys: [],
    seenPhones: [],
    lastScrollTop: 0,
    rangeStartKey: "",
    rangeStartTitle: "",
    rangeEndKey: "",
    rangeEndTitle: "",
  });
  if (activeMapsTabId) {
    chrome.tabs.sendMessage(activeMapsTabId, { action: "CLEAR_RANGE_PICK" });
  }
});

els.downloadBtn.addEventListener("click", () => {
  S.triggerCsvDownload(cachedLeads, els.queryLabel.value.trim());
});

els.openAppBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: BIGRI_BATTA_APP_URL });
});

chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === "local") restoreUI();
});

document.addEventListener("DOMContentLoaded", async () => {
  restoreUI();
  await syncPageContext();
});
