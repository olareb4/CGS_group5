//creating HTML table

function renderTable(tableId, columns, rows,clickFunction = null) {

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

            td.textContent = row[key] ?? "—";

            tr.appendChild(td);

        }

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