let parksLayer = null;
let neighbourhoodsLayer = null;
let boundaryLayer = null;

let parkScoreRanges = {};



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

				layer.bindTooltip(label, {
					direction: "center",
					permanent: false
				});

			}

		}).addTo(appMap);

    } catch (err) {
        console.error("Error loading parks:", err);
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
                color: "#4575b4",
                weight: 2,
                fillColor: "#91bfdb",
                fillOpacity: 0.1,
                dashArray: "5, 5"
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

    } catch (err) {

        console.error("Error loading neighbourhoods:", err);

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

function highlightFeatures(geojsonLayer, idColumn, selectedIds) {

    const ids = new Set(selectedIds);

    geojsonLayer.eachLayer(function (layer) {

        const id = layer.feature.properties[idColumn];

        if (ids.has(id)) {

            layer.setStyle({

                color: "#15803d",
                fillColor: "#22c55e",
                fillOpacity: 0.4,
                weight: 3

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