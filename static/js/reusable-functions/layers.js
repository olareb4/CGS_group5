//these are all the layers we show on the map
let parksLayer = null;
let neighbourhoodsLayer = null;
let boundaryLayer = null;
let accessPointsData = null;


let parkScoreRanges = {};

let accessPointsLayer = L.featureGroup();


//for the map layer controller -we give the layer a name
function registerMapLayer(layer, name) {

    if (layerControl) {

        layerControl.addOverlay(layer, name);
    }
}

//here we add the Parks Layer
async function loadParks(popupFunction = null) {
    


    try {
        //here we fetch the results of our get_parks.py which queried the SQL database
        const response = await fetch("../cgi-bin/get_parks.py");

        
        if (!response.ok) {
            throw new Error("Failed to load parks");
        }

        const data = await response.json();

        parkScoreRanges = data.score_ranges;
		
		//park symbology
        parksLayer = L.geoJSON(data, {

			style: {
				color: "#216e39",
				fillColor: "#74c476",
				weight: 1.5,
				fillOpacity: 0.5
			},

            //popup function using score ranges- for ecological scores
			onEachFeature: function (feature, layer) {

                 if (popupFunction) {

                    layer.bindPopup(() => {

                        return popupFunction(
                            feature.properties,
                            data.score_ranges
                        );

                    }, {
                        minWidth: 260,
                        maxWidth: 340,
                        className: "park-score-popup"
                    });

                }


                //this is for the label
				const label = document.createElement("span");
                label.textContent = feature.properties.name;

                layer.bindTooltip(label, {
                    direction: "center",
                    permanent: false
                });

			}

		}).addTo(appMap);

        //we register for the layout controller
        registerMapLayer(
            parksLayer,
            "Greenspaces"
            
        );

    } catch (err) {
        console.error("Error loading parks:", err);
    }
}


//this function gets our neighbourhoods
async function loadNeighbourhoods(
    popupFunction = null,
    clickFunction = null
    ) {

    try {

        const response = await fetch(
            "../cgi-bin/get_neighbourhoods.py"
        );

        if (!response.ok) {
            throw new Error("Failed to load neighbourhoods");
        }

        const data = await response.json();

        neighbourhoodsLayer = L.geoJSON(data, {

            style: {
                color: "#060541",
                weight: 0.75,
                fillColor: "#91bfdb",
                fillOpacity: 0.1,
                dashArray: null //"5, 5"
            },

            onEachFeature: function (feature, layer) {

                if (clickFunction) {

                    layer.on("click", function () {

                        clickFunction(feature, layer);

                    });

                }

                if (popupFunction) {

                    layer.bindPopup(() => {

                        return popupFunction(
                            feature.properties,
                            data.score_ranges
                        );

                    }, {
                        minWidth: 260,
                        maxWidth: 340,
                        className: "park-score-popup"
                    });

                }

                const label = document.createElement("span");
                label.textContent = feature.properties.name;

                layer.bindTooltip(label, {
                    direction: "center",
                    permanent: false
                });
            }

        }).addTo(appMap);
        registerMapLayer(neighbourhoodsLayer, "Neighbourhoods");
        neighbourhoodsLayer.bringToBack();


    } catch (err) {

        console.error("Error loading neighbourhoods:", err);

    }
}

//this function gets our boundary
async function loadBoundary() {

    try {

        const response = await fetch(
            "../cgi-bin/get_edi_boundary.py"
        );

        if (!response.ok) {
            throw new Error("Failed to load boundary");
        }

        const data = await response.json();

        boundaryLayer = L.geoJSON(data, {

            style: {
                color: "#8a0101",
                weight: 2,
                //dashArray: "6, 4",
                fill: false
            },

            interactive: false

        }).addTo(appMap);

    } catch (err) {

        console.error("Error loading boundary:", err);

    }
}
function displayAccessPoints(data) {

    accessPointsLayer.clearLayers();

    const points = L.geoJSON(data, {

        pointToLayer: function (feature, latlng) {

            return L.circleMarker(latlng, {
                radius: 3,
                color: "#050101",
                fillColor: "#fafafa",
                weight: 0.75,
                opacity: 1,
                fillOpacity: 1
            });

        }

    });

    //our access points layer is linked to our parks layer, so we put it in the parks function
    accessPointsLayer.addLayer(points);

    if (!appMap.hasLayer(accessPointsLayer)) {

        accessPointsLayer.addTo(appMap);

    }

    //always in front - as first layer
    accessPointsLayer.bringToFront();

}

let accessPointRequest = 0;

async function loadAccessibleAccessPoints(selectedIds) {

    const requestId = ++accessPointRequest;

    if (accessPointsLayer) {

        accessPointsLayer.clearLayers();

    }

    if (selectedIds.length === 0) {

        return;

    }

    //unlike the previous layers, this layer sends a POST request, 
    // since we are sending to Python the ids of all the greenspaces 
    // we have selected/showing on the screen, and then 
    // these IDs are used to query and return access points from python
    const response = await fetch(
        "../cgi-bin/get_accessible_access_points.py",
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

    const data = await response.json();

    if (!response.ok) {

        throw new Error(data.error);

    }

    if (requestId !== accessPointRequest) {

        return;

    }

    displayAccessPoints(data);


}

//here we clear access points
function resetAccessPoints() {

    accessPointRequest++;

    accessPointsLayer.clearLayers();

}

//this function highlights features as selected in from our tables on the html page
function highlightFeatures(geojsonLayer, idColumn, selectedIds) {

    const ids = new Set(selectedIds);

    geojsonLayer.eachLayer(function (layer) {

        const id = layer.feature.properties[idColumn];

        if (ids.has(id)) {

            //this is our selection colour
            layer.setStyle({

                color: "#ada316",
                fillColor: "#ffd900",
                fillOpacity: 0.4,
                weight: 2

            });

        } else {

            geojsonLayer.resetStyle(layer);

        }

    });

}


//as above - we zoom to the feature if clicked on the table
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

            appMap.flyToBounds(layer.getBounds(), {
                padding: [30, 30],
                maxZoom: 15
            });

            layer.bringToFront();

        }

    });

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