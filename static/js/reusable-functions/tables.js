



//creating HTML table

// Creating HTML table

function renderTable(
    tableId,
    columns,
    rows,
    clickFunction = null,
    precision = {}
) {

    const table = document.getElementById(tableId);

    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");

    thead.replaceChildren();
    tbody.replaceChildren();


    // Create the column headings

    const headerRow = document.createElement("tr");

    for (const key in columns) {

        const th = document.createElement("th");

        th.textContent = columns[key];

        headerRow.appendChild(th);

    }

    thead.appendChild(headerRow);


    // Create the data rows

    for (const row of rows) {

        const tr = document.createElement("tr");

        for (const key in columns) {

            const td = document.createElement("td");

            const value = row[key];

            // Handle missing values

            if (value == null) {

                td.textContent = "—";

            // Apply decimal precision

            } else if (
                key in precision &&
                value !== "" &&
                Number.isFinite(Number(value))
            ) {

                td.textContent = Number(value).toFixed(precision[key]);

            } else {

                td.textContent = value;

            }

            tr.appendChild(td);

        }


        // Make rows clickable

        if (clickFunction) {

            tr.classList.add("clickable-row");

            tr.addEventListener("click", function () {

                // Remove previous row highlighting

                tbody.querySelectorAll("tr").forEach(function (r) {

                    r.classList.remove("active-row");

                });

                // Highlight the clicked row

                tr.classList.add("active-row");

                clickFunction(row);

            });

        }

        tbody.appendChild(tr);

    }

}

function downloadCSV(columns, rows, filename = "results.csv") {

    const keys = Object.keys(columns);

    const csvRows = [];


    // Add the column headings

    csvRows.push(

        keys.map(key => escapeCSV(columns[key])).join(",")

    );


    // Add the data rows

    for (const row of rows) {

        const values = keys.map(function (key) {

            return escapeCSV(row[key]);

        });

        csvRows.push(values.join(","));

    }


    // Combine the rows into CSV text

    const csv = csvRows.join("\r\n");


    // Create the downloadable file

    const blob = new Blob(
        ["\uFEFF", csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);


    // Create a temporary download link

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);

}


function escapeCSV(value) {

    let text = String(value ?? "");

    // Prevent spreadsheet formula interpretation

    if (typeof value === "string" &&
        /^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {

        text = "'" + text;

    }

    return '"' + text.replace(/"/g, '""') + '"';

}