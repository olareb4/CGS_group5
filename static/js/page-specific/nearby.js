let selectedNeighbourhood = null;

let accessibleParks = [];
let filteredParks = [];
let accessColumns = {};

let walkingTime = 15; //this is our default

let selectedPostcode = null;


//this is for the  html table - how many decimal places
const ACCESS_PRECISION = {

    walking_minutes: 1,

    area_m2: 0,

    veg_health_rank: 0,

    canopycove: 2,

    species_rank: 0,

    connectivity_rank: 0,

    area_rank: 0

};

//post request with postcodes to our neighbourhood-postcode matrix, to return releavant datazone/neighbourhood
async function getPostcodeNeighbourhood(postcode) {
    
    //console.log("Postcode being sent to server:", postcode);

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

    if (!response.ok) {

        throw new Error(data.error);

    }
    //the associated Datazone ID is returned
    return data.datazone;

}
   
//this function takes the datazone, and queries all the parks and their distances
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

    accessColumns = {
    name: "Greenspace",
    walking_minutes: "Walking time (min)",
    area_rank: "Area rank",
    veg_health_rank: "Vegetation health rank",
    canopycove: "Canopy coverage (%)",
    species_rank: "Species count rank",
    connecti_rank: "Connectivity rank"
    };
    
}


//when we find a valid postode... this funciton sets off the previous functions e.g. get neighbourhood
window.onPostcodeFound = async function (pc) {

    clearAccessibility();

    selectedPostcode = pc.postcode;

    document.getElementById(
        "access-status"
    ).textContent = "Finding accessible greenspaces...";

    try {

        selectedNeighbourhood =
            await getPostcodeNeighbourhood(pc.postcode);

        /*console.log(
            "Selected neighbourhood:",
            selectedNeighbourhood
        );*/

        await getAccessibleParks(selectedNeighbourhood);

        updateAccessibility();

        //we zoom to where our postcode is located, at zoom level 14
        appMap.flyTo([pc.lat, pc.lon], 14);

    } catch (error) {

        console.error(error);

        document.getElementById(
            "access-status"
        ).textContent = error.message;

    }

};

//resets results when postcode is cleared
window.onPostcodeCleared = function () {
    clearAccessibility();
};

//displayed the updated accessible greenspaces
function updateAccessibility() {

    if (!selectedNeighbourhood) return;

    //here we filter the greenspaces that are below are selected walking time
    filteredParks = accessibleParks.filter(function (park) {

        return park.walking_minutes !== null &&
               park.walking_minutes <= walkingTime;

    });

    //and based on that we return our greenspace IDs (UGS_ID)
    const selectedParkIds = filteredParks.map(function (park) {

        return park.ugs_id;
    });

    //then we display our selected/highlighteed parks, and the associated access points
    const displayedParkIds =
        highlightAccessibleParks(selectedParkIds);


    loadAccessibleAccessPoints(displayedParkIds)
        .catch(console.error);

    //update table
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

        },
        ACCESS_PRECISION
    );

    //update status

    document.getElementById(
        "access-status"
    ).textContent =
        filteredParks.length +
        " greenspaces within " +
        walkingTime +
        " minutes.";

        //NOTE - 20261215 decided not to have CSV table in community page, but won't be removed in case minds are changed
    //update download button

    /*document.getElementById(
        "download-access"
    ).disabled = filteredParks.length === 0;*/

}



function createAccessParkPopup(properties, ranges) {
    //these are our popup metrics to be displayed
    const metrics = {

        veg_health_rank: "Vegetation health rank",
        canopycove: "Canopy coverage (%)",
        sp_count_rank: "Species count rank",
        connectivity_rank: "Connectivity rank",
        area_rank: "Greenspace area rank"

    };
    //passed to popup
    const popup = createScorePopup(
        properties,
        ranges,
        metrics,
        "Unnamed park"
    );

     // Display the park area

    const area = document.createElement("p");

    area.className = "park-area";

    area.textContent = properties.area == null
        ? "Area: No data"
        : "Area: " + (Number(properties.area) ).toFixed(0) + " m2";

    const heading = popup.querySelector("h3");

    heading.after(area);

    return popup;

}


//this resuts the accessibility/greenspace results by clearing everything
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

    /*document.getElementById(
        "download-access"
    ).disabled = true;*/

    document.getElementById(
        "access-status"
    ).textContent = "Enter a postcode.";

}

async function initialiseAccessPage() {

    initialiseMap();

    //load them simultaneously
    await Promise.all([
        loadParks(createAccessParkPopup),
        loadBoundary()
    ]);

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

    /*document.getElementById("download-access")
    .addEventListener("click", function () {

        downloadCSV(
            accessColumns,
            filteredParks,
            `${selectedPostcode}_accessible_parks_${walkingTime}min.csv`
        );

    });*/

    initialisePostcodes();


}

initialiseAccessPage().catch(console.error);