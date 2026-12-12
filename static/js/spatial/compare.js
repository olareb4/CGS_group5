
let currentColumns = {};
let currentRows = [];

initialiseComparePage();
loadParks();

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

    highlightFeatures(
        neighbourhoodsLayer,
        "datazone",
        selectedIds
    );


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

            highlightFeatures(
                neighbourhoodsLayer,
                "datazone",
                selectedIds
            );

            // Highlight the clicked neighbourhood

            focusFeature(
                neighbourhoodsLayer,
                "datazone",
                row.datazone
            );

        }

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

    await loadNeighbourhoods();

    if (!neighbourhoodsLayer) {
        throw new Error("Neighbourhood layer unavailable");
    }

    loadBoundary();

   

    initialiseSelection(queryNeighbourhoods);


    // Clear results when the selection changes

    appMap.on("selection:changed", function () {

        currentColumns = {};

        currentRows = [];

        document.getElementById("download-selection").disabled = true;

        highlightFeatures(
            neighbourhoodsLayer,
            "datazone",
            []
        );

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
