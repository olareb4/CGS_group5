//creating HTML table

function renderTable(tableId, columns, rows) {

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

        tbody.appendChild(tr);

    }

}