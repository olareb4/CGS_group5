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

function createNeighbourhoodPopup(properties, ranges) {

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


initialiseMap();


loadNeighbourhoods(createNeighbourhoodPopup);
loadBoundary();


initialisePostcodes();
loadParks(createAccessParkPopup);
