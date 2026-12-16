#!/usr/bin/env python3

import json
import sys
from db import connect, table, send_json, send_error

from get_json import (
    get_score_ranges,
    create_feature,
    create_feature_collection
)

PARK_TABLE_NAME = "FB_20261210_UGS_SCORES"
POLYGON_TABLE_NAME = "FB_20261112_UGS_POLYGONS"

SCORE_COLUMNS = [
   
    "VEG_HEALTH",
    "CANOPY_COVER",
    "SPECIES_COUNT",
    "MEAN_CONNECTIVITY",
    "AREA_M2",
    "VEG_HEALTH_RANK",
    "SPECIES_COUNT_RANK",
    "AREA_RANK",
    "CONNECTIVITY_RANK"
]


    try:
    with connect() as conn:
        with conn.cursor() as cursor:
            score_ranges = get_score_ranges(
                cursor,
                PARK_TABLE_NAME,
                SCORE_COLUMNS
            )

            score_ranges = {
                "veghealth": score_ranges["VEG_HEALTH"],
                "canopycove": score_ranges["CANOPY_COVER"],
                "sp_count": score_ranges["SPECIES_COUNT"],
                "mean_conne": score_ranges["MEAN_CONNECTIVITY"],
                "area_m2":score_ranges["AREA_M2"],
                "veg_health_rank": score_ranges["VEG_HEALTH_RANK"],
                "sp_count_rank": score_ranges["SPECIES_COUNT_RANK"],
                "area_rank": score_ranges["AREA_RANK"],
                "connectivity_rank": score_ranges["CONNECTIVITY_RANK"],
                
            }
            
        #next, we actually upload all the parks
        #here wejoin polygons to ugs ids - since these have our geometry
            cursor.execute(f"""
                
            
                SELECT
                    p.UGS_ID,
                    p.UGS_NAME,
                    P.AREA_M2,
                    --.CANOPY_SCORE, --no longer using!
                    p.VEG_HEALTH,
                    p.CANOPY_COVER,
                    p.SPECIES_COUNT,
                    p.MEAN_CONNECTIVITY,
                    p.SPECIES_COUNT_RANK,
                    p.AREA_RANK,
                    p.VEG_HEALTH_RANK,
                    p.CONNECTIVITY_RANK,
                    g.GEOJSON
                FROM {table(PARK_TABLE_NAME)} p 
                JOIN {table(POLYGON_TABLE_NAME)} g
                
                ON p.UGS_ID = g.UGS_ID
                WHERE g.GEOJSON IS NOT NULL
                AND p.UGS_CATEGORY NOT IN ('Allotments','Private Pleasure Gardens') --no longer uisng these categories
            """)
            features = []
            
            #these columns you pull, have to match the number you return in the above SQL command
            for ugs_id,name,area,veghealth,canopycover,sp_count,mean_conne,sp_count_rank,area_rank,veg_health_rank,connectivity_rank,GEOJSON in cursor: #GEOMETRY,fid,ugs_id,pan65,name,area_m2,canopyscor,veghealth,canopycove,sp_count,mean_conne,WKT_COL,GEOJSON_COL in cursor:
                
                features.append(
                        create_feature(
                            GEOJSON,
                {
                        "id": ugs_id,
                        "name": name,#don't need to rename these - they get renamed in JS
                        "area": area,
                        "veghealth":veghealth,
                        "canopycove":canopycover,
                        "sp_count":sp_count,
                        "mean_conne":mean_conne,
                        "sp_count_rank":sp_count_rank,
                        "area_rank":area_rank,
                        "veg_health_rank":veg_health_rank,
                        "connectivity_rank":connectivity_rank
                    }
                )
                )

    send_json(create_feature_collection(features, score_ranges))

except Exception as e:
    send_error(str(e))