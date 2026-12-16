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

function calculateWeightedMean(rows, column, walkingTime) {

    let total = 0;
    let count = 0;

    for (const row of rows) {

        const individual_eco_score = row[column];
        const time_m = row.walking_minutes;
        const user_selected_time = walkingTime;

        if (
            Number.isFinite(individual_eco_score) &&
            Number.isFinite(time_m) &&
            time_m <= user_selected_time
        ) {

            const weightedScore =
                individual_eco_score *
                ((user_selected_time + 0.1) - time_m) /
                ((user_selected_time + 0.1) - time_m);

            total += weightedScore;
            count++;

        }

    }

    return count === 0 ? null : total / count;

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