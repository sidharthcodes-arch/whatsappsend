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
  includeNoPhone: document.getElementById("includeNoPhone"),
  dedupPhones: document.getElementById("dedupPhones"),
  statusText: document.getElementById("statusText"),
  progressFill: document.getElementById("progressFill"),
  savedCount: document.getElementById("savedCount"),
  scannedCount: document.getElementById("scannedCount"),
  skippedCount: document.getElementById("skippedCount"),
  skipBreakdownRow: document.getElementById("skipBreakdownRow"),
  skipBreakdown: document.getElementById("skipBreakdown"),
  toggleSkipLogBtn: document.getElementById("toggleSkipLogBtn"),
  skipLogList: document.getElementById("skipLogList"),
  previewCard: document.getElementById("previewCard"),
  previewList: document.getElementById("previewList"),
  clearBtn: document.getElementById("clearBtn"),
  downloadBtn: document.getElementById("downloadBtn"),
  rangeInfo: document.getElementById("rangeInfo"),
  openAppBtn: document.getElementById("openAppBtn"),
};

let cachedLeads = [];
let activeMapsTabId = null;
let showSkipLog = false;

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
      const phoneLabel = l.phone
        ? escapeHtml(l.phone)
        : '<span style="color:#94a3b8;font-family:inherit;font-size:10px;">NO PHONE</span>';
      return `
        <div class="preview-item">
          <div class="lead-main">
            <div class="lead-name">${escapeHtml(l.title)}</div>
            <div class="lead-meta">${escapeHtml(meta || l.address || "Google Maps")}</div>
          </div>
          <div class="lead-right">
            <div class="lead-phone">${phoneLabel}</div>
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
      "skipReasons",
      "skippedLog",
      "leads",
      "queryLabel",
      "onlyMobile",
      "includeNoPhone",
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
      if (typeof data.includeNoPhone === "boolean") {
        els.includeNoPhone.checked = data.includeNoPhone;
      }
      if (typeof data.dedupPhones === "boolean") {
        els.dedupPhones.checked = data.dedupPhones;
      }

      els.savedCount.textContent = String(cachedLeads.length);
      els.scannedCount.textContent = String(data.scannedCount || 0);
      els.skippedCount.textContent = String(data.skippedCount || 0);
      els.statusText.textContent = data.statusText || "Ready to scrape Google Maps.";
      els.downloadBtn.disabled = cachedLeads.length === 0;

      const reasons = data.skipReasons || {};
      const skippedLog = Array.isArray(data.skippedLog) ? data.skippedLog : [];
      const reasonParts = [
        reasons.noPhone ? `No phone: ${reasons.noPhone}` : "",
        reasons.nonMobile ? `Landline/Other: ${reasons.nonMobile}` : "",
        reasons.duplicate ? `Dup: ${reasons.duplicate}` : "",
        reasons.notLoaded ? `Timeout: ${reasons.notLoaded}` : "",
      ].filter(Boolean);
      if (reasonParts.length > 0) {
        els.skipBreakdownRow.style.display = "flex";
        els.skipBreakdown.textContent = reasonParts.join(" · ");
        els.toggleSkipLogBtn.style.display = skippedLog.length > 0 ? "inline-block" : "none";
        els.toggleSkipLogBtn.textContent = showSkipLog
          ? "Hide Skipped"
          : `View Skipped (${skippedLog.length})`;
      } else {
        els.skipBreakdownRow.style.display = "none";
        els.skipBreakdown.textContent = "";
        showSkipLog = false;
      }

      if (showSkipLog && skippedLog.length > 0) {
        els.skipLogList.style.display = "block";
        els.skipLogList.innerHTML = skippedLog
          .slice()
          .reverse()
          .map(
            (s) => `
            <div class="preview-item">
              <div class="lead-main">
                <div class="lead-name">${escapeHtml(s.title)}</div>
                <div class="lead-meta">${escapeHtml(s.reason)}${s.rawPhone ? ` · ${escapeHtml(s.rawPhone)}` : ""}</div>
              </div>
            </div>
          `,
          )
          .join("");
      } else {
        els.skipLogList.style.display = "none";
        els.skipLogList.innerHTML = "";
      }

      const hasSessionData =
        cachedLeads.length > 0 ||
        (data.scannedCount || 0) > 0 ||
        Boolean(data.rangeStartKey);
      els.clearBtn.style.display = hasSessionData && !isScraping ? "inline-block" : "none";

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
  const includeNoPhone = els.includeNoPhone.checked;
  const dedupPhones = els.dedupPhones.checked;

  await chrome.storage.local.set({ queryLabel, onlyMobile, includeNoPhone, dedupPhones });

  chrome.tabs.sendMessage(activeMapsTabId, {
    action: "START_SCRAPING",
    options: { mode, batchLimit, onlyMobile, includeNoPhone, dedupPhones, queryLabel },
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
els.includeNoPhone.addEventListener("change", () => {
  chrome.storage.local.set({ includeNoPhone: els.includeNoPhone.checked });
});
els.dedupPhones.addEventListener("change", () => {
  chrome.storage.local.set({ dedupPhones: els.dedupPhones.checked });
});

els.toggleSkipLogBtn.addEventListener("click", () => {
  showSkipLog = !showSkipLog;
  restoreUI();
});

els.clearBtn.addEventListener("click", () => {
  showSkipLog = false;
  chrome.storage.local.set({
    isScraping: false,
    isFinished: false,
    statusText: "Session cleared. Ready on Google Maps.",
    current: 0,
    total: 0,
    scannedCount: 0,
    skippedCount: 0,
    skipReasons: { noPhone: 0, nonMobile: 0, duplicate: 0, notLoaded: 0 },
    skippedLog: [],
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
