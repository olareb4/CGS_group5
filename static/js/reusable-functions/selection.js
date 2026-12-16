let selectionMode = false;
let isDrawing = false;
let selectionBusy = false;

let drawnAreas = null;
let previewLine = null;

let drawingCoordinates = [];
let lastPoint = null;
let activePointer = null;

//this functin sets up our variables to read 'event's i.e. the user moving their mouse when drawing
function initialiseSelection(queryFunction) {

    //we firstly create an empty feature group on leaflet
    drawnAreas = L.featureGroup().addTo(appMap);

    const container = appMap.getContainer();

    //these are the user events - user clicking mouse, moving it, releasing it, or leaving page
    container.addEventListener("pointerdown", startDrawing);
    container.addEventListener("pointermove", continueDrawing);
    container.addEventListener("pointerup", finishDrawing);
    container.addEventListener("pointercancel", cancelDrawing);

    //start drawing button
    document.getElementById("start-selection")
        .addEventListener("click", startSelection);

    //finish drawing button -after user clicks finish, the drawings are converted to geojson
    document.getElementById("finish-selection")
        .addEventListener("click", async function () {

            if (isDrawing || selectionBusy ||
                drawnAreas.getLayers().length === 0) {
                return;
            }

            stopSelection();

            selectionBusy = true;
            updateSelectionStatus();

            try {
                //drawn areas converted to geojson
                const selection = drawnAreas.toGeoJSON();

                await queryFunction(selection);

            } catch (err) {

                console.error("Selection failed:", err);

                document.getElementById("selection-status")
                    .textContent = "Unable to query selection.";

            } finally {

                selectionBusy = false;
                updateSelectionButtons();

            }

        });

    document.getElementById("undo-selection")
        .addEventListener("click", undoLastArea);

    document.getElementById("clear-selection")
        .addEventListener("click", clearSelection);

    updateSelectionStatus();

}


function startSelection() {

    selectionMode = true;
    //we disable moving around the map and other mouse interactions
    appMap.dragging.disable();
    appMap.doubleClickZoom.disable();
    appMap.scrollWheelZoom.disable();

    //change mouse pointer to look like selection
    appMap.getContainer().classList.add("selection-mode");

    updateSelectionStatus();

}


function stopSelection() {

    selectionMode = false;

    cancelDrawing();

    //restore map properties
    appMap.dragging.enable();
    appMap.doubleClickZoom.enable();
    appMap.scrollWheelZoom.enable();

    appMap.getContainer().classList.remove("selection-mode");

}

//these below functions handle oour drawing
function startDrawing(event) {

    //check if you can draw
    if (!selectionMode || isDrawing || event.button !== 0) {
        return;
    }

    // ignore clicks on map controls
    if (event.target.closest(".leaflet-control")) {
        return;
    }

    event.preventDefault();

    isDrawing = true;

    activePointer = event.pointerId;

    appMap.getContainer().setPointerCapture(activePointer);

    drawingCoordinates = [];

    //mouse point captured in terms of screen position in pixels
    lastPoint = appMap.mouseEventToContainerPoint(event);

    //geographical positiion
    const latlng = appMap.mouseEventToLatLng(event);

    drawingCoordinates.push(latlng);

    //this is our orange drawing line
    previewLine = L.polyline(drawingCoordinates, {

        color: "#df7b0a",
        weight: 3,
        interactive: false

    }).addTo(appMap);

    updateSelectionButtons();

}

//this function runs during drawing mode
function continueDrawing(event) {

    if (!isDrawing || event.pointerId !== activePointer) {
        return;
    }

    const point = appMap.mouseEventToContainerPoint(event);

    //only record a point every 5 pixels - otherwise we would have too many points on screen!
    if (point.distanceTo(lastPoint) < 5) {
        return;
    }

    lastPoint = point;

    const latlng = appMap.mouseEventToLatLng(event);

    //existing layer is updated
    drawingCoordinates.push(latlng);

    previewLine.setLatLngs(drawingCoordinates);

}

//when mouse is released
function finishDrawing(event) {

    if (!isDrawing || event.pointerId !== activePointer) {
        return;
    }

    const coordinates = drawingCoordinates.slice();

    cancelDrawing();

    let selection;

     if (coordinates.length === 1) { //this allows for single clicking

        selection = L.circleMarker(coordinates[0], {
            radius: 5,
            color: "#d4770c",
            fillColor: "#f7bd2b",
            fillOpacity: 1,
            weight: 2,
            interactive: false
        });
    }

     //click and drag creates polygon
    else if (coordinates.length >= 3) {

        selection = L.polygon(coordinates, {
            color: "#d97706",
            fillColor: "#fbbf24",
            fillOpacity: 0.2,
            weight: 2,
            interactive: false
        });
    }

    //incomplete polygon
    else {

        updateSelectionStatus();
        return;

    }
    //once finished, we add the drawing to completed sections
    drawnAreas.addLayer(selection);

    //fire the selection
    appMap.fire("selection:changed");

    updateSelectionStatus();
}

//used at end of drawing to clean up
function cancelDrawing() {

    isDrawing = false;

    if (previewLine) {
        appMap.removeLayer(previewLine);
        previewLine = null;
    }

    const container = appMap.getContainer();

    if (activePointer !== null &&
        container.hasPointerCapture(activePointer)) {

        container.releasePointerCapture(activePointer);

    }

    activePointer = null;
    drawingCoordinates = [];
    lastPoint = null;

    updateSelectionButtons();

}


function undoLastArea() {

    const layers = drawnAreas.getLayers();

    if (layers.length > 0) {
        //we remove the last layer
        drawnAreas.removeLayer(layers[layers.length - 1]);

    }

    appMap.fire("selection:changed");
    updateSelectionStatus();

}

//remove all selections
function clearSelection() {
    cancelDrawing();

    //we set drawn areas to be 0
    drawnAreas.clearLayers();
    appMap.fire("selection:changed");
    updateSelectionStatus();

}

//controls whether select buttons are enabled/disabled
function updateSelectionButtons() {

    //counts how many have been completed, then sets the buttons accordingly
    const count = drawnAreas.getLayers().length;

    document.getElementById("start-selection").disabled =
        selectionMode || selectionBusy;

    document.getElementById("finish-selection").disabled =
        !selectionMode || count === 0 ||
        isDrawing || selectionBusy;

    document.getElementById("undo-selection").disabled =
        count === 0 || isDrawing || selectionBusy;

    document.getElementById("clear-selection").disabled =
        selectionBusy;
}


//these below functions set up our selection

//this function sends ids for symbology as selection
function setNeighbourhoodSelection(ids) {

    selectedNeighbourhoodIds = new Set(
        ids.map(id => String(id))
    );

    focusedNeighbourhoodId = null;
    updateNeighbourhoodSymbology();
}

//this function calculates which geographical features intersect our user's drawn selection areas
function getSelectedFeatureIds(
    selection,
    geojsonLayer,
    idColumn
    ) {

    const selectedIds = new Set();

    geojsonLayer.eachLayer(function (layer) {

        const feature = layer.feature;

        for (const area of selection.features) {


            //this function uses the Turf library to check how we intersect with an area
            if (turf.booleanIntersects(feature, area)) {

                selectedIds.add(
                    feature.properties[idColumn]
                );

                break;

            }

        }

    });

    return Array.from(selectedIds);

}

function updateSelectionStatus() {

    const count = drawnAreas.getLayers().length;

    document.getElementById("selection-status").textContent =
        count + " selections drawn.";

    updateSelectionButtons();

}

