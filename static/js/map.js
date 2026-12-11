// shared maps + postcodes



let appMap = null;     // the Leaflet map, if this page has <div id="map">
let areaLayer = null;  // the current postcode marker
let parksLayer = null;
let neighbourhoodsLayer = null;
let boundaryLayer = null;


// creates map
if (document.getElementById("map")) {
  appMap = L.map("map", {
    maxBounds: EDINBURGH_BOUNDS.pad(0.05),
    maxBoundsViscosity: 1.0,
    minZoom: 11,
    zoomControl: false
  }).fitBounds(EDINBURGH_BOUNDS);

  L.control.zoom({ position: "topright" }).addTo(appMap);

  // Pplaceholder for the features
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(appMap);
  
   //loadParks();//here we load the parks
   //loadNeighbourhoods();
   loadMapLayers(); //load both layers and add the layer control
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

  if (areaLayer) { appMap.removeLayer(areaLayer); }
  areaLayer = L.marker([pc.lat, pc.lon]).addTo(appMap);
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

// search form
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

//here we add the Parks Layer
async function loadParks() {

    try {
        const response = await fetch("../../cgi-bin/get_parks.py");

        if (!response.ok) {
            throw new Error("Failed to load parks");
        }

        const data = await response.json();
		
		/*updated to include score bar*/
        parksLayer = L.geoJSON(data, {

			style: {
				color: "#216e39",
				fillColor: "#74c476",
				weight: 1.5,
				fillOpacity: 0.5
			},

			onEachFeature: function (feature, layer) {

				const popup = createParkPopup(
					feature.properties,
					data.score_ranges
				);

				layer.bindPopup(popup, {
					minWidth: 260,
					maxWidth: 340,
					className: "park-score-popup"
				});

				const label = document.createElement("span");
				label.textContent = feature.properties.name;

				layer.bindTooltip(label, {
					direction: "center",
					permanent: false
				});

			}

		}).addTo(appMap);

    } catch (err) {
        console.error("Error loading parks:", err);
    }
}

/*this is for the score bar*/
function createScoreBar(label, value, min, max) {

    if (
        value == null ||
        min == null ||
        max == null ||
        !Number.isFinite(Number(value))
    ) {
        return `
            <div class="score-row">
                <strong>${label}</strong>
                <span>No data</span>
            </div>
        `;
    }

    value = Number(value);
    min = Number(min);
    max = Number(max);

    // Calculate position along the bar
    const percentage = max === min
        ? 50
        : Math.max(0, Math.min(
            100,
            ((value - min) / (max - min)) * 100
        ));

    // Red = low, yellow = middle, green = high
    const colour = `hsl(${percentage * 1.2}, 65%, 35%)`;

    return `
        <div class="score-row">

            <div class="score-heading">
                <span>${label}</span>

                <strong style="color: ${colour}">
                    ${value.toFixed(2)}
                </strong>
            </div>

            <div class="score-bar">

                <div class="score-marker"
                     style="left: ${percentage}%">
                </div>

            </div>

            <div class="score-range">
                <span>${min.toFixed(2)}</span>
                <span>${max.toFixed(2)}</span>
            </div>

        </div>
    `;
}

function createParkPopup(properties, ranges) {

    const metrics = {
        canopyscor: "Canopy score",
        veghealth: "Vegetation health",
        canopycove: "Canopy coverage",
        sp_count: "Species count",
        mean_conne: "Mean connectivity"
    };

    const popup = document.createElement("div");
    popup.className = "park-popup";

    const heading = document.createElement("h3");
    heading.textContent = properties.name || "Unnamed park";
    popup.appendChild(heading);

    const subtitle = document.createElement("p");
    subtitle.className = "park-subtitle";
    subtitle.textContent = "Environmental performance";
    popup.appendChild(subtitle);

    for (const [key, label] of Object.entries(metrics)) {

        popup.insertAdjacentHTML(
            "beforeend",
            createScoreBar(
                label,
                properties[key],
                ranges[key].min,
                ranges[key].max
            )
        );

    }

    return popup;
}

async function loadNeighbourhoods() {

    try {

        const response = await fetch(
            "../../cgi-bin/get_neighbourhoods.py"
        );

        if (!response.ok) {
            throw new Error("Failed to load neighbourhoods");
        }

        const data = await response.json();

        neighbourhoodsLayer = L.geoJSON(data, {

            style: {
                color: "#4575b4",
                weight: 2,
                fillColor: "#91bfdb",
                fillOpacity: 0.1,
                dashArray: "5, 5"
            },

            onEachFeature: function (feature, layer) {

                const label = document.createElement("span");
                label.textContent = feature.properties.name;

                layer.bindTooltip(label);

            }

        }).addTo(appMap);

        neighbourhoodsLayer.bringToBack();

    } catch (err) {

        console.error("Error loading neighbourhoods:", err);

    }
}

async function loadMapLayers() {

    await Promise.all([
        loadParks(),
        loadNeighbourhoods(),
        loadBoundary()
    ]);

    if (parksLayer && neighbourhoodsLayer && boundaryLayer) {

        neighbourhoodsLayer.bringToBack();
        parksLayer.bringToFront();
        boundaryLayer.bringToFront();

        L.control.layers(null, {
            "Parks": parksLayer,
            "Neighbourhoods": neighbourhoodsLayer,
            "Edinburgh urban area": boundaryLayer
        }).addTo(appMap);

    } else {
        console.error("One or more layers failed to load");
    }
}


async function loadBoundary() {

    try {

        const response = await fetch(
            "../../cgi-bin/get_edi_boundary.py"
        );

        if (!response.ok) {
            throw new Error("Failed to load boundary");
        }

        const data = await response.json();

        boundaryLayer = L.geoJSON(data, {

            style: {
                color: "#444444",
                weight: 2,
                dashArray: "6, 4",
                fill: false
            },

            interactive: false

        }).addTo(appMap);

    

    } catch (err) {

        console.error("Error loading boundary:", err);

    }
}