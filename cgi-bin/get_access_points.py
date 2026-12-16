#!/usr/bin/env python3

from db import connect, table, send_json

#this is the sql table of our access points
ACCESS_TABLE_NAME = "FB_20261214_UGS_ACCESS"


def query_access_points(cursor):
    #we only require the X and Y coordinates, and the UGS_ID to connect to our other greenspaces
    sql = f"""
        SELECT
            UGS_ID,
            X,
            Y
        FROM {table(ACCESS_TABLE_NAME)}
        WHERE LOCATION_SOURCE = 'FB_20261123_UpdatedAccesses_wParks' --we don't want to show the centroids
    """

    cursor.execute(sql)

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
    with connect() as conn:

        with conn.cursor() as cursor:

            rows = query_access_points(cursor)

            features = create_access_features(rows)

    send_json({
        "type": "FeatureCollection",
        "features": features
    })
    
except Exception as e:
    send_error(str(e))
