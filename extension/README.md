# Bigri Batta — Google Maps Lead Scraper Extension

Manifest V3 Chrome Extension built specifically for the **Bigri Batta** outreach platform.

## Install Locally (Chrome / Brave / Edge)

1. Open `chrome://extensions` in your browser.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select this `extension/` folder.
4. *(Optional)* Pin **Bigri Batta — Google Maps Lead Scraper** to your browser toolbar.

## How to Use

1. Open [Google Maps](https://www.google.com/maps) and search for leads (e.g. `cafes in indiranagar` or `salons in siliguri`).
2. Click the **Bigri Batta Scraper** extension icon:
   - **Campaign / CSV File Name** auto-fills from your Maps search box so dropping the CSV into Bigri Batta automatically sets the **Area / Campaign Tag**.
   - Click **Start Batch** (collects `N` new valid leads), **∞ All** (auto-scrolls until the end of the list), or **Mark Range** (click Start and End listings directly on the page).
   - You can close the popup or switch tabs — scraping continues in the background with a floating widget on Google Maps.
3. Click **Download Bigri Batta CSV**.
4. Open Bigri Batta and drag-and-drop the CSV into **Upload CSV & Map Columns** — all 10 columns (`Title`, `Phone`, `Category`, `Website`, `Instagram`, `Facebook`, `Rating`, `Reviews`, `Address`, `Maps URL`) auto-map automatically.
