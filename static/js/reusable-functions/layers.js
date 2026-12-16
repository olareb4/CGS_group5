let parksLayer = null;
let neighbourhoodsLayer = null;
let boundaryLayer = null;
let accessPointsLayer = null;

let allAccessPointsData = null;


let accessPointsData = null;


let parkScoreRanges = {};


//delay the label
function bindDelayedTooltip(layer, label, delay = 1000) {

    let hoverTimer = null;

    const tooltip = L.tooltip({
        direction: "center",
        permanent: false,
        interactive: false
    }).setContent(label);

    layer.on("mouseover", function (e) {

        clearTimeout(hoverTimer);

        hoverTimer = setTimeout(function () {
            tooltip.setLatLng(e.latlng);
            tooltip.addTo(appMap);
        }, delay);

    });

    layer.on("mouseout click remove", function () {

        clearTimeout(hoverTimer);
        tooltip.remove();

    });
}

//here we add the Parks Layer
async function loadParks(popupFunction = null) {
    


    try {
        const response = await fetch("../cgi-bin/get_parks.py");

        if (!response.ok) {
            throw new Error("Failed to load parks");
        }

        const data = await response.json();

        parkScoreRanges = data.score_ranges;
		
		/*updated to include score bar*/
        parksLayer = L.geoJSON(data, {

			style: {
				color: "#216e39",
				fillColor: "#74c476",
				weight: 1.5,
				fillOpacity: 0.5
			},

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

				/*const popup = createParkPopup(
					feature.properties,
					data.score_ranges
				);

				layer.bindPopup(popup, {
					minWidth: 260,
					maxWidth: 340,
					className: "park-score-popup"
				});*/

				const label = document.createElement("span");
                label.textContent = feature.properties.name;

                bindDelayedTooltip(layer, label);

			}

		}).addTo(appMap);
        registerMapLayer(
            parksLayer,
            "Greenspaces",
            '<span class="layer-symbol park-symbol"></span>'
        );

    } catch (err) {
        console.error("Error loading parks:", err);
    }
}

//for the map legend
function registerMapLayer(layer, name, symbol) {

    if (layerControl) {

        layerControl.addOverlay(
            layer,
            symbol + " " + name
        );

    }
}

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

        neighbourhoodsLayer.bringToBack();

        registerMapLayer(
            neighbourhoodsLayer,
            "Neighbourhoods",
            '<span class="layer-symbol neighbourhood-symbol"></span>'
        );

    } catch (err) {

        console.error("Error loading neighbourhoods:", err);

    }
}

async function loadAccessPoints(popupFunction = null) {

    try {

        const response = await fetch(
            "../cgi-bin/get_access_points.py"
        );

        if (!response.ok) {

            throw new Error("Failed to load access points");

        }

        const data = await response.json();

        accessPointsLayer = L.geoJSON(data, {

            pointToLayer: function (feature, latlng) {

                return L.circleMarker(latlng, {

                    radius: 5,
                    color: "#ffffff",
                    fillColor: "#2563eb",
                    weight: 1.5,
                    opacity: 1,
                    fillOpacity: 1

                });

            },

            onEachFeature: function (feature, layer) {

                if (popupFunction) {

                    layer.bindPopup(() => {

                        return popupFunction(
                            feature.properties
                        );

                    });

                }

            }

        }).addTo(appMap);

        accessPointsLayer.bringToFront();

        console.log(
            "Access points loaded:",
            data.features.length
        );

    } catch (err) {

        console.error("Error loading access points:", err);

    }

}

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

    if (accessPointsLayer) {

        appMap.removeLayer(accessPointsLayer);

    }

    accessPointsLayer = L.geoJSON(data, {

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

    }).addTo(appMap);

    accessPointsLayer.bringToFront();

}

async function loadAccessPoints() {

    try {

        const response = await fetch(
            "../cgi-bin/get_access_points.py"
        );

        if (!response.ok) {

            throw new Error("Failed to load access points");

        }

        allAccessPointsData = await response.json();

        displayAccessPoints(allAccessPointsData);

        console.log(
            "All access points loaded:",
            allAccessPointsData.features.length
        );

    } catch (error) {

        console.error(error);

    }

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

    console.log(
        "Access points displayed:",
        data.features.length
    );

}

function showAccessibleAccessPoints(walkingTime) {

    if (!accessPointsData) {

        return;

    }

    const filteredFeatures =
        accessPointsData.features.filter(function (feature) {

            return feature.properties.walking_minutes
                <= walkingTime;

        });

    displayAccessPoints({

        type: "FeatureCollection",
        features: filteredFeatures

    });

}

function resetAccessPoints() {

    accessPointRequest++;

    if (allAccessPointsData) {

        displayAccessPoints(allAccessPointsData);

    } else if (accessPointsLayer) {

        accessPointsLayer.clearLayers();

    }

}

function highlightFeatures(geojsonLayer, idColumn, selectedIds) {

    const ids = new Set(selectedIds);

    geojsonLayer.eachLayer(function (layer) {

        const id = layer.feature.properties[idColumn];

        if (ids.has(id)) {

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