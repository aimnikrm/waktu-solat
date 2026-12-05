// ==========================================
// 1. APPLICATION STATE (Single Source of Truth)
// ==========================================
const state = {
  allZones: [],         // Full cached list of JAKIM zones from /zones
  items: [],            // Filtered zones currently shown
  favorites: [],        // Saved favorite zones
  selectedZone: null,   // Currently viewed zone object
  todayPrayer: null,    // Today's prayer times for selectedZone
  loading: false,       // True while fetching zones or prayer times
  error: null           // Holds any error message
};

const API_BASE = "https://api.waktusolat.app";
const STORAGE_KEY = "waktu_solat_favorites_v1";

// ==========================================
// 2. DOM REFERENCES
// ==========================================
const searchInput = document.querySelector("#search-input");
const searchBtn = document.querySelector("#search-btn");
const resetBtn = document.querySelector("#reset-btn");
const statusMsg = document.querySelector("#status-msg");
const resultsGrid = document.querySelector("#results-grid");
const resultsCount = document.querySelector("#results-count");
const favsList = document.querySelector("#favs-list");
const favsCount = document.querySelector("#fav-counter");

const selectedZoneCode = document.querySelector("#selected-zone-code");
const selectedZoneName = document.querySelector("#selected-zone-name");
const todayGregorian = document.querySelector("#today-gregorian");
const todayHijri = document.querySelector("#today-hijri");
const prayerTimesGrid = document.querySelector("#prayer-times-grid");

// Helper: Format Unix timestamp (seconds) or string into Malaysia 12-hour time
function formatPrayerTime(value) {
  if (!value) return "--:--";
  if (typeof value === "number") {
    const ms = value < 1e12 ? value * 1000 : value;
    return new Date(ms).toLocaleTimeString("en-MY", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kuala_Lumpur"
    });
  }
  return String(value);
}

