#!/usr/bin/env python3

from db import connect, table, send_json, send_error
from get_json import (
    get_score_ranges,
    create_feature,
    create_feature_collection
)

NEIGHBOURHOOD_TABLE_NAME = "FB_20261209_NEIGHBOURHOODS_UPDATED_SIMD"

features = []

try:

    with connect() as conn:
        with conn.cursor() as cursor:
            score_ranges = get_score_ranges(
                cursor,
                NEIGHBOURHOOD_TABLE_NAME,
                ["DATAZONE",
                "NEIGHBOURHOOD_NAME",
                "EDUCATION",
                "EMPLOYMENT",
                "HEALTH",
                "HOUSING",
                "INCOME",
                "SIMD",
                "CRIME",
                "MEAN_5MIN_VEGHEALTH",
                "MEAN_5MIN_SP_COUNT",
                "MEAN_5MIN_AREA",
                "MEAN_5MIN_CONNECTIVITY",
                "MEAN_5MIN_CANOPY",
                "GEOJSON"]
            )
        
            cursor.execute(f"""
                SELECT
                    n.DATAZONE,
                    n.NEIGHBOURHOOD_NAME,
                    n.EDUCATION,
                    n.EMPLOYMENT,
                    n.HEALTH,
                    n.HOUSING,
                    n.INCOME,
                    n.SIMD,
                    n.SERVICES_ACCESS,
                    n.CRIME,
                    n.MEAN_5MIN_VEGHEALTH,
                    n.MEAN_5MIN_SP_COUNT,
                    n.MEAN_5MIN_AREA,
                    n.MEAN_5MIN_CONNECTIVITY,
                    n.MEAN_5MIN_CANOPY,
                    n.GEOJSON

                FROM {table(NEIGHBOURHOOD_TABLE_NAME)} n
                WHERE n.GEOJSON IS NOT NULL
            """)


            for  datazone,name,educations,employmen,health_,housing_,income_,simd_,services_access,crimes,meanveghe,meanspcou,meanarea_,meanconnct,meancanpy, geojson in cursor:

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
                            "services_access": services_access,
                            "crimes": crimes,
                            "meanveghe": meanveghe,
                            "meanspcou": meanspcou,
                            "meanarea_": meanarea_,
                            "meanconnct": meanconnct,
                            "meancanpy": meancanpy
                        }
                    )
                )

    send_json(create_feature_collection(features, score_ranges))

except Exception as e:
    send_error(str(e))
