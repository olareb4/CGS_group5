#!/usr/bin/env python3

import json
import os
import sys

from db import table, connect

MATRIX_TABLE_NAME = "FB_20261210_UGS_NEIGHB_DIST_MATRIX"
PARK_TABLE_NAME = "FB_20261210_UGS_SCORES"

#these columns are what show in the final csv downloadable
COLUMNS = {

    "name": "Greenspace",
    "ugs_category": "Greenspace Category",
    "walking_minutes": "Walking time (min)",
    "area_m2": "Area (m²)",
    "veghealth": "Vegetation health",
    "canopycove": "Canopy coverage",
    "sp_count": "Species count",
    "mean_conne": "Mean connectivity"
}


# Receive selected neighbourhood

def read_selection():

    content_length = int(
        os.environ.get("CONTENT_LENGTH", 0)
    )

    print(content_length, file=sys.stderr)

    if content_length <= 0 or content_length > 10000:
        raise ValueError("Invalid request size")

    request_body = sys.stdin.buffer.read(content_length)

    selection = json.loads(request_body)

    datazone = selection.get("datazone")


    return datazone


# Query accessible greenspaces

def query_accessible_parks(cursor, datazone):

    sql = f"""
        SELECT
            p.UGS_ID,
            p.UGS_NAME,
            p.UGS_CATEGORY,
            m.walking_minutes,
            p.AREA_M2,
            
            p.VEG_HEALTH,
            p.CANOPY_COVER,
            p.SPECIES_COUNT,
            p.MEAN_CONNECTIVITY,
            p.SPECIES_COUNT_RANK,
            p.AREA_RANK,
            p.VEG_HEALTH_RANK,
            p.CONNECTIVITY_RANK

        FROM (
            SELECT
                UGS_ID,
                MIN(TO_NUMBER(TIME_MIN)) AS walking_minutes

            FROM {table(MATRIX_TABLE_NAME)}

            WHERE DATAZONE = :datazone --this :datazone is pulled from selection
            
            GROUP BY UGS_ID
        ) m

        JOIN {table(PARK_TABLE_NAME)} p
            ON m.UGS_ID = p.UGS_ID

        WHERE m.walking_minutes <= 30

        AND p.UGS_CATEGORY NOT IN ('Allotments','Private Pleasure Gardens')

        ORDER BY m.walking_minutes
    """

    cursor.execute(sql, datazone=datazone)

    rows = []

    for row in cursor:

        rows.append({
            "ugs_id": row[0],
            "name": row[1],
            "ugs_category":row[2],
            "walking_minutes": row[3],
            "area_m2": row[4],
            

            "veghealth": row[5],
            "canopycove": row[6],
            "sp_count": row[7],
            "mean_conne": row[8],
            "species_rank":row[9],
            "area_rank":row[10],
            "veg_health_rank":row[11],
            "connecti_rank":row[12]

        })

    return rows


# Return JSON

def send_response(data, status="200 OK"):

    body = json.dumps(data)

    print("Status: " + status)
    print("Content-Type: application/json")
    print()
    print(body)


# Execute script

with connect() as conn:
    with conn.cursor() as cursor:

        datazone = 'S01008581'# read_selection() #'S01008581' # Example datazone for testing

        rows = query_accessible_parks(cursor, datazone)

        send_response({
            "columns": COLUMNS,
            "rows": rows
        })