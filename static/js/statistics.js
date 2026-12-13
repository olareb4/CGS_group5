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