/**
 * api.js
 * All communication with the Demo Hotels API lives here.
 * Keeping this isolated means the rest of the app never
 * needs to know about endpoints, response shapes, etc.
 */

const HotelAPI = (() => {
  const BASE_URL = "https://demohotelsapi.pythonanywhere.com";
  const HOTELS_ENDPOINT = `${BASE_URL}/hotels/`;

  /**
   * Fetches the full hotel list from the API.
   * @returns {Promise<Array<Object>>} normalized array of hotel objects
   */
  async function getHotels() {
    const response = await fetch(HOTELS_ENDPOINT);

    if (!response.ok) {
      throw new Error(`API responded with status ${response.status}`);
    }

    const json = await response.json();

    if (!json || !Array.isArray(json.data)) {
      throw new Error("Unexpected API response shape");
    }

    return json.data.map(normalizeHotel);
  }

  /**
   * Normalizes a raw hotel record from the API into consistent
   * types (numbers as numbers, arrays always present, etc.)
   * so the rest of the app doesn't need defensive checks everywhere.
   */
  function normalizeHotel(raw) {
    return {
      id: raw.id,
      name: raw.name || "Unnamed Hotel",
      price: Number(raw.price) || 0,
      rating: Number(raw.rating) || 0,
      location: raw.location || "Unknown",
      description: raw.description || "",
      thumbnail: raw.thumbnail || "",
      photos: Array.isArray(raw.photos) && raw.photos.length ? raw.photos : [raw.thumbnail].filter(Boolean),
    };
  }

  return { getHotels };
})();
