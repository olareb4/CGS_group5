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

    drawnAreas = L.featureGroup().addTo(appMap);

    const container = appMap.getContainer();

    container.addEventListener("pointerdown", startDrawing);
    container.addEventListener("pointermove", continueDrawing);
    container.addEventListener("pointerup", finishDrawing);
    container.addEventListener("pointercancel", cancelDrawing);

    document.getElementById("start-selection")
        .addEventListener("click", startSelection);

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

    appMap.dragging.disable();
    appMap.doubleClickZoom.disable();
    appMap.scrollWheelZoom.disable();

    appMap.getContainer().classList.add("selection-mode");

    updateSelectionStatus();

}


function stopSelection() {

    selectionMode = false;

    cancelDrawing();

    appMap.dragging.enable();
    appMap.doubleClickZoom.enable();
    appMap.scrollWheelZoom.enable();

    appMap.getContainer().classList.remove("selection-mode");

}

//these below functions handle oour drawing
function startDrawing(event) {

    if (!selectionMode || isDrawing || event.button !== 0) {
        return;
    }

    // Ignore clicks on map controls

    if (event.target.closest(".leaflet-control")) {
        return;
    }

    event.preventDefault();

    isDrawing = true;

    activePointer = event.pointerId;

    appMap.getContainer().setPointerCapture(activePointer);

    drawingCoordinates = [];

    lastPoint = appMap.mouseEventToContainerPoint(event);

    const latlng = appMap.mouseEventToLatLng(event);

    drawingCoordinates.push(latlng);

    previewLine = L.polyline(drawingCoordinates, {

        color: "#d97706",
        weight: 3,
        interactive: false

    }).addTo(appMap);

    updateSelectionButtons();

}

function continueDrawing(event) {

    if (!isDrawing || event.pointerId !== activePointer) {
        return;
    }

    const point = appMap.mouseEventToContainerPoint(event);

    // Only record a point every 5 pixels

    if (point.distanceTo(lastPoint) < 5) {
        return;
    }

    lastPoint = point;

    const latlng = appMap.mouseEventToLatLng(event);

    drawingCoordinates.push(latlng);

    previewLine.setLatLngs(drawingCoordinates);

}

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
            color: "#d97706",
            fillColor: "#fbbf24",
            fillOpacity: 1,
            weight: 2,
            interactive: false

        });

    }

     // Click and drag: create a polygon

    else if (coordinates.length >= 3) {

        selection = L.polygon(coordinates, {

            color: "#d97706",
            fillColor: "#fbbf24",
            fillOpacity: 0.2,
            weight: 2,
            interactive: false

        });

    }

    // Incomplete polygon

    else {

        updateSelectionStatus();
        return;

    }

    drawnAreas.addLayer(selection);

    appMap.fire("selection:changed");

    updateSelectionStatus();

}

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

        drawnAreas.removeLayer(layers[layers.length - 1]);

    }

    appMap.fire("selection:changed");

    updateSelectionStatus();

}


function clearSelection() {

    cancelDrawing();

    drawnAreas.clearLayers();

    appMap.fire("selection:changed");

    updateSelectionStatus();

}

function updateSelectionButtons() {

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
        count + " selctions drawn.";

    updateSelectionButtons();

}

//records slsection of neighbourhoods from the drawing - for symbology
function setNeighbourhoodSelection(ids) {
    selectedNeighbourhoodIds = new Set(
        ids.map(id => String(id))
    );
    focusedNeighbourhoodId = null;
    updateNeighbourhoodSymbology();

}
