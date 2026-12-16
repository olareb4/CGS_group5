#!/usr/bin/env python3

import json
import os
import sys

from db import table, connect

connection = None
cursor = None

NEIGHBOURHOOD_TABLE_NAME = "FB_20261209_NEIGHBOURHOODS_UPDATED_SIMD"

COLUMNS = {
    "datazone": "Datazone",
    "name": "Neighbourhood",
    "simd_": "SIMD Rank",
    "meanveghe": "Mean Vegetation Health",
    "meancanpy": "Mean Canopy coverage",
    "meanconnct": "Mean Connectivity",
    "meanspcou": "Mean Species Count",
    "meanarea": "Mean Extent"

}

#recieve POST from the JS

def read_selection():

    content_length = int(
        os.environ.get("CONTENT_LENGTH", 0)
    )

    if content_length <= 0 or content_length > 500000:
        raise ValueError("Invalid request size")

    request_body = sys.stdin.buffer.read(content_length)

    selection = json.loads(request_body)

    ids = selection.get("ids")

    if not isinstance(ids, list):
        raise ValueError("Invalid selection")

    if len(ids) > 1000:
        raise ValueError("Too many selected neighbourhoods")

   
    print("Received IDs:", ids, file=sys.stderr)

    return list(dict.fromkeys(ids))


#Query Oracle DB
# Query Oracle DB

def query_selection(cursor, ids):

    if not ids:
        return []

    placeholders = []
    parameters = {}

    for i, datazone in enumerate(ids):

        key = "id" + str(i)

        placeholders.append(":" + key)

        parameters[key] = datazone

    bind_values = ", ".join(placeholders)

    sql = f"""
        SELECT
            n.DATAZONE,
            n.NEIGHBOURHOOD_NAME,
            n.SIMD,
            n.MEAN_5MIN_VEGHEALTH,
            n.MEAN_5MIN_CANOPY,
            n.MEAN_5MIN_CONNECTIVITY,
            n.MEAN_5MIN_SP_COUNT,
            n.MEAN_5MIN_AREA

        FROM {table(NEIGHBOURHOOD_TABLE_NAME)} n

        WHERE n.DATAZONE IN ({bind_values})

        ORDER BY n.NEIGHBOURHOOD_NAME
    """

    print("SQL:", sql, file=sys.stderr)

    print("Parameters:", parameters, file=sys.stderr)

    cursor.execute(sql, parameters)

    rows = []

    for row in cursor:

        rows.append({
            "datazone": row[0],
            "name": row[1],
            "simd_": row[2],
            "meanveghe": row[3],
            "meancanpy": row[4],
            "meanconnct": row[5],
            "meanspcou": row[6],
            "meanarea":row[7]
        })

    print("Rows retrieved:", len(rows), file=sys.stderr)

    return rows

#return JSON
def send_response(data, status="200 OK"):

    body = json.dumps(data)

    print("Status: " + status)
    print("Content-Type: application/json")
    print()
    print(body)



        
#try:

ids = read_selection()
#ids = ['S01008775']  #TEST
with connect() as conn:
    with conn.cursor() as cursor:
        rows = query_selection(cursor, ids)


        send_response({
            "columns": COLUMNS,
            "rows": rows
        })

'''except ValueError as err:

    send_response({
        "error": str(err)
    }, "400 Bad Request")

except Exception as err:

    print(err, file=sys.stderr)

    send_response({
        "error": "Unable to query neighbourhoods"
    }, "500 Internal Server Error")'''

#finally:
#print("Closing cursor and connection")


