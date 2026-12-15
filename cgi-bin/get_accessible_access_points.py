#!/usr/bin/env python3

import json
import os
import sys
import re

from db import connect, table, send_json, send_error


ACCESS_TABLE_NAME = "FB_20261214_UGS_ACCESS"

MATRIX_TABLE_NAME = "FB_20261210_UGS_NEIGHB_DIST_MATRIX"


def read_neighbourhood():

    content_length = int(
        os.environ.get("CONTENT_LENGTH", 0)
    )

    if content_length <= 0 or content_length > 10000:

        raise ValueError("Invalid request size")

    selection = json.loads(
        sys.stdin.buffer.read(content_length)
    )

    datazone = selection.get("datazone")

    if not isinstance(datazone, str):

        raise ValueError("Invalid neighbourhood")

    if not re.fullmatch(r"S[0-9]{8}", datazone):

        raise ValueError("Invalid neighbourhood")

    return datazone


def query_access_points(cursor, datazone):
    
    sql = f"""
        SELECT
            a.UGS_ID,
            a.PARK_ACCESS_NUM,
            a.LOCATION_SOURCE,
            a.ACCESS_ID,
            a.X,
            a.Y,
            m.walking_minutes
        FROM (
            SELECT
                UGS_ID,
                MIN(TIME_MIN) AS walking_minutes
            FROM {table(MATRIX_TABLE_NAME)}
            WHERE DATAZONE = :datazone
            AND TIME_MIN <= 30
            GROUP BY UGS_ID
        ) m
        JOIN {table(ACCESS_TABLE_NAME)} a
            ON m.UGS_ID= a.UGS_ID
        WHERE LOCATION_SOURCE = 'FB_20261123_UpdatedAccesses_wParks'
        ORDER BY m.walking_minutes
    """

    

    cursor.execute(sql, datazone=datazone)

    return cursor.fetchall()


def create_access_features(rows):

    features = []

    for row in rows:

        ugs_id = row[0]
        park_access_num = row[1]
        location_source = row[2]
        access_id = row[3]
        x = float(row[4])
        y = float(row[5])
        walking_minutes = float(row[6])

        feature = {
            "type": "Feature",

            "geometry": {
                "type": "Point",
                "coordinates": [x, y]
            },

            "properties": {
                "ugs_id": ugs_id,
                "park_access_num": park_access_num,
                "location_source": location_source,
                "access_id": access_id,
                "walking_minutes": walking_minutes
            }
        }

        features.append(feature)

    return features




datazone = read_neighbourhood() #"S01008685" #r

with connect() as conn:

    with conn.cursor() as cursor:

        rows = query_access_points(cursor, datazone)

        features = create_access_features(rows)

send_json({
    "type": "FeatureCollection",
    "features": features
})

