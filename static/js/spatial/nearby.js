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

        await loadAccessibleAccessPoints(selectedNeighbourhood);

        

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

    showAccessibleAccessPoints(walkingTime);
    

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

    document.getElementById(
        "download-access"
    ).disabled = filteredParks.length === 0;

    

}

function clearAccessPoints() {

    if (accessPointsLayer) {

        appMap.removeLayer(accessPointsLayer);

        accessPointsLayer = null;

    }

    accessPointsData = null;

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



function clearAccessibility() {

    selectedNeighbourhood = null;

    accessibleParks = [];
    filteredParks = [];
    accessColumns = {};

    clearAccessPoints();



    parksLayer.eachLayer(function (layer) {

        parksLayer.resetStyle(layer);

    });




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