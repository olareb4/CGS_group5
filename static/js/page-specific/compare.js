let currentColumns = {};
let currentRows = [];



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

    //identify intersecting neighbourhoods in the browser - using function from seelction.js
    const selectedIds = getSelectedFeatureIds(
        selection,
        neighbourhoodsLayer,
        "datazone"
    );

    //highlight selected neighbourhoods
    setNeighbourhoodSelection(selectedIds);

    //empty table if nothing selected
    if (selectedIds.length === 0) {

        renderTable("selection-table", {}, []);

        document.getElementById("selection-status").textContent =
            "No neighbourhoods selected.";

        return;

    }


    //query oracle db via python using these selections
    document.getElementById("selection-status").textContent =
        "Querying Oracle...";

    const response = await fetch(

        "../cgi-bin/get_neighbourhood_selection.py",

        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({ //here we are sending multiple ids
                ids: selectedIds
            })
        }

    );


    //error checking
    if (!response.ok) {

        console.error("Server response:", await response.text());

        throw new Error("Database query failed: " + response.status);

    }


    //read results from database
    const data = await response.json();

    currentColumns = data.columns;

    currentRows = data.rows;

    //enable download button if there are any results (not 0)
    document.getElementById("download-selection").disabled =
        currentRows.length === 0;

    console.log("Oracle response:", data);


    //generate  table from results
    renderTable(

        "selection-table",

        data.columns,

        data.rows,

        function (row) {

            focusNeighbourhood(row.datazone);

        }

        ,COMPARE_PRECISION

    );


    //update status for our selection text

    document.getElementById("selection-status").textContent =
        data.rows.length + " neighbourhoods selected.";

}


async function initialiseComparePage() {

    initialiseMap();

    //welcome splash
    const welcomeModal = new bootstrap.Modal(
    document.getElementById("compareWelcome")
     );

    setTimeout(function () {
        welcomeModal.show();
    }, 2500);

    //load spatial layers simultaneously
    await Promise.all([
        loadParks(createAccessParkPopup),
        loadNeighbourhoods(),
        loadBoundary()
    ]);


    initialiseNeighbourhoodSymbology();

    //we 'prime' the selection tools
    initialiseSelection(queryNeighbourhoods);


    //clear results when the selection changes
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

initialiseComparePage().catch(console.error);