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

    //Text of labels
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

function createCommunityParkPopup(properties, ranges) {

    const metrics = {
        veg_health_rank: "Vegetation health rank",
        canopycove: "Canopy coverage (%)",
        sp_count_rank: "Species count rank",
        connectivity_rank: "Connectivity rank",
        area_rank: "Extent rank"
    };

    return createScorePopup(properties, ranges, metrics);
}

function createAccessParkPopup(properties, ranges) {

    const metrics = {
        veghealth: "Vegetation health",
        canopycove: "Canopy coverage (%)",
        sp_count: "Species count",
        mean_conne: "Connectivity"
    };

    return createScorePopup(properties, ranges, metrics);
}

//these our our popups when a user clicks on a park

function createScorePopup(properties, ranges,metrics) {


    const popup = document.createElement("div");
    popup.className = "park-popup";

    // Greenspace name
    const heading = document.createElement("h3");
    heading.textContent = properties.name || "Greenspace";
    popup.appendChild(heading);

    // Greenspace area
    const area = document.createElement("p");
    area.className = "park-area";

    area.textContent = properties.area == null
        ? "Area: No data"
        : "Area: " + Number(properties.area).toFixed(2) + " m²";

    popup.appendChild(area);

    // Subtitle
    const subtitle = document.createElement("p");
    subtitle.className = "park-subtitle";
    subtitle.textContent = "Greenspace Performance:";
    popup.appendChild(subtitle);

    // Generate ecological score bars
    for (const [key, label] of Object.entries(metrics)) {

        popup.insertAdjacentHTML(
            "beforeend",
            createScoreBar(
                label,
                properties[key],
                ranges?.[key]?.min,
                ranges?.[key]?.max,
                key.endsWith("_rank")
            )
        );

    }

    return popup;

}

