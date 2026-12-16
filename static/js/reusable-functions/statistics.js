//taken from the literature - see website for more details on weighted mean.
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
            //essentially, we devide the total weighted score (travel time * eco score)
            //by the total travel time
            const weight = (user_selected_time + 0.1) - time_m;

            const weightedScore = individual_eco_score * weight;

            weightedTotal += weightedScore;
            totalWeight += weight;

        }

    }

    return totalWeight === 0 ? null : weightedTotal / totalWeight;

}

//here we loop through each ecological score with the previous function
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