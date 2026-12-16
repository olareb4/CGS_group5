let selectedNeighbourhood = null;

let accessibleParks = [];
let filteredParks = [];
let accessColumns = {};

let walkingTime = 15; //this is our default

let selectedPostcode = null;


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
    
    delete accessColumns.ugs_id; //because we dont want to show ID in the table

    
}

window.onPostcodeFound = async function (pc) {

    clearAccessibility();

    selectedPostcode = pc.postcode;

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

    const selectedParkIds = filteredParks.map(function (park) {

        return park.ugs_id;

    });

    const displayedParkIds =
        highlightAccessibleParks(selectedParkIds);

    console.log("Matrix park IDs:", selectedParkIds);
    console.log("Map park IDs:", displayedParkIds);

    console.log("Number of matrix parks:", selectedParkIds.length);
    console.log("Number of displayed parks:", displayedParkIds.length);

    loadAccessibleAccessPoints(displayedParkIds)
        .catch(console.error);

    // Update table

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
    );

    // Update status

    document.getElementById(
        "access-status"
    ).textContent =
        filteredParks.length +
        " greenspaces within " +
        walkingTime +
        " minutes.";

    // Update download button

    document.getElementById(
        "download-access"
    ).disabled = filteredParks.length === 0;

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

    const ids = new Set(
        selectedIds.map(id => String(id).trim())
    );

    const displayedParkIds = new Set();

    parksLayer.eachLayer(function (layer) {

        const id = String(
            layer.feature.properties.id
        ).trim();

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

            layer.setStyle({
                opacity: 0,
                fillOpacity: 0
            });

        }

    });

    parksLayer.bringToFront();

    return Array.from(displayedParkIds);

}



function clearAccessibility() {

    selectedNeighbourhood = null;
    selectedPostcode = null;

    accessibleParks = [];
    filteredParks = [];
    accessColumns = {};

    parksLayer.eachLayer(function (layer) {

        parksLayer.resetStyle(layer);

    });

    resetAccessPoints();

    renderTable("access-table", {}, []);

    document.getElementById(
        "download-access"
    ).disabled = true;

    document.getElementById(
        "access-status"
    ).textContent = "Enter a postcode.";

}

async function initialiseAccessPage() {

    initialiseMap();

    await loadParks(createAccessParkPopup);

    //await loadAccessPoints();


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

    document.getElementById("download-access")
    .addEventListener("click", function () {

        downloadCSV(
            accessColumns,
            filteredParks,
            `${selectedPostcode}_accessible_parks_${walkingTime}min.csv`
        );

    });

    initialisePostcodes();


}

initialiseAccessPage().catch(console.error);