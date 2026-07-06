/**
 * app.js
 * Owns application state (all hotels, current filters, favorites,
 * pagination) and wires up every control on the page.
 */

(function () {
  const PAGE_SIZE = 24;
  const FAVORITES_KEY = "waypoint:favorites";

  const state = {
    allHotels: [],
    filtered: [],
    visibleCount: PAGE_SIZE,
    favorites: loadFavorites(),
    showFavoritesOnly: false,
    filters: {
      query: "",
      city: "",
      minRating: 0,
      maxPrice: 10000,
      sort: "relevance",
    },
  };

  // ---- DOM references ----
  const searchInput = document.getElementById("searchInput");
  const cityFilter = document.getElementById("cityFilter");
  const ratingFilter = document.getElementById("ratingFilter");
  const sortSelect = document.getElementById("sortSelect");
  const priceRange = document.getElementById("priceRange");
  const priceValue = document.getElementById("priceValue");
  const resetBtn = document.getElementById("resetBtn");
  const retryBtn = document.getElementById("retryBtn");
  const clearFiltersBtn = document.getElementById("clearFiltersBtn");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  const loadMoreWrap = document.getElementById("loadMoreWrap");
  const favoritesToggle = document.getElementById("favoritesToggle");
  const showingFavoritesHint = document.getElementById("showingFavoritesHint");
  const modalOverlay = document.getElementById("modalOverlay");
  const modalClose = document.getElementById("modalClose");
  const hotelGrid = document.getElementById("hotelGrid");

  init();

  async function init() {
    bindEvents();
    UI.updateFavCount(state.favorites.size);
    UI.setState("loading");

    try {
      const hotels = await HotelAPI.getHotels();
      state.allHotels = hotels;
      populateCityOptions(hotels);
      applyFilters();
    } catch (err) {
      console.error("Failed to load hotels:", err);
      UI.setState("error");
    }
  }

  function populateCityOptions(hotels) {
    const cities = Array.from(new Set(hotels.map((h) => h.location))).sort();
    cities.forEach((city) => {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      cityFilter.appendChild(opt);
    });

    // set price slider ceiling based on real data, rounded up to nearest 500
    const maxPrice = Math.ceil(Math.max(...hotels.map((h) => h.price)) / 500) * 500;
    priceRange.max = maxPrice;
    priceRange.value = maxPrice;
    state.filters.maxPrice = maxPrice;
    priceValue.textContent = UI.formatPrice(maxPrice);
  }

  function bindEvents() {
    searchInput.addEventListener("input", debounce((e) => {
      state.filters.query = e.target.value.trim().toLowerCase();
      applyFilters();
    }, 200));

    cityFilter.addEventListener("change", (e) => {
      state.filters.city = e.target.value;
      applyFilters();
    });

    ratingFilter.addEventListener("change", (e) => {
      state.filters.minRating = Number(e.target.value);
      applyFilters();
    });

    sortSelect.addEventListener("change", (e) => {
      state.filters.sort = e.target.value;
      applyFilters();
    });

    priceRange.addEventListener("input", (e) => {
      state.filters.maxPrice = Number(e.target.value);
      priceValue.textContent = UI.formatPrice(state.filters.maxPrice);
      applyFilters();
    });

    resetBtn.addEventListener("click", resetFilters);
    clearFiltersBtn.addEventListener("click", resetFilters);
    retryBtn.addEventListener("click", init);

    loadMoreBtn.addEventListener("click", () => {
      state.visibleCount += PAGE_SIZE;
      renderVisible();
    });

    favoritesToggle.addEventListener("click", () => {
      state.showFavoritesOnly = !state.showFavoritesOnly;
      favoritesToggle.setAttribute("aria-pressed", state.showFavoritesOnly);
      showingFavoritesHint.hidden = !state.showFavoritesOnly;
      applyFilters();
    });

    // Delegate clicks on cards (open modal) and save buttons (toggle favorite)
    hotelGrid.addEventListener("click", (e) => {
      const saveBtn = e.target.closest(".card-save");
      const card = e.target.closest(".hotel-card");
      if (!card) return;
      const hotel = state.allHotels.find((h) => String(h.id) === card.dataset.id);
      if (!hotel) return;

      if (saveBtn) {
        e.stopPropagation();
        toggleFavorite(hotel);
        return;
      }
      openHotelModal(hotel);
    });

    hotelGrid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".hotel-card");
      if (!card) return;
      e.preventDefault();
      const hotel = state.allHotels.find((h) => String(h.id) === card.dataset.id);
      if (hotel) openHotelModal(hotel);
    });

    modalClose.addEventListener("click", UI.closeModal);
    modalOverlay.addEventListener("click", (e) => {
      if (e.target === modalOverlay) UI.closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modalOverlay.hidden) UI.closeModal();
    });
  }

  function openHotelModal(hotel) {
    UI.openModal(
      hotel,
      state.favorites.has(hotel.id),
      (h) => {
        toggleFavorite(h);
        const isSaved = state.favorites.has(h.id);
        const btn = document.getElementById("modalSaveBtn");
        btn.setAttribute("aria-pressed", isSaved);
        btn.textContent = isSaved ? "Saved ✓" : "Save stay";
      },
      (h) => {
        UI.showToast(`"${h.name}" is a demo listing — booking isn't wired up.`);
      }
    );
  }

  function toggleFavorite(hotel) {
    if (state.favorites.has(hotel.id)) {
      state.favorites.delete(hotel.id);
      UI.showToast("Removed from saved stays");
    } else {
      state.favorites.add(hotel.id);
      UI.showToast("Saved to your list");
    }
    persistFavorites();
    UI.updateFavCount(state.favorites.size);
    renderVisible(); // refresh heart icons without refetching
  }

  function resetFilters() {
    state.filters.query = "";
    state.filters.city = "";
    state.filters.minRating = 0;
    state.filters.sort = "relevance";
    const maxPrice = Number(priceRange.max);
    state.filters.maxPrice = maxPrice;

    searchInput.value = "";
    cityFilter.value = "";
    ratingFilter.value = "0";
    sortSelect.value = "relevance";
    priceRange.value = maxPrice;
    priceValue.textContent = UI.formatPrice(maxPrice);

    applyFilters();
  }

  function applyFilters() {
    const { query, city, minRating, maxPrice, sort } = state.filters;
    let pool = state.showFavoritesOnly
      ? state.allHotels.filter((h) => state.favorites.has(h.id))
      : state.allHotels;

    let results = pool.filter((hotel) => {
      const matchesQuery =
        !query ||
        hotel.name.toLowerCase().includes(query) ||
        hotel.location.toLowerCase().includes(query);
      const matchesCity = !city || hotel.location === city;
      const matchesRating = hotel.rating >= minRating;
      const matchesPrice = hotel.price <= maxPrice;
      return matchesQuery && matchesCity && matchesRating && matchesPrice;
    });

    results = sortHotels(results, sort);

    state.filtered = results;
    state.visibleCount = PAGE_SIZE;
    renderVisible();
  }

  function sortHotels(hotels, sortKey) {
    const sorted = [...hotels];
    switch (sortKey) {
      case "price-asc":
        return sorted.sort((a, b) => a.price - b.price);
      case "price-desc":
        return sorted.sort((a, b) => b.price - a.price);
      case "rating-desc":
        return sorted.sort((a, b) => b.rating - a.rating);
      case "name-asc":
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return sorted;
    }
  }

  function renderVisible() {
    const total = state.filtered.length;
    const visible = state.filtered.slice(0, state.visibleCount);

    if (total === 0) {
      UI.setState("empty");
      loadMoreWrap.hidden = true;
      UI.updateResultsCount(0, state.allHotels.length, state.showFavoritesOnly);
      return;
    }

    UI.setState("grid");
    UI.renderGrid(visible, state.favorites);
    UI.updateResultsCount(visible.length, total, state.showFavoritesOnly);
    loadMoreWrap.hidden = visible.length >= total;
  }

  // ---- Favorites persistence ----
  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      const ids = raw ? JSON.parse(raw) : [];
      return new Set(ids);
    } catch {
      return new Set();
    }
  }

  function persistFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify([...state.favorites]));
    } catch {
      /* localStorage unavailable — favorites just won't persist */
    }
  }

  // ---- Utility ----
  function debounce(fn, delay) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }
})();
