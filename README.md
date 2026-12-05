# Waktu Solat Malaysia (JAKIM) Explorer

## Preview
![Waktu Solat Malaysia Preview](preview.png)

A simple web dashboard to search Malaysian prayer time zones, view today's live JAKIM prayer schedule, and save favorite zones locally in the browser.

## Features
- **Live JAKIM Prayer Times:** Displays today's Subuh, Syuruk, Zohor, Asar, Maghrib, and Isyak times for any selected zone.
- **Zone Search:** Search all Malaysian JAKIM zones by state, district, or zone code (e.g., `Kedah`, `Pahang`, `WLY01`).
- **Favorites Watchlist:** Save and remove favorite zones with `localStorage` so your list stays saved after refreshing the page.
- **Responsive Design:** Works on both desktop and mobile browsers.

## API Used
Powered by the free public **Waktu Solat Malaysia API** (no API key required):
- Zone list: `https://api.waktusolat.app/zones`
- Prayer schedule: `https://api.waktusolat.app/v2/solat/{zone}`

## Project Files
- `index.html` – Page structure and dashboard layout
- `style.css` – Styling and responsive design
- `app.js` – API fetching, state management, search filtering, and `localStorage` persistence

## How to Run Locally
1. Download or clone this repository.
2. Open `index.html` in any web browser.

## Live Demo
https://<your-github-username>.github.io/waktu-solat-explorer/
