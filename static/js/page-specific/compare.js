
let currentColumns = {};
let currentRows = [];

initialiseComparePage();




//decimal places for the csv
const COMPARE_PRECISION = {
    simd_: 0,
    meanveghe: 3,
    meancanpy: 2,
    meanconnct: 3,
    meanspcou: 1,
    meanarea:2
};

async function queryNeighbourhoods(selection) {

    // Inspect the drawn geometries

    console.log("Drawn selection:", selection);


    // Identify intersecting neighbourhoods in the browser

    const selectedIds = getSelectedFeatureIds(
        selection,
        neighbourhoodsLayer,
        "datazone"
    );


    // Debugging: inspect the selected IDs

    console.log("Selected IDs:", selectedIds);

    console.log("Request body:", JSON.stringify({
        ids: selectedIds
    }));


    // Highlight selected neighbourhoods

    setNeighbourhoodSelection(selectedIds);


    // Avoid querying Oracle if nothing is selected

    if (selectedIds.length === 0) {

        renderTable("selection-table", {}, []);

        document.getElementById("selection-status").textContent =
            "No neighbourhoods selected.";

        return;

    }


    // Query Oracle

    document.getElementById("selection-status").textContent =
        "Querying Oracle...";

    const response = await fetch(

        "../cgi-bin/get_neighbourhood_selection.py",

        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                ids: selectedIds
            })
        }

    );


    // Check for server errors before parsing JSON

    if (!response.ok) {

        console.error("Server response:", await response.text());

        throw new Error("Database query failed: " + response.status);

    }


    // Read Oracle results

    const data = await response.json();

    currentColumns = data.columns;

    currentRows = data.rows;

    document.getElementById("download-selection").disabled =
        currentRows.length === 0;

    console.log("Oracle response:", data);


    // Generate the table

    renderTable(

        "selection-table",

        data.columns,

        data.rows,

        function (row) {

            // Restore the original selection colours

            focusNeighbourhood(row.datazone);
            // Highlight the clicked neighbourhood
 

        }

        ,COMPARE_PRECISION

    );


    // Update the status

    document.getElementById("selection-status").textContent =
        data.rows.length + " neighbourhoods selected.";

}

function focusFeature(geojsonLayer, idColumn, selectedId) {

    geojsonLayer.eachLayer(function (layer) {

        const id = layer.feature.properties[idColumn];

        if (id === selectedId) {

            layer.setStyle({

                color: "#d97706",
                fillColor: "#fbbf24",
                fillOpacity: 0.6,
                weight: 4

            });

            layer.bringToFront();

        }

    });

}

async function initialiseComparePage() {

    initialiseMap();





    const welcomeModal = new bootstrap.Modal(
    document.getElementById("compareWelcome")
     );

    setTimeout(function () {
        welcomeModal.show();
    }, 2500);

    // Load spatial layers simultaneously
    await Promise.all([
        loadParks(createAccessParkPopup),
        loadNeighbourhoods(),
        loadBoundary()
    ]);

    initialiseNeighbourhoodSymbology();


    initialiseSelection(queryNeighbourhoods);


    // Clear results when the selection changes

    appMap.on("selection:changed", function () {

        currentColumns = {};

        currentRows = [];

        document.getElementById("download-selection").disabled = true;

        setNeighbourhoodSelection([]);

        renderTable(
            "selection-table",
            {},
            []
        );

    });

    document.getElementById("download-selection")
    .addEventListener("click", function () {

        downloadCSV(
            currentColumns,
            currentRows,
            "selected_neighbourhoods.csv"
        );

    });

}