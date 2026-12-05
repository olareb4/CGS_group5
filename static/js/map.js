// ===== Shared map + postcode search =====
// Needs: config.js (API_BASE, EDINBURGH_BOUNDS), Leaflet, Bootstrap, layout.js

let appMap = null;     // the Leaflet map, if this page has <div id="map">
let areaLayer = null;  // the current postcode marker

// ---------- 1. Create the map ----------
if (document.getElementById("map")) {
  appMap = L.map("map", {
    maxBounds: EDINBURGH_BOUNDS.pad(0.05),
    maxBoundsViscosity: 1.0,
    minZoom: 11,
    zoomControl: false
  }).fitBounds(EDINBURGH_BOUNDS);

  L.control.zoom({ position: "topright" }).addTo(appMap);

  // Placeholder base map: standard OpenStreetMap
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(appMap);
}

// ---------- 2. Postcode -> point (postcodes.io) ----------
async function lookupPostcode(postcode) {
  const clean = postcode.trim().replace(/\s+/g, "");
  if (!clean) { throw new Error("Enter a postcode, for example EH8 8AS."); }

  let data;
  try {
    const response = await fetch("https://api.postcodes.io/postcodes/" + encodeURIComponent(clean));
    data = await response.json();
  } catch (err) {
    throw new Error("The postcode service can't be reached. Check your connection and try again.");
  }

  if (data.status !== 200 || data.result.latitude === null) {
    throw new Error("That postcode wasn't found. Check it and try again.");
  }
  const result = { postcode: data.result.postcode, lat: data.result.latitude, lon: data.result.longitude };
  if (!EDINBURGH_BOUNDS.contains([result.lat, result.lon])) {
    throw new Error(result.postcode + " is outside Edinburgh. Try an EH postcode in the city.");
  }
  return result;
}

// ---------- 3. Show a postcode on the map ----------
async function showPostcodeOnMap(postcode) {
  const pc = await lookupPostcode(postcode);

  if (areaLayer) { appMap.removeLayer(areaLayer); }
  areaLayer = L.marker([pc.lat, pc.lon]).addTo(appMap);
  areaLayer.bindPopup("<h3>" + pc.postcode + "</h3><p class='mb-0'>Your search location</p>", { maxWidth: 320 });

  // A page can take over what happens next (e.g. draw walking areas); otherwise just zoom in
  if (typeof window.onPostcodeFound === "function") {
    try { await window.onPostcodeFound(pc); } catch (err) { console.error(err); }
  } else {
    appMap.flyTo([pc.lat, pc.lon], 15);
    areaLayer.openPopup();
  }

  // Remember it, so the map opens on the same place next time
  try { sessionStorage.setItem("lastPostcode", pc.postcode); } catch (err) {}
  showCurrentArea(pc.postcode);
  return pc;
}

// Small "Showing EH8 8AS" note under the search box, with a way to clear it
function showCurrentArea(postcode) {
  const panelSearch = document.querySelector(".map-panel .js-postcode-search");
  if (!panelSearch) { return; }
  let note = document.getElementById("currentArea");
  if (!note) {
    note = document.createElement("p");
    note.id = "currentArea";
    note.className = "current-area";
    panelSearch.parentElement.appendChild(note);
  }
  note.innerHTML = "Showing <strong>" + postcode + "</strong>. <button type='button' class='btn btn-link p-0 align-baseline' id='clearArea'>Clear</button>";
  document.getElementById("clearArea").addEventListener("click", function () {
    try { sessionStorage.removeItem("lastPostcode"); } catch (err) {}
    if (areaLayer) { appMap.removeLayer(areaLayer); areaLayer = null; }
    if (typeof window.onPostcodeCleared === "function") { window.onPostcodeCleared(); }
    appMap.fitBounds(EDINBURGH_BOUNDS);
    note.remove();
  });
}

// ---------- 4. Search forms ----------
// Any form with class "js-postcode-search": on a map page it zooms the map,
// on a page without a map it goes to the map page with the postcode.
document.querySelectorAll(".js-postcode-search").forEach(function (form) {
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const input = form.querySelector("input");
    const message = form.parentElement.querySelector(".js-search-message");
    if (message) { message.textContent = "Searching…"; message.className = "js-search-message small mt-2 text-muted-strong"; }
    try {
      if (appMap) {
        await showPostcodeOnMap(input.value);
        if (message) { message.textContent = ""; }
      } else {
        const pc = await lookupPostcode(input.value);
        window.location.href = (form.dataset.mapUrl || "nearby.html") + "?postcode=" + encodeURIComponent(pc.postcode);
      }
    } catch (err) {
      if (message) { message.textContent = err.message; message.className = "js-search-message small mt-2 text-danger"; }
    }
  });
});

// ---------- 5. On a map page: search the postcode passed from another page ----------
// e.g. access.html?postcode=EH8%208AS (community and council), or one remembered from earlier
let startPostcode = null;
if (appMap) {
  let remembered = null;
  try { remembered = sessionStorage.getItem("lastPostcode"); } catch (err) {}
  startPostcode = new URLSearchParams(window.location.search).get("postcode") || remembered;

  if (startPostcode) {
    const panelInput = document.querySelector(".js-postcode-search input");
    if (panelInput) { panelInput.value = startPostcode; }
    showPostcodeOnMap(startPostcode).catch(function (err) {
      const message = document.querySelector(".js-search-message");
      if (message) { message.textContent = err.message; message.className = "js-search-message small mt-2 text-danger"; }
    });
  }
}

// ---------- 6. The postcode pop-up (community pages only) ----------
const modalEl = document.getElementById("postcodeModal");
if (modalEl) {
  const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
  const modalForm = document.getElementById("postcodeForm");
  const modalInput = document.getElementById("postcodeInput");
  const modalMessage = document.getElementById("postcodeMessage");
  if (startPostcode) { modalInput.value = startPostcode; }

  modalEl.addEventListener("shown.bs.modal", function () { modalInput.focus(); });

  modalForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    modalMessage.textContent = "";
    try {
      if (appMap) {
        await showPostcodeOnMap(modalInput.value);
        modal.hide();
      } else {
        const pc = await lookupPostcode(modalInput.value);
        window.location.href = modalForm.dataset.mapUrl + "?postcode=" + encodeURIComponent(pc.postcode);
      }
    } catch (err) {
      modalMessage.textContent = err.message;
    }
  });

  modalEl.addEventListener("hidden.bs.modal", function () {
    if (appMap) { appMap.invalidateSize(); }
  });

  // Open the pop-up once per visit, unless a postcode is already being shown
  if (!startPostcode) {
    let alreadyAsked = false;
    try { alreadyAsked = sessionStorage.getItem("postcodeAsked") === "yes"; } catch (err) {}
    if (!alreadyAsked) {
      modal.show();
      try { sessionStorage.setItem("postcodeAsked", "yes"); } catch (err) {}
    }
  }
}