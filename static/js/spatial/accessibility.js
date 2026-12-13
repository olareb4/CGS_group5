let selectedNeighbourhood = null;

let accessibleParks = [];

let filteredParks = [];

let accessColumns = {};

let walkingTime = 15;

let accessPopup = null;

let accessRequest = 0;


const ACCESS_METRICS = {

    canopyscor: "Mean canopy score",

    veghealth: "Mean vegetation health",

    canopycove: "Mean canopy coverage",

    sp_count: "Mean species count",

    mean_conne: "Mean connectivity"

};

function populateNeighbourhoodDropdown() {

    const dropdown = document.getElementById(
        "neighbourhood-select"
    );

    const neighbourhoods = new Map();

    neighbourhoodsLayer.eachLayer(function (layer) {

        const properties = layer.feature.properties;

        neighbourhoods.set(
            properties.datazone,
            properties.name
        );

    });

    const sortedNeighbourhoods = Array.from(
        neighbourhoods.entries()
    ).sort(function (a, b) {

        return a[1].localeCompare(b[1]);

    });

    for (const [id, name] of sortedNeighbourhoods) {

        const option = document.createElement("option");

        option.value = id;

        option.textContent = name;

        dropdown.appendChild(option);

    }

}

function selectNeighbourhoodFromMap(feature, layer) {

    selectNeighbourhood(feature.properties.datazone);

}

async function selectNeighbourhood(datazone) {

    if (!datazone) {

        clearAccessibility();

        return;

    }

    const requestId = ++accessRequest;

    selectedNeighbourhood = datazone;

    document.getElementById(
        "neighbourhood-select"
    ).value = datazone;

    accessibleParks = [];
    filteredParks = [];
    accessColumns = {};

    closeAccessPopup();

    renderTable("access-table", {}, []);

    highlightAccessibleParks([]);

    document.getElementById(
        "download-access"
    ).disabled = true;

    document.getElementById(
        "show-averages"
    ).disabled = true;


    // Highlight selected neighbourhood

    highlightFeatures(
        neighbourhoodsLayer,
        "datazone",
        [datazone]
    );

    document.getElementById(
        "access-status"
    ).textContent = "Retrieving accessible parks...";


    try {
        console.log("Sending to Python:", JSON.stringify({
        datazone: datazone
        }));
        const response = await fetch(
            "../cgi-bin/get_accessible_parks.py",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    datazone: datazone
                })
            }
        );

        if (!response.ok) {

            throw new Error(
                "Database query failed: " + response.status
            );

        }

        const data = await response.json();

        console.log("Oracle response:", data);
        console.log("Returned parks:", data.rows);
        console.log("Number of parks:", data.rows.length);


        // Ignore outdated responses

        if (requestId !== accessRequest) {

            return;

        }

        accessibleParks = data.rows;

        accessColumns = data.columns;

        updateAccessibility();

    } catch (err) {

        if (requestId !== accessRequest) {

            return;

        }

        console.error(err);

        document.getElementById(
            "access-status"
        ).textContent = "Unable to retrieve accessible parks.";

    }

}

function updateAccessibility() {

    if (!selectedNeighbourhood) {

        return;

    }


    // Filter the existing Oracle results

    filteredParks = accessibleParks.filter(function (park) {

        return park.walking_minutes !== null &&
               park.walking_minutes <= walkingTime;

    });


    // Highlight accessible parks

    const selectedParkIds = filteredParks.map(function (park) {

        return park.ugs_id;

    });

    highlightAccessibleParks(selectedParkIds);


    // Update table

    renderTable(

        "access-table",

        accessColumns,

        filteredParks,

        function (row) {

            highlightAccessibleParks(selectedParkIds);

            focusFeature(
                parksLayer,
                "ugs_id",
                row.ugs_id
            );

        }

    );


    // Update status

    document.getElementById(
        "access-status"
    ).textContent =
        filteredParks.length +
        " parks within " +
        walkingTime +
        " minutes.";


    // Update download button

    document.getElementById(
        "download-access"
    ).disabled = filteredParks.length === 0;


    // Update popup button

    document.getElementById(
        "show-averages"
    ).disabled = false;


    // Display average ecological scores

    showAccessibilityPopup();

}

function highlightAccessibleParks(selectedIds) {

    const ids = new Set(selectedIds);

    console.log("symbol ids",ids);


    parksLayer.eachLayer(function (layer) {

        console.log("Feature:", layer.feature);
        console.log("Properties:", layer.feature.properties);
        console.log("Property names:", Object.keys(layer.feature.properties));

        const id = layer.feature.properties.id;
        console.log("Checking park:", layer.feature.properties.ugs_id);

        if (ids.has(id)) {

            console.log("symbol id",id);

            console.log("Park on map:", appMap.hasLayer(layer));

            layer.setStyle({
                color: "#166534",
                fillColor: "#22c55e",
                opacity: 1,
                fillOpacity: 0.65,
                opacity: 1,
                weight: 2
            });

            layer.bringToFront();

        } else {

            layer.setStyle({
                opacity: 0,
                fillOpacity: 0
            });

        }

    });
    //neighbourhoodsLayer.bringToBack();
    parksLayer.bringToFront();

}

