const newCOuntry = document.querySelector(".newCOuntry")



document.addEventListener("DOMContentLoaded", () => {
  const API_ALL =
    "https://restcountries.com/v3.1/all?fields=name,flags,capital,region,population,cca3";
  const API_ALPHA = (code) =>
    `https://restcountries.com/v3.1/alpha/${encodeURIComponent(code)}`;
//Proff I don't understand the above lines of code untill chat explain to me well 
//The light mode was giving me stress, I have to leave it for you prof.
//I used chat to store the data locally, though I never knew how it works 


  const countryListEl = document.getElementById("countryList");
  const statusMessageEl = document.getElementById("statusMessage");
  const searchInput = document.getElementById("countrySearch");
  const regionFilter = document.getElementById("regionFilter");
  const searchIconBtn = document.getElementById("searchIcon");
  const sortPopBtn = document.getElementById("sortPopBtn");
  const darkToggle = document.getElementById("darkToggle");
  const modalRoot = document.getElementById("modalRoot");
  const previousPageBtn = document.getElementById("previousPage");
  const nextPageBtn = document.getElementById("nextPage");
  const clearFavoritesBtn = document.getElementById("clearFavorites");

  let allCountries = [];
  let visibleCountries = [];
  let sortDirection = "desc";
  let favorites = new Set(
    JSON.parse(localStorage.getItem("favCountries") || "[]")
  );
  let currentPage = 1;
  const PAGE_SIZE = 24;

  const fmtNumber = (n) => n?.toLocaleString?.() ?? n;
  const setStatus = (txt, isError = false) => {
    statusMessageEl.textContent = txt || "";
    statusMessageEl.style.color = isError ? "crimson" : "inherit";
  };

  const saveFavorites = () => {
    localStorage.setItem("favCountries", JSON.stringify(Array.from(favorites)));
  };

  async function loadAllCountries() {
    try {
      setStatus("Loading countries…");
      countryListEl.innerHTML = "";
      const res = await fetch(API_ALL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      allCountries = Array.isArray(data) ? data : [];
      allCountries.sort((a, b) => a.name.common.localeCompare(b.name.common));
      populateRegionFilter();
      applyFiltersAndRender();
      setStatus("");
    } catch (err) {
      console.error("Failed to load countries:", err);
      setStatus("Error loading countries. Try refresh.", true);
    }
  }

  function countryCardRenda(country) {
    const card = document.createElement("article");
    card.className = "country-card";
    card.dataset.code = country.cca3;

    const isFav = favorites.has(country.cca3);

    card.innerHTML = `
      <div class="flagWrap">
        <img src="${
          country.flags?.svg || country.flags?.png || ""
        }" alt="Flag of ${country.name.common}" />
      </div>
      <div class="info">
        <h3 class="countryName">${country.name.common}</h3>
        <p class="meta">Region: ${country.region || "—"}</p>
        <p class="meta">Population: ${fmtNumber(country.population)}</p>
      </div>
      <div class="actions">
        <button class="detailsBtn" title="See details">Details</button>
        <button class="favBtn" aria-pressed="${
          isFav ? "true" : "false"
        }" title="${isFav ? "Remove favorite" : "Add favorite"}">
          ${isFav ? "★" : "☆"}
        </button>
      </div>
    `;
    return card;
  }

  function renderPage(page = 1) {
    countryListEl.innerHTML = "";
    if (!visibleCountries.length) {
      setStatus("No countries found.");
      return;
    } else setStatus("");

    const start = (page - 1) * PAGE_SIZE;
    const pageItems = visibleCountries.slice(start, start + PAGE_SIZE);

    for (const c of pageItems) {
      const card = countryCardRenda(c);
      countryListEl.appendChild(card);
    }
    previousPageBtn.disabled = page <= 1;
    nextPageBtn.disabled = start + PAGE_SIZE >= visibleCountries.length;
  }

  function populateRegionFilter() {
    const regions = Array.from(
      new Set(allCountries.map((c) => c.region).filter(Boolean))
    ).sort();
    regionFilter.innerHTML =
      `<option value="">All regions</option>` +
      regions.map((r) => `<option value="${r}">${r}</option>`).join("");
  }

  function applyFiltersAndRender() {
    const q = (searchInput.value || "").trim().toLowerCase();
    const region = regionFilter.value;

    visibleCountries = allCountries.filter((c) => {
      const name = (c.name?.common || "").toLowerCase();
      const matchesQ = q === "" || name.includes(q);
      const matchesRegion = !region || c.region === region;
      return matchesQ && matchesRegion;
    });

    visibleCountries.sort((a, b) => {
      const pa = a.population || 0;
      const pb = b.population || 0;
      return sortDirection === "asc" ? pa - pb : pb - pa;
    });
    currentPage = 1;
    renderPage(currentPage);
  }

  async function showCountryDetails(code) {
    try {
      const existing = allCountries.find((c) => c.cca3 === code);
      setStatus("Loading details…");
      const res = await fetch(API_ALPHA(code));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const [full] = await res.json();

      const capital = (full.capital && full.capital.join(", ")) || "—";
      const languages = full.languages
        ? Object.values(full.languages).join(", ")
        : "—";
      const currencies = full.currencies
        ? Object.values(full.currencies)
            .map((cur) => `${cur.name} (${cur.symbol || ""})`)
            .join(", ")
        : "—";
      const timezones = (full.timezones || []).join(", ") || "—";
      const maps = full.maps?.googleMaps || full.maps?.openStreetMaps || "";
      const neighbors = (full.borders || []).map((code) => {
        const found = allCountries.find((c) => c.cca3 === code);
        return found ? found.name.common : code;
      });

      openModal(`
        <h2>${full.name.common}</h2>
        <img src="${full.flags?.svg || full.flags?.png || ""}" alt="Flag of ${
        full.name.common
      }" style="width:100%; height: 200px;" />
        <p><strong>Capital:</strong> ${capital}</p>
        <p><strong>Region:</strong> ${full.region || "—"}</p>
        <p><strong>Population:</strong> ${fmtNumber(full.population)}</p>
        <p><strong>Languages:</strong> ${languages}</p>
        <p><strong>Currencies:</strong> ${currencies}</p>
        <p><strong>Timezones:</strong> ${timezones}</p>
        <p><strong>Neighbors:</strong> ${
          neighbors.length ? neighbors.join(", ") : "None"
        }</p>
        <p><a href="${maps}" target="_blank" rel="noopener">View on map</a></p>
        <div style="margin-top:12px">
          <button id="modalCloseBtn">Okay</button>
        </div>
      `);

      setStatus("");
    } catch (err) {
      console.error("Details error:", err);
      setStatus("Error loading details", true);
    }
  }

  function openModal(html) {
    modalRoot.innerHTML = "";
    const overlay = document.createElement("div");
    overlay.className = "modalOverlay";
    overlay.innerHTML = `<div class="details">${html}</div>`;
    overlay.addEventListener("click", (ev) => {
      if (ev.target === overlay) overlay.remove();
    });
    modalRoot.appendChild(overlay);
    const closeBtn = modalRoot.querySelector("#modalCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", () => overlay.remove());
  }

  countryListEl.addEventListener("click", (ev) => {
    const card = ev.target.closest(".country-card");
    if (!card) return;
    const code = card.dataset.code;
    if (ev.target.closest(".detailsBtn")) {
      showCountryDetails(code);
      return;
    }
    if (ev.target.closest(".favBtn")) {
      const isNowFav = toggleFavorite(code);
      const favBtn = card.querySelector(".favBtn");
      favBtn.textContent = isNowFav ? "★" : "☆";
      favBtn.setAttribute("aria-pressed", isNowFav ? "true" : "false");
      favBtn.title = isNowFav ? "Remove favorite" : "Add favorite";
      return;
    }
  });

  function toggleFavorite(code) {
    if (favorites.has(code)) favorites.delete(code);
    else favorites.add(code);
    saveFavorites();
    return favorites.has(code);
  }

  searchInput.addEventListener("input", () => {
    applyFiltersAndRender();
  });

  searchIconBtn.addEventListener("click", () => {
    applyFiltersAndRender();
  });

  regionFilter.addEventListener("change", () => {
    applyFiltersAndRender();
  });

  sortPopBtn.addEventListener("click", () => {
    sortDirection = sortDirection === "asc" ? "desc" : "asc";
    sortPopBtn.textContent = `Sort: population ${
      sortDirection === "asc" ? "↑" : "↓"
    }`;
    applyFiltersAndRender();
  });

  darkToggle.addEventListener("click", () => {
    document.documentElement.classList.toggle("dark-mode");
    darkToggle.textContent = document.documentElement.classList.contains(
      "dark-mode"
    )
      ? "Light Mode"
      : "Dark Mode";
    localStorage.setItem(
      "darkMode",
      document.documentElement.classList.contains("dark-mode") ? "1" : "0"
    );
  });

  clearFavoritesBtn.addEventListener("click", () => {
    favorites.clear();
    saveFavorites();
    applyFiltersAndRender();
  });

  previousPageBtn.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderPage(currentPage);
    }
  });
  nextPageBtn.addEventListener("click", () => {
    if (currentPage * PAGE_SIZE < visibleCountries.length) {
      currentPage++;
      renderPage(currentPage);
    }
  });

  (function initPrefs() {
    const dark = localStorage.getItem("darkMode") === "1";
    if (dark) {
      document.documentElement.classList.add("dark-mode");
      darkToggle.textContent = "Dark Mode";
    } else {
      darkToggle.textContent = "Light Mode";
    }
  })();

  loadAllCountries();
});
