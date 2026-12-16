let selectedNeighbourhood = null;
let accessibleParks = [];
let filteredParks = [];
let accessColumns = {};
let walkingTime = 5;
let accessRequest = 0;


//decimal places for the csv
const ACCESS_PRECISION = {

    walking_minutes: 2,
    area_m2: 1,
    veghealth: 3,
    canopycove: 2,
    sp_count: 0,
    mean_conne: 2,
     meanarea:2

};

//what we show on the popup
const ACCESS_METRICS = {

   
    veghealth: "Mean vegetation health",

    canopycove: "Mean canopy coverage",

    sp_count: "Mean species count",

    mean_conne: "Mean connectivity",

     area_m2: "Mean extent (m²)"

};


//populates the neighbourhood dropdown with list of neighbourhoods 
function populateNeighbourhoodDropdown() {

    const dropdown = document.getElementById(
        "neighbourhood-select"
    );

    //here we loop through a created JS Map structure and populate it with neighbourhood information
    const neighbourhoods = new Map();

    neighbourhoodsLayer.eachLayer(function (layer) {

        const properties = layer.feature.properties;
            //set removes duplicates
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

    //here we loop through and create html option for each neighbourhood
    for (const [id, name] of sortedNeighbourhoods) {

        const option = document.createElement("option");

        option.value = id;
        option.textContent = name;
        dropdown.appendChild(option);

    }

}


//selects enighbourhood after user clicks
function selectNeighbourhoodFromMap(feature, layer) {

    selectNeighbourhood(feature.properties.datazone);

}

//function to select neighbourhood
async function selectNeighbourhood(datazone) {

    if (!datazone) {

        clearAccessibility();

        return;
    }
    //we need ot keep track of requests, in case user keeps clicking
    const requestId = ++accessRequest;

    selectedNeighbourhood = datazone;

    document.getElementById(
        "neighbourhood-select"
    ).value = datazone;selected

    //clear everything before we start the query
    accessibleParks = [];
    filteredParks = [];
    accessColumns = {};

   
    renderTable("access-table", {}, []);
    highlightAccessibleParks([]);
    loadAccessibleAccessPoints([]).catch(console.error);
    hideAccessibilityAverages();

    document.getElementById(
        "download-access"
    ).disabled = true;

    //highlight selected neighbourhood
    highlightFeatures(
        neighbourhoodsLayer,
        "datazone",
        [datazone]
    );

    document.getElementById(
        "access-status"
    ).textContent = "Retrieving accessible parks...";

    //here we communicate with python to get the queried parks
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

        //console.log("Oracle response:", data);
       // console.log("Returned parks:", data.rows);
        //console.log("Number of parks:", data.rows.length);

        if (requestId !== accessRequest) {

            return;

        }

        //here we store results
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

//this updates our accessibility based on selected walking time
function updateAccessibility() {

    if (!selectedNeighbourhood) {
        return;

    }

    //filter existing db results

    filteredParks = accessibleParks.filter(function (park) {

        return park.walking_minutes !== null &&
               park.walking_minutes <= walkingTime;

    });


    //highlight accessible parks based on greenspace ugs_id
    const selectedParkIds = filteredParks.map(function (park) {
        return park.ugs_id;
    });

    const displayedParkIds =
    highlightAccessibleParks(selectedParkIds);

    console.log("Displayed park IDs:", displayedParkIds);

    console.log("Matrix park IDs:", selectedParkIds);
    console.log("Map park IDs:", displayedParkIds);

    console.log("Number of matrix parks:", selectedParkIds.length);
    console.log("Number of displayed parks:", displayedParkIds.length);


    loadAccessibleAccessPoints(displayedParkIds)
    .catch(console.error);


    //update HTML

    renderTable(

        "access-table",

        accessColumns,

        filteredParks,

        function (row) {

            highlightAccessibleParks(selectedParkIds);

            focusFeature(
                parksLayer,
                "id",
                row.ugs_id
            );

            if (accessPointsLayer) {

                accessPointsLayer.bringToFront();

            }

        }
        ,ACCESS_PRECISION

    );


    //update file name

    document.getElementById(
        "access-status"
    ).textContent =
        filteredParks.length +
        " parks within " +
        walkingTime +
        " minutes.";


    //update download button
    document.getElementById(
        "download-access"
    ).disabled = filteredParks.length === 0;

    showAccessibilityAverages();
}

//controls visibility f greenspaces
function highlightAccessibleParks(selectedIds) {

    const ids = new Set(
        selectedIds.map(id => String(id).trim())
    );

    const displayedParkIds = new Set();

    parksLayer.eachLayer(function (layer) {

        const id = String(
            layer.feature.properties.id
        ).trim();

        
            //if park has an id from our list... then we display them
        if (ids.has(id)) {

            displayedParkIds.add(id);

            layer.setStyle({
                color: "#166534",
                fillColor: "#22c55e",
                opacity: 1,
                fillOpacity: 0.65,
                weight: 2
            });

            layer.bringToFront();

        } else {
            //rather than deleting non-needed parks, we just change them to be invisible/transaprent
            layer.setStyle({
                opacity: 0,
                fillOpacity: 0
            });

        }

    });

    parksLayer.bringToFront();

    return Array.from(displayedParkIds);

}

//this function gets our weighted mean average scores
function showAccessibilityAverages() {

    if (!selectedNeighbourhood) return;

    const panel = document.getElementById("access-averages");

    //reset averages panel/clear their contents
    panel.innerHTML = "";
    panel.hidden = false;

    //using statistic from statistics.js
    const averages = calculateWeightedMeans(
    filteredParks,
    Object.keys(ACCESS_METRICS),
    walkingTime
    );

    const heading = document.createElement("h3");
    heading.textContent = "Average ecological scores";
    panel.appendChild(heading);

    const dropdown = document.getElementById("neighbourhood-select");

    const subtitle = document.createElement("p");

    subtitle.textContent =
        dropdown.options[dropdown.selectedIndex].text;

    panel.appendChild(subtitle);

    if (filteredParks.length === 0) {

        const message = document.createElement("p");

        message.textContent =
            "No accessible greenspaces at this walking time.";

        panel.appendChild(message);

        return;

    }

    // we then loop through our chosen metrics and display them
    for (const key in ACCESS_METRICS) {

        const value = averages[key];

        const min = parkScoreRanges?.[key]?.min;
        const max = parkScoreRanges?.[key]?.max;

        if (value === null) {

            const missing = document.createElement("p");

            missing.textContent =
                ACCESS_METRICS[key] + ": No data";

            panel.appendChild(missing);

        } else {

            const scoreContainer = document.createElement("div");

            scoreContainer.innerHTML = createScoreBar(
                ACCESS_METRICS[key],
                value,
                min,
                max
            );

            panel.appendChild(scoreContainer);

        }

    }

}

//this hides the averages panel if necessary
function hideAccessibilityAverages() {

    const panel = document.getElementById("access-averages");

    panel.innerHTML = "";
    panel.hidden = true;

}

//clears all accessibility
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

    resetAccessPoints();

    hideAccessibilityAverages();

    renderTable("access-table", {}, []);

    document.getElementById(
        "download-access"
    ).disabled = true;

    document.getElementById(
        "access-status"
    ).textContent = "Select a neighbourhood.";

}

async function initialiseAccessibilityPage() {

    initialiseMap();

    //we have a splash to help the layers load in the background
    const welcomeModal = new bootstrap.Modal(
        document.getElementById("accessWelcome")
        );

    setTimeout(function () {
        welcomeModal.show();
    }, 2500);

    //load spatial layers simultaneously
    await Promise.all([
        loadParks(createAccessParkPopup),
        loadNeighbourhoods(
        null,
        selectNeighbourhoodFromMap
        ),
        loadBoundary()
    ]);


    populateNeighbourhoodDropdown();


    //walking time slider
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


    //neighbourhood dropdown

    document.getElementById(
        "neighbourhood-select"
    ).addEventListener("change", function () {

        selectNeighbourhood(this.value);

    });


    //download CSV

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


}
initialiseAccessibilityPage().catch(console.error);