function showAccessibilityPopup() {

    if (!selectedNeighbourhood) {

        return;

    }

    let selectedLayer = null;

    neighbourhoodsLayer.eachLayer(function (layer) {

        if (
            layer.feature.properties.datazone ===
            selectedNeighbourhood
        ) {

            selectedLayer = layer;

        }

    });

    if (!selectedLayer) {

        return;

    }


    // Calculate average ecological scores

    const averages = calculateMeans(

        filteredParks,

        Object.keys(ACCESS_METRICS)

    );


    // Create popup content

    const content = document.createElement("div");

    content.className = "park-popup";

    const heading = document.createElement("h3");

    heading.textContent =
        selectedLayer.feature.properties.name;

    content.appendChild(heading);


    const subtitle = document.createElement("p");

    subtitle.textContent =
        filteredParks.length +
        " greenspaces within " +
        walkingTime +
        " minutes";

    content.appendChild(subtitle);


    if (filteredParks.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No accessible greenspaces at this walking time.";

        content.appendChild(message);

    } else {

        for (const key in ACCESS_METRICS) {

            const value = averages[key];

            const min = parkScoreRanges?.[key]?.min;

            const max = parkScoreRanges?.[key]?.max;

            if (value === null) {

                const missing = document.createElement("p");

                missing.textContent =
                    ACCESS_METRICS[key] + ": No data";

                content.appendChild(missing);

            } else {

                const scoreContainer =
                    document.createElement("div");

                scoreContainer.innerHTML = createScoreBar(

                    ACCESS_METRICS[key],

                    value,

                    min,

                    max

                );

                content.appendChild(scoreContainer);

            }

        }

    }


    // Create or update Leaflet popup

    if (!accessPopup) {

        accessPopup = L.popup({

            minWidth: 260,
            maxWidth: 340,
            autoPan: false,
            className: "park-score-popup"

        });

    }

    accessPopup
        .setLatLng(selectedLayer.getBounds().getCenter())
        .setContent(content)
        .openOn(appMap);

}

function closeAccessPopup() {

    if (accessPopup) {

        appMap.closePopup(accessPopup);

        accessPopup = null;

    }

}

function clearAccessibility() {

    accessRequest++;

    selectedNeighbourhood = null;

    accessibleParks = [];

    filteredParks = [];

    accessColumns = {};

    document.getElementById(
        "neighbourhood-select"
    ).value = "";

    highlightFeatures(
        neighbourhoodsLayer,
        "datazone",
        []
    );

    parksLayer.eachLayer(function (layer) {

        parksLayer.resetStyle(layer);

    });

    closeAccessPopup();

    renderTable("access-table", {}, []);

    document.getElementById(
        "download-access"
    ).disabled = true;

    document.getElementById(
        "show-averages"
    ).disabled = true;

    document.getElementById(
        "access-status"
    ).textContent = "Select a neighbourhood.";

}

async function initialiseAccessibilityPage() {

    initialiseMap();


    // Load map layers

    await loadParks();

    await loadNeighbourhoods(
        null,
        selectNeighbourhoodFromMap
    );

    loadBoundary();

    if (!parksLayer || !neighbourhoodsLayer) {

        throw new Error("Unable to load map layers");

    }

    populateNeighbourhoodDropdown();


    // Walking time slider

    const slider = document.getElementById(
        "walking-time"
    );

    walkingTime = Number(slider.value);

    slider.addEventListener("input", function () {

        walkingTime = Number(slider.value);

        document.getElementById(
            "walking-time-value"
        ).textContent = walkingTime;

        updateAccessibility();

    });


    // Neighbourhood dropdown

    document.getElementById(
        "neighbourhood-select"
    ).addEventListener("change", function () {

        selectNeighbourhood(this.value);

    });


    // Download CSV

    document.getElementById(
        "download-access"
    ).addEventListener("click", function () {

        downloadCSV(

            accessColumns,

            filteredParks,

            "accessible_parks_" +
            selectedNeighbourhood +
            "_" +
            walkingTime +
            "min.csv"

        );

    });


    // Clear selection

    document.getElementById(
        "clear-access"
    ).addEventListener("click", clearAccessibility);


    // Reopen ecological score popup

    document.getElementById(
        "show-averages"
    ).addEventListener("click", showAccessibilityPopup);

}
initialiseAccessibilityPage().catch(console.error);