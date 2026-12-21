#!/usr/bin/env python3

from db import connect, table, send_json, send_error

from get_json import (
    create_feature,
    create_feature_collection
)

BOUNDARY_TABLE_NAME = "FB_20261211_EDINBURGH_BOUNDARY"

features = []
try:
    with connect() as conn:
        with conn.cursor() as cursor:

            #we only care about the geometry of the edi border

            cursor.execute(f"""
                SELECT GEOJSON
                FROM {table(BOUNDARY_TABLE_NAME)}
                WHERE GEOJSON IS NOT NULL
            """)

            for geojson, in cursor:
                

                features.append(
                    create_feature(
                        geojson,
                        {
                            "name": "Edinburgh urban area"
                        }
                    )
                )

    send_json(create_feature_collection(features))
    
except Exception as e:
    send_error(str(e))