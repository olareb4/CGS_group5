#!/usr/bin/env python3

from db import connect, table, send_json, send_error
from get_json import (
    get_score_ranges,
    create_feature,
    create_feature_collection
)

NEIGHBOURHOOD_TABLE_NAME = "FB_20261209_NEIGHBOURHOODS_UPDATED_SIMD"

features = []

#try:

with connect() as conn:
    with conn.cursor() as cursor:
       
        cursor.execute(f"""
            SELECT
                             {table(NEIGHBOURHOOD_TABLE_NAME, "datazone")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "name")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "educations")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "employmen")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "health_")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "housing_")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "income_")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "simd_")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "crimes")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "meanveghe")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "meanspcou")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "meanarea_")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "meanconnct")},
                {table(NEIGHBOURHOOD_TABLE_NAME, "meancanpy")},

        
                GEOJSON
            FROM {table(NEIGHBOURHOOD_TABLE_NAME)}
            WHERE GEOJSON IS NOT NULL
        """)

        for  datazone,name,educations,employmen,health_,housing_,income_,simd_,crime_,meanveghe,meanspcou,meanarea_,meanconnct,meancanpy, geojson in cursor:

            features.append(
                create_feature(
                    geojson,
                    {
                        "datazone": datazone,
                        "name": name,
                        "educations": educations,
                        "employmen": employmen,
                        "health_": health_,
                        "housing_": housing_,
                        "income_": income_,
                        "simd_": simd_,
                        "crime_": crime_,
                        "meanveghe": meanveghe,
                        "meanspcou": meanspcou,
                        "meanarea_": meanarea_,
                        "meanconnct": meanconnct,
                        "meancanpy": meancanpy
                    }
                )
            )

send_json(create_feature_collection(features))

#except Exception:
   # send_error("Failed to retrieve neighbourhoods")