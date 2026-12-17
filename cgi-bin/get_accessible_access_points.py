#!/usr/bin/env python3

import json
import os
import sys

from db import connect, table, send_json, send_error


ACCESS_TABLE_NAME = "FB_20261214_UGS_ACCESS"

MATRIX_TABLE_NAME = "FB_20261210_UGS_NEIGHB_DIST_MATRIX"


#this function reads the park ids currently showing on the map, and returns the
#appropriate access points (that share the same ID) - done in next function
def read_selection():

    content_length = int(
        os.environ.get("CONTENT_LENGTH", 0)
    )
    #here we check an ID has actually been sent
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

    return list(dict.fromkeys(ids))

#here we query using the above ids
def query_access_points(cursor, ids):

    if not ids:

        return []

    placeholders = []
    parameters = {}

    #ids is our list of ugs_ids. We have to convert to a dictionary
    # which can then be converted to a IN SQL query- 
    #so that sql can read more than 1 value
    #binding values also protects against SQL injection
    for i, ugs_id in enumerate(ids):

        key = "id" + str(i)

        placeholders.append(":" + key)

        parameters[key] = ugs_id

    bind_values = ", ".join(placeholders)

    #we only require the X and Y coordinates, and the UGS_ID to connect to our other greenspaces
   
    sql = f"""
        SELECT
            UGS_ID,
            X,
            Y

        FROM {table(ACCESS_TABLE_NAME)}

        WHERE UGS_ID IN ({bind_values})

        AND LOCATION_SOURCE = 'FB_20261123_UpdatedAccesses_wParks'--we don't want to show the centroids
    """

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


try:
    ids = read_selection() #"S01008685" #['e5aba56']#

    with connect() as conn:

        with conn.cursor() as cursor:

            rows = query_access_points(cursor, ids) 

            features = create_access_features(rows)

    send_json({
        "type": "FeatureCollection",
        "features": features
    })

except Exception as e:
    send_error(str(e))
