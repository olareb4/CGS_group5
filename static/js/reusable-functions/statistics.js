// Calculate arithmetic mean

function calculateMean(rows, column) {

    let total = 0;
    let count = 0;

    for (const row of rows) {

        const value = row[column];

        if (typeof value === "number" &&
            Number.isFinite(value)) {

            total += value;
            count++;

        }

    }

    if (count === 0) {

        return null;

    }

    return total / count;

}


// Calculate means for multiple columns

function calculateMeans(rows, columns) {

    const averages = {};

    for (const column of columns) {

        averages[column] = calculateMean(rows, column);

    }

    return averages;

}

//taken from the literature
function calculateWeightedMean(rows, column, walkingTime) {

    let weightedTotal = 0;
    let totalWeight = 0;

    for (const row of rows) {

        const individual_eco_score = row[column];
        const time_m = row.walking_minutes;
        const user_selected_time = walkingTime;

        if (
            Number.isFinite(individual_eco_score) &&
            Number.isFinite(time_m) &&
            time_m >= 0 &&
            time_m <= user_selected_time
        ) {

            const weight = (user_selected_time + 0.1) - time_m;

            const weightedScore = individual_eco_score * weight;

            weightedTotal += weightedScore;
            totalWeight += weight;

        }

    }

    return totalWeight === 0 ? null : weightedTotal / totalWeight;

}


function calculateWeightedMeans(rows, columns, walkingTime) {

    const averages = {};

    for (const column of columns) {

        averages[column] = calculateWeightedMean(
            rows,
            column,
            walkingTime
        );

    }

    return averages;

}