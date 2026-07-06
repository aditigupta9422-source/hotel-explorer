# Waypoint — Hotel Explorer

A responsive, interactive front-end that browses the **Demo Hotels API** and lets users
search, filter, sort, and save hotels across India.

Live data source: `https://demohotelsapi.pythonanywhere.com/hotels/`

## Features

- **Live API integration** — fetches all 500 hotels on load, normalizes the data, and handles loading / error / empty states.
- **Search** by hotel name or city (debounced input).
- **Filters** — city dropdown, minimum rating, and a max-price slider (bounds derived from the live data).
- **Sorting** — price (low↔high), rating, or name.
- **Hotel detail modal** with a photo gallery, full description, and price.
- **Favorites** — save hotels to a shortlist, persisted in `localStorage`, with a dedicated "Saved" view.
- **Pagination** via a "Show more" button to keep the initial render fast across 500 records.
- Fully responsive, keyboard-accessible (cards are focusable/operable via Enter/Space, modal closes on `Esc`), and respects `prefers-reduced-motion`.

## Project structure

```
hotel-explorer/
├── index.html          # Page structure/markup
├── css/
│   └── style.css       # Design system + layout + components
├── js/
│   ├── api.js           # HotelAPI — fetch + normalize data from the API
│   ├── ui.js             # UI — all DOM rendering/formatting helpers
│   └── app.js            # App state, filtering/sorting logic, event wiring
└── README.md
```

The code is split by responsibility on purpose:
- `api.js` never touches the DOM.
- `ui.js` never fetches data or owns state — it just renders what it's given.
- `app.js` is the only place that owns state and decides what happens when.

## Running locally

No build step or dependencies required — it's plain HTML/CSS/JS.

1. Clone the repo.
2. Open `index.html` directly in a browser, **or** serve it locally (recommended, since some
   browsers restrict `fetch` on `file://` origins):

   ```bash
   # Python 3
   python -m http.server 8000
   # then open http://localhost:8000
   ```

## Deploying / submitting

Push this folder to a GitHub repository, e.g.:

```bash
git init
git add .
git commit -m "Hotel Explorer: final project using Demo Hotels API"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

You can also enable **GitHub Pages** (Settings → Pages → deploy from `main` branch) to get
a live shareable link for submission.

## Design notes

The visual direction is a "travel ledger / boarding pass" concept: a dark indigo header and
hero evoke a night desk at a travel office, hotel cards are styled like ticket stubs with a
dashed perforation, and each hotel's rating appears as a rotated brass passport-style stamp —
tying the UI's signature visual element directly to the subject matter (travel, hotels, stays).


