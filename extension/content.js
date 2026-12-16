/**
 * Google Maps Content Scraper for Bigri Batta.
 * Runs inside the active Google Maps tab, persists state in chrome.storage.local,
 * and survives popup close / tab switches.
 */
(() => {
  if (window.__BB_CONTENT_INITIALIZED__) return;
  window.__BB_CONTENT_INITIALIZED__ = true;

  const S = window.BBScraperShared;
  const DEFAULT_STATE = {
    isScraping: false,
    isFinished: false,
    mode: "batch",
    statusText: "Ready on Google Maps",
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
    queryLabel: "",
    onlyMobile: true,
    includeNoPhone: true,
    dedupPhones: true,
    rangeMode: false,
    rangeStartKey: "",
    rangeStartTitle: "",
    rangeEndKey: "",
    rangeEndTitle: "",
  };

  let stopRequested = false;
  let running = false;
  let rangePickStep = 0; // 0 = off, 1 = pick start, 2 = pick end

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function getSearchQuery() {
    const input =
      document.querySelector("#searchboxinput") ||
      document.querySelector('input[name="q"]');
    return input ? String(input.value || "").trim() : "";
  }

  function getFeedContainer() {
    const feed = document.querySelector('div[role="feed"]');
    if (feed) return feed;
    const firstCard = document.querySelector("a.hfpxzc");
    let el = firstCard ? firstCard.parentElement : null;
    while (el && el !== document.body) {
      const style = window.getComputedStyle(el);
      if (style.overflowY === "auto" || style.overflowY === "scroll") {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  function getListingCards() {
    return Array.from(document.querySelectorAll("a.hfpxzc"));
  }

  function getCardKey(card) {
    const href = card?.getAttribute("href") || card?.href || "";
    if (href) return href.split("?")[0];
    return S.cleanBusinessName(card?.getAttribute("aria-label") || "");
  }

  function isEndOfListReached(feed) {
    if (!feed) return false;
    const txt = feed.textContent || "";
    return /you've reached the end of the list/i.test(txt);
  }

  function getStorageState() {
    return new Promise((resolve) => {
      chrome.storage.local.get(DEFAULT_STATE, (data) => resolve(data));
    });
  }

  function setStorageState(patch) {
    return new Promise((resolve) => {
      chrome.storage.local.set(patch, () => resolve());
    });
  }

  function clearRangeBadges() {
    document.querySelectorAll(".bb-range-card").forEach((el) => {
      el.classList.remove("bb-range-card");
      el.style.outline = "";
      el.style.outlineOffset = "";
    });
    document.querySelectorAll(".bb-range-badge").forEach((el) => el.remove());
  }

  function highlightRangeCard(card, label, color) {
    if (!card) return;
    card.classList.add("bb-range-card");
    card.style.outline = `2px solid ${color}`;
    card.style.outlineOffset = "-2px";
    const badge = document.createElement("span");
    badge.className = "bb-range-badge";
    badge.textContent = label;
    badge.style.cssText = `
      position: absolute; top: 6px; right: 6px; z-index: 9999;
      background: ${color}; color: #fff; font-size: 10px; font-weight: 700;
      padding: 2px 7px; border-radius: 999px; pointer-events: none;
      box-shadow: 0 2px 8px rgba(0,0,0,0.45);
    `;
    const host = card.parentElement || card;
    if (window.getComputedStyle(host).position === "static") {
      host.style.position = "relative";
    }
    host.appendChild(badge);
  }

  async function onRangeCardClick(e) {
    if (rangePickStep === 0) return;
    const card = e.target.closest("a.hfpxzc");
    if (!card) return;

    e.preventDefault();
    e.stopPropagation();

    const key = getCardKey(card);
    const title = S.cleanBusinessName(card.getAttribute("aria-label") || "Listing");
    const st = await getStorageState();
    const savedCount = Array.isArray(st.leads) ? st.leads.length : 0;

    if (rangePickStep === 1) {
      clearRangeBadges();
      highlightRangeCard(card, "START", "#7c3aed");
      rangePickStep = 2;
      setStorageState({
        rangeMode: true,
        rangeStartKey: key,
        rangeStartTitle: title,
        rangeEndKey: "",
        rangeEndTitle: "",
        statusText: `Start: "${title}". Now click END listing on Maps.`,
      });
      renderWidget({
        title: "Range Mode (Step 2/2)",
        status: `Start set: "${title}". Now click the END listing on Maps.`,
        pct: 50,
        savedCount,
        mode: "range-pick",
      });
    } else if (rangePickStep === 2) {
      highlightRangeCard(card, "END", "#10b981");
      rangePickStep = 0;
      document.removeEventListener("click", onRangeCardClick, true);
      setStorageState({
        rangeMode: false,
        rangeEndKey: key,
        rangeEndTitle: title,
        statusText: `Range ready (${title}). Click Scrape Range in popup or widget.`,
      });
      renderWidget({
        title: "Range Ready",
        status: `End set: "${title}". Open popup or click Scrape Range.`,
        pct: 100,
        savedCount,
        mode: "range-ready",
      });
    }
  }

  function startRangeSelection() {
    clearRangeBadges();
    rangePickStep = 1;
    document.removeEventListener("click", onRangeCardClick, true);
    document.addEventListener("click", onRangeCardClick, true);
    setStorageState({
      rangeMode: true,
      rangeStartKey: "",
      rangeStartTitle: "",
      rangeEndKey: "",
      rangeEndTitle: "",
      statusText: "Range Mode: Click START listing on Google Maps.",
    });
    renderWidget({
      title: "Range Mode (Step 1/2)",
      status: "Click the START listing directly on the Google Maps list.",
      pct: 10,
      savedCount: 0,
      mode: "range-pick",
    });
  }

  function cancelRangeSelection() {
    rangePickStep = 0;
    document.removeEventListener("click", onRangeCardClick, true);
    clearRangeBadges();
    setStorageState({
      rangeMode: false,
      rangeStartKey: "",
      rangeStartTitle: "",
      rangeEndKey: "",
      rangeEndTitle: "",
    });
  }

  function renderWidget({ title, status, pct, savedCount, mode }) {
    let widget = document.getElementById("bb-scraper-overlay");
    if (!widget) {
      widget = document.createElement("div");
      widget.id = "bb-scraper-overlay";
      widget.style.cssText = `
        position: fixed; bottom: 20px; right: 20px; z-index: 9999999;
        width: 310px; background: #070512; color: #f8fafc;
        border: 1px solid rgba(124, 58, 237, 0.45); border-radius: 14px;
        padding: 14px 16px;
        box-shadow: 0 18px 40px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255,255,255,0.06);
        font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
        font-size: 13px; display: flex; flex-direction: column; gap: 10px;
      `;
      document.body.appendChild(widget);
    }

    const barColor = mode === "done" ? "#10b981" : "#7c3aed";
    let actionHtml = "";
    if (mode === "scraping") {
      actionHtml = `<button id="bb-w-stop" style="background:#e11d48;color:#fff;border:none;padding:5px 11px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;">Stop</button>`;
    } else if (mode === "range-pick") {
      actionHtml = `<button id="bb-w-cancel-range" style="background:#1e1b2e;color:#cbd5e1;border:1px solid #334155;padding:5px 11px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;">Cancel</button>`;
    } else if (mode === "range-ready") {
      actionHtml = `<button id="bb-w-run-range" style="background:#7c3aed;color:#fff;border:none;padding:5px 11px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;">Scrape Range</button>`;
    } else if (savedCount > 0) {
      actionHtml = `<button id="bb-w-download" style="background:#10b981;color:#022c22;border:none;padding:5px 12px;border-radius:8px;font-size:11px;font-weight:700;cursor:pointer;">Download CSV</button>`;
    }

    widget.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="font-weight:700;font-size:12px;letter-spacing:0.3px;color:#c4b5fd;">${title}</span>
        <button id="bb-w-close" title="Hide widget" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:14px;line-height:1;">✕</button>
      </div>
      <div style="font-size:12px;color:#cbd5e1;line-height:1.4;">${status}</div>
      <div style="width:100%;height:6px;background:#130f26;border-radius:999px;overflow:hidden;">
        <div style="width:${Math.max(0, Math.min(100, pct || 0))}%;height:100%;background:${barColor};transition:width 0.2s;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="font-size:11px;color:#34d399;font-weight:600;">${savedCount} saved leads</span>
        <div style="display:flex;gap:6px;">${actionHtml}</div>
      </div>
    `;

    document.getElementById("bb-w-close")?.addEventListener("click", () => widget.remove());
    document.getElementById("bb-w-stop")?.addEventListener("click", () => {
      stopRequested = true;
    });
    document.getElementById("bb-w-cancel-range")?.addEventListener("click", () => {
      cancelRangeSelection();
      widget.remove();
    });
    document.getElementById("bb-w-run-range")?.addEventListener("click", async () => {
      const st = await getStorageState();
      startScraping({
        mode: "range",
        onlyMobile: st.onlyMobile,
        dedupPhones: st.dedupPhones,
        queryLabel: st.queryLabel || getSearchQuery(),
      });
    });
    document.getElementById("bb-w-download")?.addEventListener("click", async () => {
      const st = await getStorageState();
      S.triggerCsvDownload(st.leads, st.queryLabel || getSearchQuery());
    });
  }

  function getVisibleHeading(root = document) {
    const headings = Array.from(root.querySelectorAll("h1.DUwDvf"));
    return (
      headings.find((el) => el.offsetParent !== null && !el.closest('[aria-hidden="true"]')) ||
      headings[0] ||
      null
    );
  }

  function getDetailsPanel(feedContainer = null) {
    const feed = feedContainer || getFeedContainer();
    const isNotFeed = (el) => Boolean(el && el !== feed && (!feed || !el.contains(feed)));

    const mains = Array.from(document.querySelectorAll('div[role="main"]')).filter(isNotFeed);
    const labeledMain = mains.find(
      (el) => el.getAttribute("aria-label") && el.offsetParent !== null,
    );
    if (labeledMain) return labeledMain;

    const h1 = getVisibleHeading();
    if (h1) {
      const roleMain = h1.closest('div[role="main"]');
      if (isNotFeed(roleMain)) return roleMain;
      const region = h1.closest('div[role="region"]');
      if (isNotFeed(region)) return region;
    }

    const detailMain = mains.find((el) =>
      Boolean(
        el.querySelector(
          'h1.DUwDvf, [data-item-id^="phone:tel:"], [data-item-id="address"], a[data-item-id="authority"]',
        ),
      ),
    );
    return detailMain || document;
  }

  async function clickCardReliably(card) {
    if (!card) return;
    card.scrollIntoView({ block: "center" });
    // Let Google Maps scroll/virtualizer settle so the click handler isn't ignored
    await sleep(260);
    const rect = card.getBoundingClientRect();
    const clientX = Math.round(rect.left + rect.width / 2);
    const clientY = Math.round(rect.top + rect.height / 2);
    const evtOpts = { bubbles: true, cancelable: true, view: window, clientX, clientY };
    try {
      card.dispatchEvent(new PointerEvent("pointerdown", evtOpts));
      card.dispatchEvent(new MouseEvent("mousedown", evtOpts));
      card.dispatchEvent(new PointerEvent("pointerup", evtOpts));
      card.dispatchEvent(new MouseEvent("mouseup", evtOpts));
    } catch {
      // Fallback if PointerEvent constructor is restricted
    }
    card.focus({ preventScroll: true });
    card.click();
  }

  function isPanelLoading(panel) {
    if (!panel || panel === document) return false;
    return Boolean(panel.querySelector('[role="progressbar"], [aria-busy="true"]'));
  }

  function hasDetailsBodyMounted(panel) {
    if (!panel) return false;
    // Only match actual Place Details action rows (address/phone/website),
    // NOT header rating/category tags which render prematurely from search cache.
    return Boolean(
      panel.querySelector(
        '[data-item-id="address"], [data-item-id^="phone:tel:"], [data-item-id*="phone"], a[data-item-id="authority"], [aria-label^="Phone:"], [aria-label^="Address:"]',
      ),
    );
  }

  function buildDetailsSignature(d) {
    return JSON.stringify([
      d.title,
      d.rawPhone,
      d.category,
      d.website,
      d.instagram,
      d.facebook,
      d.rating,
      d.reviews,
      d.address,
    ]);
  }

  function extractPlaceSlug(href) {
    const m = String(href || "").match(/\/maps\/place\/([^/?]+)/i);
    return m ? m[1] : "";
  }

  /**
   * Blocks until the clicked card's details panel has switched AND all extracted
   * fields stabilize across consecutive polls with no loading spinner active.
   */
  async function waitAndExtractLead(card, prevTitle, prevHref, feedContainer) {
    const expectedTitle = S.cleanBusinessName(card.getAttribute("aria-label") || "");
    const expectedPrefix = expectedTitle.slice(0, 8).toLowerCase();
    const expectedSlug = extractPlaceSlug(card.getAttribute("href") || card.href || "");

    let panelSwitched = false;

    // Phase 1: Wait up to ~15s for the panel to switch specifically to THIS card
    // (Google Maps can take 8-12s on throttled places; never accept a delayed previous card)
    for (let attempt = 0; attempt < 75; attempt++) {
      if (stopRequested) return { loaded: false, details: null };

      await sleep(200);
      const panel = getDetailsPanel(feedContainer);
      const h1 = getVisibleHeading(panel) || getVisibleHeading(document);
      const currentTitle = S.cleanBusinessName(h1?.textContent || "");
      const panelLabel = S.cleanBusinessName(
        panel !== document ? panel.getAttribute?.("aria-label") || "" : "",
      );
      const activeTitle = currentTitle || panelLabel;
      const currentHref = window.location.href;
      const hrefChanged = currentHref !== prevHref;
      const hrefMatchesCard = Boolean(expectedSlug && currentHref.includes(expectedSlug));

      const matchesExpected = expectedPrefix
        ? activeTitle.toLowerCase().includes(expectedPrefix)
        : Boolean(activeTitle && activeTitle !== prevTitle);

      const matchesCard = Boolean(
        matchesExpected || (hrefMatchesCard && activeTitle && activeTitle !== prevTitle),
      );

      const titleSwitched = Boolean(
        activeTitle && activeTitle !== prevTitle && matchesCard,
      );
      const sameNameDifferentPlace = Boolean(
        activeTitle && hrefChanged && attempt >= 4 && matchesCard,
      );
      const alreadyOpenCard = Boolean(
        activeTitle &&
          matchesExpected &&
          (hrefMatchesCard || !expectedSlug) &&
          attempt >= 3 &&
          hasDetailsBodyMounted(panel),
      );

      if (titleSwitched || sameNameDifferentPlace || alreadyOpenCard) {
        panelSwitched = true;
        break;
      }

      // Only retry clicking if Maps hasn't even started navigating to this card yet
      if ((attempt === 15 || attempt === 35) && !hrefChanged && !hrefMatchesCard) {
        await clickCardReliably(card);
      }
    }

    if (!panelSwitched) {
      return { loaded: false, details: null };
    }

    // Phase 2: Do not move on until all lead fields stop changing & no spinner is active
    let prevSig = "";
    let stableTicks = 0;
    let nudgedScroll = false;
    let latestDetails = extractDetailsFromPanel(card, feedContainer);

    for (let tick = 0; tick < 24; tick++) {
      if (stopRequested) return { loaded: false, details: null };

      await sleep(220);
      const panel = getDetailsPanel(feedContainer);
      const loading = isPanelLoading(panel);
      const bodyMounted = hasDetailsBodyMounted(panel);
      latestDetails = extractDetailsFromPanel(card, feedContainer);

      // Gentle nudge scroll inside details panel if phone row hasn't rendered yet
      if (!latestDetails.rawPhone && tick === 3 && !nudgedScroll && panel !== document) {
        nudgedScroll = true;
        try {
          panel.scrollTop = Math.max(panel.scrollTop, 200);
        } catch {
          // Ignore non-scrollable container
        }
      }

      const sig = buildDetailsSignature(latestDetails);
      const hasPhone = Boolean(latestDetails.rawPhone);
      const minTicksMet = hasPhone ? true : tick >= 5;
      const neededStable = hasPhone ? 2 : 3;

      if (!loading && (bodyMounted || tick >= 9) && minTicksMet && sig === prevSig) {
        stableTicks++;
        if (stableTicks >= neededStable) {
          return { loaded: true, details: latestDetails };
        }
      } else {
        stableTicks = 0;
      }
      prevSig = sig;
    }

    return { loaded: true, details: latestDetails };
  }

  function extractDetailsFromPanel(card, feedContainer) {
    const main = getDetailsPanel(feedContainer);
    const h1 = getVisibleHeading(main) || getVisibleHeading(document);
    const rawTitle = h1?.textContent || card.getAttribute("aria-label") || "Business";
    const title = S.cleanBusinessName(rawTitle) || "Business";

    // Broadened phone extraction across button/div/anchor elements
    const phoneEl =
      main.querySelector('[data-item-id^="phone:tel:"]') ||
      main.querySelector('[data-item-id*="phone"]');
    let rawPhone = "";
    if (phoneEl) {
      const itemId = phoneEl.getAttribute("data-item-id") || "";
      if (/^phone:tel:/i.test(itemId)) {
        rawPhone = itemId.replace(/^phone:tel:/i, "");
      } else {
        rawPhone =
          phoneEl.querySelector(".Io6YTe")?.textContent ||
          phoneEl.getAttribute("aria-label")?.replace(/^Phone:\s*/i, "") ||
          phoneEl.textContent ||
          "";
      }
    }
    if (!rawPhone) {
      const ariaPhone = main.querySelector('[aria-label^="Phone:"]');
      if (ariaPhone) {
        rawPhone = ariaPhone.getAttribute("aria-label").replace(/^Phone:\s*/i, "");
      }
    }
    if (!rawPhone) {
      const telLink = main.querySelector('a[href^="tel:"]');
      if (telLink) rawPhone = telLink.getAttribute("href").replace(/^tel:/i, "");
    }
    rawPhone = rawPhone.trim();

    // Category
    const catBtn = main.querySelector('button[jsaction*="category"]');
    const category = catBtn ? catBtn.textContent.trim() : "";

    // Website + inline social links
    const websiteLink = main.querySelector('a[data-item-id="authority"]');
    const rawWebsite = websiteLink ? websiteLink.getAttribute("href") || "" : "";
    const classified = S.classifyWebsiteField(rawWebsite);

    let instagram = classified.instagram;
    let facebook = classified.facebook;
    const website = classified.website;

    const allLinks = main.querySelectorAll('a[href^="http"]');
    for (const a of allLinks) {
      const href = a.getAttribute("href") || "";
      if (!instagram && /(?:instagram\.com|instagr\.am)\//i.test(href)) {
        instagram = href;
      } else if (!facebook && /(?:facebook\.com|fb\.com|fb\.me)\//i.test(href)) {
        facebook = href;
      }
    }

    // Rating & Reviews
    let rating = "";
    let reviews = "";
    const ratingBox = main.querySelector("div.F7nice");
    if (ratingBox) {
      const ratingNum = ratingBox.querySelector('span[aria-hidden="true"]');
      if (ratingNum && /^\d+(\.\d+)?$/.test(ratingNum.textContent.trim())) {
        rating = ratingNum.textContent.trim();
      }
      const reviewEl =
        ratingBox.querySelector('span[aria-label*="review" i]') ||
        ratingBox.querySelector('button[aria-label*="review" i]');
      if (reviewEl) {
        const match = (reviewEl.getAttribute("aria-label") || reviewEl.textContent || "").match(/([\d,]+)/);
        if (match) reviews = match[1].replace(/,/g, "");
      }
    }
    if (!rating) {
      const starEl = main.querySelector('span[role="img"][aria-label*="star" i]');
      const m = starEl?.getAttribute("aria-label")?.match(/([\d.]+)\s*star/i);
      if (m) rating = m[1];
    }

    // Address
    const addrBtn = main.querySelector('button[data-item-id="address"]');
    let address = "";
    if (addrBtn) {
      const inner = addrBtn.querySelector(".Io6YTe");
      address = inner
        ? inner.textContent.trim()
        : (addrBtn.getAttribute("aria-label") || "").replace(/^Address:\s*/i, "").trim();
    }

    const mapsUrl = card.href || window.location.href;

    return {
      title,
      rawPhone,
      category,
      website,
      instagram,
      facebook,
      rating,
      reviews,
      address,
      mapsUrl,
    };
  }

  async function scrollFeedMore(feed) {
    if (!feed) return false;
    const beforeHeight = feed.scrollHeight;
    const beforeCount = getListingCards().length;
    feed.scrollTo({ top: feed.scrollHeight, behavior: "smooth" });
    await sleep(1400);
    const afterHeight = feed.scrollHeight;
    const afterCount = getListingCards().length;
    return afterCount > beforeCount || afterHeight > beforeHeight;
  }

  async function startScraping(options) {
    if (running) return;
    running = true;
    stopRequested = false;

    const state = await getStorageState();
    const mode = options.mode || "batch";
    const batchLimit = Math.max(1, Number(options.batchLimit) || 25);
    const onlyMobile = options.onlyMobile !== undefined ? Boolean(options.onlyMobile) : state.onlyMobile;
    const includeNoPhone =
      options.includeNoPhone !== undefined ? Boolean(options.includeNoPhone) : state.includeNoPhone;
    const dedupPhones = options.dedupPhones !== undefined ? Boolean(options.dedupPhones) : state.dedupPhones;
    const queryLabel = options.queryLabel || state.queryLabel || getSearchQuery();

    const feed = getFeedContainer();
    let cards = getListingCards();

    if (cards.length === 0) {
      running = false;
      const errText = "No Google Maps listings found. Search for places first!";
      await setStorageState({ isScraping: false, isFinished: true, statusText: errText });
      renderWidget({
        title: "Bigri Batta Scraper",
        status: errText,
        pct: 0,
        savedCount: state.leads.length,
        mode: "done",
      });
      return;
    }

    const seenKeys = new Set(state.seenKeys || []);
    const seenPhones = new Set(state.seenPhones || []);
    const leads = Array.isArray(state.leads) ? [...state.leads] : [];
    let scannedCount = state.scannedCount || 0;
    let skippedCount = state.skippedCount || 0;
    const skipReasons = {
      noPhone: state.skipReasons?.noPhone || 0,
      nonMobile: state.skipReasons?.nonMobile || 0,
      duplicate: state.skipReasons?.duplicate || 0,
      notLoaded: state.skipReasons?.notLoaded || 0,
    };
    const skippedLog = Array.isArray(state.skippedLog) ? [...state.skippedLog] : [];
    let sessionSaved = 0;
    let stallScrolls = 0;

    if (feed && state.lastScrollTop > 0 && mode !== "range") {
      feed.scrollTop = state.lastScrollTop;
      await sleep(300);
    }

    await setStorageState({
      isScraping: true,
      isFinished: false,
      mode,
      onlyMobile,
      includeNoPhone,
      dedupPhones,
      queryLabel,
      statusText: "Scanning Google Maps listings...",
    });

    let rangeStarted = mode !== "range" || !state.rangeStartKey;
    let rangeDone = false;

    outer: while (!stopRequested && !rangeDone) {
      cards = getListingCards();
      let processedNewInPass = false;

      for (let i = 0; i < cards.length; i++) {
        if (stopRequested) break outer;
        if (mode === "batch" && sessionSaved >= batchLimit) break outer;

        const card = cards[i];
        const key = getCardKey(card);

        if (mode === "range") {
          if (!rangeStarted) {
            if (key === state.rangeStartKey) {
              rangeStarted = true;
            } else {
              continue;
            }
          }
        }

        if (seenKeys.has(key)) {
          if (mode === "range" && state.rangeEndKey && key === state.rangeEndKey) {
            rangeDone = true;
            break outer;
          }
          continue;
        }

        processedNewInPass = true;
        seenKeys.add(key);
        scannedCount++;

        const prevTitle = S.cleanBusinessName(getVisibleHeading()?.textContent || "");
        const prevHref = window.location.href;
        await clickCardReliably(card);
        const { loaded, details } = await waitAndExtractLead(card, prevTitle, prevHref, feed);
        if (stopRequested) break outer;

        const mobile10 = loaded && details ? S.extractIndianMobile(details.rawPhone) : null;
        const fallbackDigits = loaded && details ? details.rawPhone.replace(/\D/g, "") : "";
        const finalPhone = onlyMobile ? mobile10 : mobile10 || fallbackDigits;

        const pushSkipped = (title, reason, rawPhone = "") => {
          skippedLog.push({ title: title || "Listing", reason, rawPhone });
          if (skippedLog.length > 40) skippedLog.shift();
        };

        if (!loaded || !details) {
          skippedCount++;
          skipReasons.notLoaded++;
          const cardName = S.cleanBusinessName(card.getAttribute("aria-label") || "Listing");
          pushSkipped(cardName, "Panel failed to load");
          console.log(`[Bigri Batta] ⚠ Skipped (panel failed to load): ${cardName}`);
        } else if (!finalPhone && !includeNoPhone) {
          if (!details.rawPhone) {
            skippedCount++;
            skipReasons.noPhone++;
            pushSkipped(details.title, "No phone on Maps");
            console.log(`[Bigri Batta] ⚠ Skipped (no phone on Maps): ${details.title}`);
          } else {
            skippedCount++;
            skipReasons.nonMobile++;
            pushSkipped(details.title, "Landline / Non-mobile", details.rawPhone);
            console.log(`[Bigri Batta] ⚠ Skipped (non-mobile / landline "${details.rawPhone}"): ${details.title}`);
          }
        } else if (finalPhone && dedupPhones && seenPhones.has(finalPhone)) {
          skippedCount++;
          skipReasons.duplicate++;
          pushSkipped(details.title, "Duplicate phone", details.rawPhone);
          console.log(`[Bigri Batta] ⚠ Skipped (duplicate phone ${finalPhone}): ${details.title}`);
        } else {
          if (finalPhone) {
            seenPhones.add(finalPhone);
          }
          const savedPhone = finalPhone ? (mobile10 || finalPhone) : (details.rawPhone || "");
          leads.push({
            title: details.title,
            phone: savedPhone,
            category: details.category,
            website: details.website,
            instagram: details.instagram,
            facebook: details.facebook,
            rating: details.rating,
            reviews: details.reviews,
            address: details.address,
            mapsUrl: details.mapsUrl,
          });
          sessionSaved++;
          console.log(
            `[Bigri Batta] ✓ Saved ${details.title}: ${savedPhone || "(no phone - IG/FB lead)"}`,
          );
        }

        const totalTarget =
          mode === "batch"
            ? batchLimit
            : Math.max(cards.length, scannedCount);
        const pct =
          mode === "batch"
            ? Math.round((sessionSaved / batchLimit) * 100)
            : Math.round(((i + 1) / Math.max(1, cards.length)) * 100);
        const skipHint = formatSkipSummary(skipReasons);
        const baseStatus =
          mode === "batch"
            ? `Batch: ${sessionSaved}/${batchLimit} saved · ${scannedCount} scanned`
            : `Scanned ${scannedCount} places · ${leads.length} saved`;
        const status = skipHint ? `${baseStatus} (${skipHint})` : baseStatus;

        renderWidget({
          title: "Bigri Batta Scraper",
          status,
          pct,
          savedCount: leads.length,
          mode: "scraping",
        });

        await setStorageState({
          isScraping: true,
          isFinished: false,
          current: mode === "batch" ? sessionSaved : i + 1,
          total: totalTarget,
          scannedCount,
          skippedCount,
          skipReasons,
          skippedLog,
          leads,
          seenKeys: Array.from(seenKeys),
          seenPhones: Array.from(seenPhones),
          lastScrollTop: feed ? feed.scrollTop : 0,
          statusText: status,
        });

        if (mode === "range" && state.rangeEndKey && key === state.rangeEndKey) {
          rangeDone = true;
          break outer;
        }
      }

      if (mode === "range") break;
      if (mode === "batch" && sessionSaved >= batchLimit) break;
      if (isEndOfListReached(feed)) break;

      if (!processedNewInPass || iReachedEnd(cards, seenKeys, getCardKey)) {
        const grew = await scrollFeedMore(feed);
        if (!grew) {
          stallScrolls++;
          if (stallScrolls >= 3) break;
        } else {
          stallScrolls = 0;
        }
      }
    }

    running = false;
    const skipHint = formatSkipSummary(skipReasons);
    const finalStatus = stopRequested
      ? `Paused · ${leads.length} saved (${scannedCount} scanned${skipHint ? `, ${skipHint}` : ""})`
      : `Done! ${leads.length} saved (${scannedCount} scanned${skipHint ? `, ${skipHint}` : ""})`;

    await setStorageState({
      isScraping: false,
      isFinished: true,
      scannedCount,
      skippedCount,
      skipReasons,
      skippedLog,
      leads,
      lastScrollTop: feed ? feed.scrollTop : 0,
      statusText: finalStatus,
    });

    renderWidget({
      title: stopRequested ? "Scraper Paused" : "Scraping Complete",
      status: finalStatus,
      pct: 100,
      savedCount: leads.length,
      mode: "done",
    });
  }

  function formatSkipSummary(reasons = {}) {
    const parts = [
      reasons.noPhone ? `${reasons.noPhone} no phone` : "",
      reasons.nonMobile ? `${reasons.nonMobile} landline` : "",
      reasons.duplicate ? `${reasons.duplicate} dup` : "",
      reasons.notLoaded ? `${reasons.notLoaded} timeout` : "",
    ].filter(Boolean);
    return parts.join(", ");
  }

  function iReachedEnd(cards, seenKeys, keyFn) {
    return cards.every((c) => seenKeys.has(keyFn(c)));
  }

  chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.action === "GET_PAGE_CONTEXT") {
      sendResponse({
        ok: true,
        query: getSearchQuery(),
        visibleCards: getListingCards().length,
        isRunning: running,
      });
      return true;
    }
    if (request.action === "START_SCRAPING") {
      startScraping(request.options || {});
      sendResponse({ ok: true });
      return true;
    }
    if (request.action === "STOP_SCRAPING") {
      stopRequested = true;
      sendResponse({ ok: true });
      return true;
    }
    if (request.action === "START_RANGE_PICK") {
      startRangeSelection();
      sendResponse({ ok: true });
      return true;
    }
    if (request.action === "CLEAR_RANGE_PICK") {
      cancelRangeSelection();
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });
})();
