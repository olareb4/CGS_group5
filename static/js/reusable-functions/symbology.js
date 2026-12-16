let neighbourhoodMetric = "default";

let selectedNeighbourhoodIds = new Set();

let focusedNeighbourhoodId = null;


//these are our colour ramps 
const GREEN_RAMP = [
    "#f2e5ff",
    "#c9a8e3",
    "#9970bc",
    "#704296",
    "#48206e"
];

const SIMD_RAMP = [
    "#eff3ff",
    "#bdd7e7",
    "#6baed6",
    "#3182bd",
    "#08519c"
];

let thematicRanges = {};

//this generates a range for symbology
function getNeighbourhoodRange(metric) {

    let min = Infinity;
    let max = -Infinity;

    neighbourhoodsLayer.eachLayer(function (layer) {

        const value = layer.feature.properties[metric];

        if (value == null || value === "") return;

        const number = Number(value);

        if (!Number.isFinite(number)) return;

        min = Math.min(min, number);
        max = Math.max(max, number);

    });

    if (min === Infinity) return null;

    return { min: min, max: max };
}

function getNeighbourhoodColour(value, range, ramp) {

    if (
        value == null ||
        value === "" ||
        !Number.isFinite(Number(value)) ||
        !range
    ) {
        return "#d1d5db";
    }

    const proportion = range.max === range.min
        ? 0.5
        : (Number(value) - range.min) /
          (range.max - range.min);

    const index = Math.max(
        0,
        Math.min(
            ramp.length - 1,
            Math.floor(proportion * ramp.length)
        )
    );

    return ramp[index];
}


function updateNeighbourhoodSymbology() {

    const metric = neighbourhoodMetric;

    const ramp = metric === "simd_"
        ? SIMD_RAMP
        : GREEN_RAMP;

    const range = thematicRanges[metric];

    neighbourhoodsLayer.eachLayer(function (layer) {

        const properties = layer.feature.properties;

        const id = String(properties.datazone);

        // Restore default styling

        neighbourhoodsLayer.resetStyle(layer);

        // Apply thematic styling

        if (metric !== "default") {

            layer.setStyle({

                color: "#ffffff",
                weight: 1,
                dashArray: null,
                opacity: 1,

                fillColor: getNeighbourhoodColour(
                    properties[metric],
                    range,
                    ramp
                ),

                fillOpacity: 0.65

            });
        }

        // Selected neighbourhoods

        if (selectedNeighbourhoodIds.has(id)) {

            layer.setStyle({
                color: "#d4a017",
                fillColor: "#ffdf00",
                fillOpacity: 0.65,
                weight: 2,
                dashArray: null
            });

            layer.bringToFront();
        }

        // Neighbourhood selected from the table

        if (id === focusedNeighbourhoodId) {

            layer.setStyle({
                color: "#d4a017",
                fillColor: "#ffdf00",
                fillOpacity: 0.8,
                weight: 4
            });

            layer.bringToFront();
        }

    });

    updateNeighbourhoodLegend();
}

function focusNeighbourhood(id) {

    focusedNeighbourhoodId = String(id);

    updateNeighbourhoodSymbology();

}

function setNeighbourhoodSelection(ids) {

    selectedNeighbourhoodIds = new Set(
        ids.map(id => String(id))
    );

    focusedNeighbourhoodId = null;

    updateNeighbourhoodSymbology();

}


function updateNeighbourhoodLegend() {

    const legend = document.getElementById(
        "neighbourhood-legend"
    );

    legend.innerHTML = "";

    const metric = neighbourhoodMetric;

    const range = thematicRanges[metric];

    if (metric === "default" || !range) {

        legend.hidden = true;
        return;
    }

    legend.hidden = false;

    const ramp = metric === "simd_"
        ? SIMD_RAMP
        : GREEN_RAMP;

    const colours = document.createElement("div");

    colours.className = "neighbourhood-ramp";

    for (const colour of ramp) {

        const swatch = document.createElement("div");

        swatch.style.backgroundColor = colour;
        swatch.style.flex = "1";

        colours.appendChild(swatch);
    }

    legend.appendChild(colours);

    const labels = document.createElement("div");

    labels.className = "neighbourhood-range";

    labels.innerHTML = `
        <span>${range.min.toFixed(2)}</span>
        <span>${range.max.toFixed(2)}</span>
    `;

    legend.appendChild(labels);

    const missing = document.createElement("p");

    missing.className = "neighbourhood-range";
    missing.textContent = "Grey: No data";

    legend.appendChild(missing);
}

function initialiseNeighbourhoodSymbology() {

    const dropdown = document.getElementById(
        "neighbourhood-metric"
    );

    for (const option of dropdown.options) {

        if (option.value !== "default") {

            thematicRanges[option.value] =
                getNeighbourhoodRange(option.value);
        }
    }

    dropdown.addEventListener("change", function () {

        neighbourhoodMetric = this.value;

        updateNeighbourhoodSymbology();
    });

    neighbourhoodMetric = dropdown.value;

    updateNeighbourhoodSymbology();
}