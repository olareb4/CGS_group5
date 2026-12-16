/*this is for the score bar*/
function createScoreBar(label, value, min, max, reverse = false) {

    if (
        value == null ||
        min == null ||
        max == null ||
        !Number.isFinite(Number(value)) ||
        !Number.isFinite(Number(min)) ||
        !Number.isFinite(Number(max))
    ) {
        return `
            <div class="score-row">
                <strong>${label}</strong>
                <span>No data</span>
            </div>
        `;
    }

    value = Number(value);
    min = Number(min);
    max = Number(max);

    // Calculate position along the bar
    let percentage = max === min
        ? 50
        : Math.max(0, Math.min(
            100,
            ((value - min) / (max - min)) * 100
        ));

    // Reverse the position for ranks
    if (reverse) {
        percentage = 100 - percentage;
    }

    // Set the endpoint labels
    const leftLabel = reverse ? max : min;
    const rightLabel = reverse ? min : max;

    // Ranks do not need decimal places
    const decimals = reverse ? 0 : 2;

    // Red = poor, yellow = middle, green = good
    const colour = "#262927";//`hsl(${percentage * 1.2}, 65%, 35%)`;

    return `
        <div class="score-row">

            <div class="score-heading">
                <span>${label}</span>

                <strong style="color: ${colour}">
                    ${value.toFixed(decimals)}
                </strong>
            </div>

            <div class="score-bar">

                <div class="score-marker"
                     style="left: ${percentage}%">
                </div>

            </div>

            <div class="score-range">
                <span>${leftLabel.toFixed(decimals)}</span>
                <span>${rightLabel.toFixed(decimals)}</span>
            </div>

        </div>
    `;
}

function createAccessParkPopup(properties, ranges) {

    const metrics = {
        veghealth: "Vegetation health",
        canopycove: "Canopy coverage (%)",
        sp_count: "Species count",
        mean_conne: "Connectivity"
    };

    const popup = createScorePopup(
        properties,
        ranges,
        metrics,
        "Greenspace"
    );

    const area = document.createElement("p");
    area.className = "park-area";

    area.textContent = properties.area == null
        ? "Area: No data"
        : "Area: " + (Number(properties.area)).toFixed(2) + " m²";

    popup.querySelector("h3").after(area);

    return popup;
}

function createParkPopup(properties, ranges) {

    const metrics = {
        canopyscor: "Canopy score",
        veghealth: "Vegetation health",
        canopycove: "Canopy coverage",
        sp_count: "Species count",
        mean_conne: "Mean connectivity",
        area_m2: "Extent"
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
        canopyscor: "Canopy score",
        veghealth: "Vegetation health",
        canopycove: "Canopy coverage",
        sp_count: "Species count",
        mean_conne: "Mean connectivity"
    };

    const popup = createScorePopup(
        properties,
        ranges,
        metrics,
        "Unnamed neighbourhood"
    );

    // Add SIMD information
    const simdHeading = document.createElement("p");
    simdHeading.className = "park-subtitle";
    simdHeading.textContent = "Socioeconomic context";
    popup.appendChild(simdHeading);

    const simd = document.createElement("p");

    simd.textContent = properties.simd_decile == null
        ? "SIMD: No data"
        : "SIMD decile: " + properties.simd_decile + " / 10";

    popup.appendChild(simd);

    return popup;
}


function createScorePopup(properties, ranges, metrics, fallbackName) {

    const popup = document.createElement("div");
    popup.className = "park-popup";

    const heading = document.createElement("h3");
    heading.textContent = properties.name || fallbackName;
    popup.appendChild(heading);

    const subtitle = document.createElement("p");
    subtitle.className = "park-subtitle";
    subtitle.textContent = "Greenspace Performance:";
    popup.appendChild(subtitle);

    for (const [key, label] of Object.entries(metrics)) {

        const reverse = key.endsWith("_rank");

        popup.insertAdjacentHTML(
            "beforeend",
            createScoreBar(
                label,
                properties[key],
                ranges?.[key]?.min,
                ranges?.[key]?.max,
                reverse
            )
        );
    }

    return popup;
}