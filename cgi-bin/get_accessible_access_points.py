#!/usr/bin/env python3

import json
import os
import sys
import re

from db import connect, table, send_json, send_error


ACCESS_TABLE_NAME = "FB_20261214_UGS_ACCESS"

MATRIX_TABLE_NAME = "FB_20261210_UGS_NEIGHB_DIST_MATRIX"


def read_selection():

    content_length = int(
        os.environ.get("CONTENT_LENGTH", 0)
    )

    if content_length <= 0 or content_length > 500000:

        raise ValueError("Invalid request size")

    selection = json.loads(
        sys.stdin.buffer.read(content_length)
    )

    ids = selection.get("ids")

    if not isinstance(ids, list):

        raise ValueError("Invalid park selection")

    if len(ids) > 1000:

        raise ValueError("Too many selected parks")

    if not all(isinstance(id, str) for id in ids):

        raise ValueError("Invalid park ID")

    return list(dict.fromkeys(ids))


def query_access_points(cursor, ids):

    if not ids:

        return []

    placeholders = []
    parameters = {}

    for i, ugs_id in enumerate(ids):

        key = "id" + str(i)

        placeholders.append(":" + key)

        parameters[key] = ugs_id

    bind_values = ", ".join(placeholders)

    #print(bind_values)

    sql = f"""
        SELECT
            UGS_ID,
            X,
            Y

        FROM {table(ACCESS_TABLE_NAME)}

        WHERE UGS_ID IN ({bind_values})

        AND LOCATION_SOURCE = 'FB_20261123_UpdatedAccesses_wParks'
    """

    #print("Received IDs:", ids, file=sys.stderr)
    #print("Parameters:", parameters, file=sys.stderr)
    #print("SQL:", sql, file=sys.stderr)

    cursor.execute(sql, parameters)

    return cursor.fetchall()

def create_access_features(rows):

    features = []

    for row in rows:

        ugs_id = row[0]
        x = float(row[1])
        y = float(row[2])
         

        feature = {
            "type": "Feature",

            "geometry": {
                "type": "Point",
                "coordinates": [x, y]
            },

            "properties": {
                "ugs_id": ugs_id,
  
                
            }
        }

        features.append(feature)

    return features






ids = read_selection() #"S01008685" #['e5aba56']#

with connect() as conn:

    with conn.cursor() as cursor:

        rows = query_access_points(cursor, ids)

        #print("Returned rows:", rows, file=sys.stderr)

        #print("Number of access points:", len(rows), file=sys.stderr)   

        features = create_access_features(rows)

send_json({
    "type": "FeatureCollection",
    "features": features
})
