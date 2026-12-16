let areaLayer = null;  // the current postcode marker
  

//on the community's home page, 
// we use these postcode functions, 
// but we don't have a map. This
//function accounts for that
function hasMap() {

    return typeof appMap !== "undefined" && appMap !== null;

}

// uses postcodes from postcodes.io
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

// shows postcode on map
async function showPostcodeOnMap(postcode) {
  const pc = await lookupPostcode(postcode);

  //this is the red symbol pointer for the postcode
  if (areaLayer) { appMap.removeLayer(areaLayer); }
      const postcodeIcon = L.divIcon({

        className: "postcode-marker",

        html: `
            <svg width="22" height="29" viewBox="0 0 32 42">
                <path
                    d="M16 40 C12 32 2 23 2 16
                      A14 14 0 1 1 30 16
                      C30 23 20 32 16 40 Z"
                    fill="#c46464"
                    stroke="white"
                    stroke-width="2"
                />
                <circle
                    cx="16"
                    cy="15"
                    r="5"
                    fill="white"
                />
            </svg>
        `,

        iconSize: [22, 29],
        iconAnchor: [11, 28],
        popupAnchor: [0, -28]

    });

    areaLayer = L.marker([pc.lat, pc.lon], {

        icon: postcodeIcon,
        zIndexOffset: 1000

    }).addTo(appMap);
  areaLayer.bindPopup("<h3>" + pc.postcode + "</h3><p class='mb-0'>Your search location</p>", { maxWidth: 320 });

  if (typeof window.onPostcodeFound === "function") {
    try { await window.onPostcodeFound(pc); } catch (err) { console.error(err); }
  } else {
    appMap.flyTo([pc.lat, pc.lon], 15);
    areaLayer.openPopup();
  }

  try { sessionStorage.setItem("lastPostcode", pc.postcode); } catch (err) {}
  showCurrentArea(pc.postcode);
  return pc;
}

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

function initialisePostcodes() {//we wrap it in 1 function

    
    // search form
    document.querySelectorAll(".js-postcode-search").forEach(function (form) {
    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        const input = form.querySelector("input");
        const message = form.parentElement.querySelector(".js-search-message");
        if (message) { message.textContent = "Searching…"; message.className = "js-search-message small mt-2 text-muted-strong"; }
        try {
        if (hasMap()) {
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

    let startPostcode = null;
    if (hasMap()) {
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
        if (hasMap()) {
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
    if (hasMap()) { appMap.invalidateSize(); }
    });

    // opens popups once per visit
    if (!startPostcode) {
        let alreadyAsked = false;
        try { alreadyAsked = sessionStorage.getItem("postcodeAsked") === "yes"; } catch (err) {}
        if (!alreadyAsked) {
        modal.show();
        try { sessionStorage.setItem("postcodeAsked", "yes"); } catch (err) {}
        }
    }
    }

}