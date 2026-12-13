let selectedNeighbourhood = null;

let accessibleParks = [];
let filteredParks = [];
let accessColumns = {};

let walkingTime = 15;

const ACCESS_METRICS = {
    veghealth: "Vegetation health",
    canopycove: "Canopy coverage",
    sp_count: "Species count",
    mean_conne: "Mean connectivity"
};

async function getPostcodeNeighbourhood(postcode) {
    
    console.log("Postcode being sent to server:", postcode);

    const response = await fetch(
        "../cgi-bin/get_postcode_neighbourhood.py",
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                postcode: postcode
            })
        }
    );

    const data = await response.json();

    console.log("Server response:", data);
    console.log("Response status:", response.status);

    if (!response.ok) {

        throw new Error(data.error);

    }

    return data.datazone;

}
   

async function getAccessibleParks(datazone) {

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

    const data = await response.json();

    if (!response.ok) {

        throw new Error(data.error);

    }

    accessibleParks = data.rows;
    accessColumns = data.columns;
    

    
}

window.onPostcodeFound = async function (pc) {

    clearAccessibility();

    document.getElementById(
        "access-status"
    ).textContent = "Finding accessible greenspaces...";

    try {

        selectedNeighbourhood =
            await getPostcodeNeighbourhood(pc.postcode);

        console.log(
            "Selected neighbourhood:",
            selectedNeighbourhood
        );

        highlightFeatures(
            neighbourhoodsLayer,
            "datazone",
            [selectedNeighbourhood]
        );

        await getAccessibleParks(selectedNeighbourhood);

        updateAccessibility();

        appMap.flyTo([pc.lat, pc.lon], 14);

    } catch (error) {

        console.error(error);

        document.getElementById(
            "access-status"
        ).textContent = error.message;

    }

};

function updateAccessibility() {

    if (!selectedNeighbourhood) return;

    filteredParks = accessibleParks.filter(function (park) {

        return park.walking_minutes !== null &&
               park.walking_minutes <= walkingTime;

    });

    console.log("Selected walking time:", walkingTime);

    console.log("Number of filtered parks:", filteredParks.length);

    console.table(filteredParks);

    const selectedParkIds = filteredParks.map(function (park) {

        return park.ugs_id;

    });

    highlightAccessibleParks(selectedParkIds);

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

    document.getElementById(
        "access-status"
    ).textContent =
        filteredParks.length +
        " greenspaces within " +
        walkingTime +
        " minutes.";

    /*document.getElementById(
        "download-access"
    ).disabled = filteredParks.length === 0;*/

    showAccessibilityAverages();

}

function createAccessParkPopup(properties, ranges) {

    const metrics = {
        //canopyscor: "Canopy score",
        veghealth: "Vegetation health",
        canopycove: "Canopy coverage",
        sp_count: "Species count",
        mean_conne: "Mean connectivity"
    };

    return createScorePopup(
        properties,
        ranges,
        metrics,
        "Unnamed park"
    );
}

function highlightAccessibleParks(selectedIds) {

    const ids = new Set(selectedIds);

    console.log("Highlighting accessible parks with IDs:", Array.from(ids));

    parksLayer.eachLayer(function (layer) {

        console.log("Feature:", layer.feature);
        console.log("Properties:", layer.feature.properties);
        console.log("Property names:", Object.keys(layer.feature.properties)); 

        const id = layer.feature.properties.id;

        console.log("Checking feature with ID:", id);

        if (ids.has(id)) {

           

            layer.setStyle({
                color: "#166534",
                fillColor: "#22c55e",
                opacity: 1,
                fillOpacity: 0.65,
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

}

function showAccessibilityAverages() {

    const panel = document.getElementById(
        "access-averages"
    );

    panel.innerHTML = "";
    panel.hidden = false;

    const averages = calculateWeightedMeans(
        filteredParks,
        Object.keys(ACCESS_METRICS),
        walkingTime
    );

    const heading = document.createElement("h3");

    heading.textContent = "Ecological scores";

    panel.appendChild(heading);

    if (filteredParks.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No accessible greenspaces at this walking time.";

        panel.appendChild(message);

        return;

    }

    for (const key in ACCESS_METRICS) {

        const value = averages[key];

        const min = parkScoreRanges?.[key]?.min;
        const max = parkScoreRanges?.[key]?.max;

        const scoreContainer = document.createElement("div");

        if (value === null) {

            scoreContainer.textContent =
                ACCESS_METRICS[key] + ": No data";

        } else {

            scoreContainer.innerHTML = createScoreBar(
                ACCESS_METRICS[key],
                value,
                min,
                max
            );

        }

        panel.appendChild(scoreContainer);

    }

}

function clearAccessibility() {

    selectedNeighbourhood = null;

    accessibleParks = [];
    filteredParks = [];
    accessColumns = {};

    highlightFeatures(
        neighbourhoodsLayer,
        "datazone",
        []
    );

    parksLayer.eachLayer(function (layer) {

        parksLayer.resetStyle(layer);

    });

    const panel = document.getElementById(
        "access-averages"
    );

    panel.innerHTML = "";
    panel.hidden = true;

    renderTable("access-table", {}, []);

    /*document.getElementById(
        "download-access"
    ).disabled = true;*/

    document.getElementById(
        "access-status"
    ).textContent = "Enter a postcode.";

}

async function initialiseAccessPage() {

    initialiseMap();

    await loadParks(createAccessParkPopup);

    await loadNeighbourhoods();

    loadBoundary();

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

    document.getElementById(
        "clear-access"
    ).addEventListener("click", clearAccessibility);

    /*document.getElementById(
        "download-access"
    ).addEventListener("click", function () {

        downloadCSV(
            accessColumns,
            filteredParks,
            "nearby_greenspaces_" +
            walkingTime +
            "min.csv"
        );

    });*/

    initialisePostcodes();

}


initialiseAccessPage().catch(console.error);