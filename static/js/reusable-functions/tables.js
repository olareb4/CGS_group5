//creating HTML table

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


    //create the column headings
    const headerRow = document.createElement("tr");

    for (const key in columns) {

        const th = document.createElement("th");

        th.textContent = columns[key];

        headerRow.appendChild(th);

    }

    thead.appendChild(headerRow);


    //create the data rows
    for (const row of rows) {

        const tr = document.createElement("tr");

        for (const key in columns) {

            const td = document.createElement("td");

            const value = row[key];

            // Handle missing values

            if (value == null) {

                td.textContent = "—";

            //apply decimal precision based on parameter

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


        //make rows clickable - to work with our map

        if (clickFunction) {

            tr.classList.add("clickable-row");

            tr.addEventListener("click", function () {

                //remove previous row highlighting

                tbody.querySelectorAll("tr").forEach(function (r) {

                    r.classList.remove("active-row");

                });

                //highlight clicked row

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


    //add column headings

    csvRows.push(

        keys.map(key => escapeCSV(columns[key])).join(",")

    );


    //add  data rows

    for (const row of rows) {

        const values = keys.map(function (key) {

            return escapeCSV(row[key]);

        });

        csvRows.push(values.join(","));

    }


    //combine the rows into CSV text + create downloadable file
    const csv = csvRows.join("\r\n");

    const blob = new Blob(
        ["\uFEFF", csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);


    //create temporary download link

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

//prepare CSV for download
function escapeCSV(value) {

    let text = String(value ?? "");

    return '"' + text.replace(/"/g, '""') + '"';

}