// ==========================================
// 3. RENDER FUNCTION (Milestone 2)
// ==========================================
function render() {
  // A. Update Status Messages (Loading / Error)
  if (state.loading) {
    statusMsg.textContent = "⏳ Fetching live JAKIM prayer data...";
    statusMsg.style.color = "var(--primary)";
  } else if (state.error) {
    statusMsg.textContent = `⚠️ ${state.error}`;
    statusMsg.style.color = "var(--accent)";
  } else {
    statusMsg.textContent = "";
  }

  // B. Update Selected Zone Prayer Banner
  if (state.selectedZone) {
    selectedZoneCode.textContent = state.selectedZone.id;
    selectedZoneName.textContent = `${state.selectedZone.negeri} — ${state.selectedZone.daerah}`;
  }

  todayGregorian.textContent = new Date().toLocaleDateString("en-MY", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kuala_Lumpur"
  });

  if (state.todayPrayer) {
    todayHijri.textContent = state.todayPrayer.hijri ? `Hijri: ${state.todayPrayer.hijri}` : "";
    const slots = [
      { label: "Subuh", value: state.todayPrayer.fajr },
      { label: "Syuruk", value: state.todayPrayer.syuruk },
      { label: "Zohor", value: state.todayPrayer.dhuhr },
      { label: "Asar", value: state.todayPrayer.asr },
      { label: "Maghrib", value: state.todayPrayer.maghrib },
      { label: "Isyak", value: state.todayPrayer.isha }
    ];

    prayerTimesGrid.innerHTML = slots.map(slot => `
      <div class="time-box">
        <span class="label">${slot.label}</span>
        <span class="value">${formatPrayerTime(slot.value)}</span>
      </div>
    `).join("");
  } else {
    todayHijri.textContent = "";
    prayerTimesGrid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">Loading prayer schedule...</div>';
  }

  // C. Update Count Badges
  resultsCount.textContent = `${state.items.length} zones`;
  favsCount.textContent = `${state.favorites.length} saved`;

  // D. Render Search Results List
  if (state.items.length === 0 && !state.loading) {
    resultsGrid.innerHTML = '<div class="empty-state">No zones matched your search. Try a state name like "Kedah" or "Selangor".</div>';
  } else {
    resultsGrid.innerHTML = state.items.map(item => {
      const isSaved = state.favorites.some(fav => fav.id === item.id);
      const isActive = state.selectedZone && state.selectedZone.id === item.id;
      return `
        <div class="item-card ${isActive ? "active-card" : ""}">
          <div>
            <h4>${item.id} — ${item.negeri}</h4>
            <small>${item.daerah}</small>
          </div>
          <div class="card-actions">
            <button class="btn-view" data-id="${item.id}">View</button>
            <button
              class="${isSaved ? "btn-saved" : "btn-save"}"
              data-id="${item.id}"
              ${isSaved ? "disabled" : ""}
            >
              ${isSaved ? "Saved ✓" : "Save"}
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  // E. Render Favorites List
  if (state.favorites.length === 0) {
    favsList.innerHTML = '<div class="empty-state">No favorite zones saved yet. Click "Save" on any zone card.</div>';
  } else {
    favsList.innerHTML = state.favorites.map(fav => {
      const isActive = state.selectedZone && state.selectedZone.id === fav.id;
      return `
        <div class="item-card ${isActive ? "active-card" : ""}">
          <div>
            <h4>${fav.id} — ${fav.negeri}</h4>
            <small>${fav.daerah}</small>
          </div>
          <div class="card-actions">
            <button class="btn-view" data-id="${fav.id}">View</button>
            <button class="btn-remove" data-id="${fav.id}">Remove</button>
          </div>
        </div>
      `;
    }).join("");
  }
}

// ==========================================
// 4. FETCH DATA FROM REST API (Milestone 1)
// ==========================================
async function fetchZones(filterText = "") {
  state.loading = true;
  state.error = null;
  render();

  try {
    // Only fetch the zone list once from the API, then reuse it for instant searching
    if (state.allZones.length === 0) {
      const response = await fetch(`${API_BASE}/zones`);
      if (!response.ok) {
        throw new Error(`Zones API returned HTTP status ${response.status}`);
      }

      const rawData = await response.json();
      const zoneArray = Array.isArray(rawData) ? rawData : (rawData.zones || rawData.data || []);

      state.allZones = zoneArray.map(z => ({
        id: z.jakimCode || z.code || z.zone || "",
        negeri: z.negeri || z.state || "Malaysia",
        daerah: z.daerah || z.district || z.location || ""
      }));
    }

    const query = filterText.toLowerCase();
    state.items = query
      ? state.allZones.filter(z =>
          z.id.toLowerCase().includes(query) ||
          z.negeri.toLowerCase().includes(query) ||
          z.daerah.toLowerCase().includes(query)
        )
      : state.allZones.slice(0, 12);

    state.loading = false;
    render();

    // Load default zone prayer times on first visit (Kedah KDH02 or first favorite)
    if (!state.selectedZone && state.allZones.length > 0) {
      const defaultZone =
        state.favorites[0] ||
        state.allZones.find(z => z.id === "KDH02") ||
        state.allZones[0];
      fetchPrayerTimes(defaultZone.id);
    }
  } catch (err) {
    state.loading = false;
    state.error = err.message || "Failed to load JAKIM zone list.";
    render();
  }
}

async function fetchPrayerTimes(zoneCode) {
  const matchedZone =
    state.allZones.find(z => z.id === zoneCode) ||
    state.favorites.find(f => f.id === zoneCode) ||
    { id: zoneCode, negeri: "Malaysia", daerah: zoneCode };

  state.selectedZone = matchedZone;
  state.todayPrayer = null;
  state.loading = true;
  state.error = null;
  render();

  try {
    const response = await fetch(`${API_BASE}/v2/solat/${encodeURIComponent(zoneCode)}`);
    if (!response.ok) {
      throw new Error(`Prayer API returned HTTP status ${response.status}`);
    }

    const data = await response.json();
    const monthlyList = data.prayers || data.prayerTime || [];

    // Find today's date in Malaysia time (Asia/Kuala_Lumpur)
    const todayMY = Number(
      new Intl.DateTimeFormat("en-MY", {
        day: "numeric",
        timeZone: "Asia/Kuala_Lumpur"
      }).format(new Date())
    );

    state.todayPrayer =
      monthlyList.find(item => Number(item.day) === todayMY) ||
      monthlyList[0] ||
      null;

    state.loading = false;
    render();
  } catch (err) {
    state.loading = false;
    state.error = err.message || `Failed to load prayer times for ${zoneCode}.`;
    render();
  }
}

// ==========================================
// 5. LOCALSTORAGE PERSISTENCE (Milestone 4)
// ==========================================
function saveFavorites() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
  } catch (err) {
    console.error("Storage save failed:", err);
  }
}

function loadFavorites() {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    state.favorites = rawData ? JSON.parse(rawData) : [];
  } catch (err) {
    console.warn("Could not parse saved storage data:", err);
    state.favorites = [];
  }
}

// ==========================================
// 6. ACTION HANDLERS (Milestone 3)
// ==========================================
function addFavorite(id) {
  const itemToAdd = state.allZones.find(item => item.id === id);
  if (itemToAdd && !state.favorites.some(fav => fav.id === id)) {
    state.favorites.push(itemToAdd);
    saveFavorites();
    render();
  }
}

function removeFavorite(id) {
  state.favorites = state.favorites.filter(fav => fav.id !== id);
  saveFavorites();
  render();
}

// ==========================================
// 7. EVENT LISTENERS & DELEGATION
// ==========================================
searchBtn.addEventListener("click", () => {
  fetchZones(searchInput.value.trim());
});

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    fetchZones(searchInput.value.trim());
  }
});

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  fetchZones("");
});

// Event Delegation for dynamically generated buttons
resultsGrid.addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-save")) {
    addFavorite(e.target.dataset.id);
  } else if (e.target.classList.contains("btn-view")) {
    fetchPrayerTimes(e.target.dataset.id);
  }
});

favsList.addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-remove")) {
    removeFavorite(e.target.dataset.id);
  } else if (e.target.classList.contains("btn-view")) {
    fetchPrayerTimes(e.target.dataset.id);
  }
});

// ==========================================
// 8. INITIAL STARTUP
// ==========================================
loadFavorites();
render();
fetchZones();