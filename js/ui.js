/**
 * ui.js
 * Pure(ish) rendering helpers: turning hotel data into DOM.
 * app.js owns state and decides *when* to call these.
 */

const UI = (() => {
  const grid = document.getElementById("hotelGrid");
  const resultsCount = document.getElementById("resultsCount");
  const favCount = document.getElementById("favCount");

  function formatPrice(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  }

  function heartIcon(filled) {
    return `<svg viewBox="0 0 24 24" width="16" height="16" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.8">
      <path d="M12 20s-7.2-4.6-9.8-9C.5 7.7 2 4 5.6 3.4 8 3 10.3 4.2 12 6.6 13.7 4.2 16 3 18.4 3.4 22 4 23.5 7.7 21.8 11c-2.6 4.4-9.8 9-9.8 9Z"/>
    </svg>`;
  }

  function cardTemplate(hotel, isSaved) {
    const el = document.createElement("article");
    el.className = "hotel-card";
    el.dataset.id = hotel.id;
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", `View details for ${hotel.name}`);

    el.innerHTML = `
      <div class="card-media">
        <img src="${hotel.thumbnail}" alt="${escapeHtml(hotel.name)}" loading="lazy" />
        <div class="card-stamp">
          <span class="stamp-num">${hotel.rating.toFixed(1)}</span>
          <span class="stamp-lbl">rated</span>
        </div>
        <button class="card-save" type="button" aria-pressed="${isSaved}" aria-label="${isSaved ? "Remove from saved" : "Save this hotel"}">
          ${heartIcon(isSaved)}
        </button>
      </div>
      <div class="card-body">
        <p class="card-location">${escapeHtml(hotel.location)}</p>
        <h3 class="card-name">${escapeHtml(hotel.name)}</h3>
        <p class="card-desc">${escapeHtml(hotel.description)}</p>
        <div class="card-footer">
          <div class="card-price">${formatPrice(hotel.price)} <small>/ night</small></div>
          <span class="card-cta">Details →</span>
        </div>
      </div>
    `;
    return el;
  }

  function renderGrid(hotels, savedIds) {
    grid.innerHTML = "";
    const fragment = document.createDocumentFragment();
    hotels.forEach((hotel) => {
      fragment.appendChild(cardTemplate(hotel, savedIds.has(hotel.id)));
    });
    grid.appendChild(fragment);
  }

  function updateResultsCount(shown, total, isFavView) {
    if (isFavView) {
      resultsCount.textContent = `${shown} saved stay${shown === 1 ? "" : "s"}`;
    } else {
      resultsCount.textContent = `${shown} of ${total} stays match your filters`;
    }
  }

  function updateFavCount(count) {
    favCount.textContent = count;
  }

  function setState(name) {
    document.getElementById("loadingState").hidden = name !== "loading";
    document.getElementById("errorState").hidden = name !== "error";
    document.getElementById("emptyState").hidden = name !== "empty";
    grid.hidden = name !== "grid";
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { toast.hidden = true; }, 2200);
  }

  // ---- Modal ----
  const modalOverlay = document.getElementById("modalOverlay");

  function openModal(hotel, isSaved, onSaveToggle, onBook) {
    document.getElementById("modalLocation").textContent = hotel.location;
    document.getElementById("modalTitle").textContent = hotel.name;
    document.getElementById("modalDescription").textContent = hotel.description;
    document.getElementById("modalPrice").textContent = formatPrice(hotel.price);

    const ratingEl = document.getElementById("modalRating");
    ratingEl.innerHTML = `<span class="stamp-num">${hotel.rating.toFixed(1)}</span><span class="stamp-lbl">rated</span>`;

    const gallery = document.getElementById("modalGallery");
    const photos = hotel.photos.slice(0, 5);
    gallery.innerHTML = photos
      .map((src) => `<img src="${src}" alt="${escapeHtml(hotel.name)} photo" loading="lazy" />`)
      .join("");

    const saveBtn = document.getElementById("modalSaveBtn");
    saveBtn.setAttribute("aria-pressed", isSaved);
    saveBtn.textContent = isSaved ? "Saved ✓" : "Save stay";
    saveBtn.onclick = () => onSaveToggle(hotel);

    document.getElementById("modalBookBtn").onclick = () => onBook(hotel);

    modalOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("modalClose").focus();
  }

  function closeModal() {
    modalOverlay.hidden = true;
    document.body.style.overflow = "";
  }

  return {
    renderGrid,
    updateResultsCount,
    updateFavCount,
    setState,
    showToast,
    openModal,
    closeModal,
    formatPrice,
  };
})();
