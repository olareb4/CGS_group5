#!/usr/bin/env python3

import json
import sys
from db import connect, table, send_json, send_error

PARK_TABLE_NAME =    "FB_20261210_UGS_SCORES"
POLYGON_TABLE_NAME = "FB_20261112_UGS_POLYGONS"

SCORE_COLUMNS = [
    "canopyscor",
    "veghealth",
    "canopycove",
    "sp_count",
    "mean_conne"
]

score_ranges = {}



#add the try statements back
#try:
with connect() as conn:
    with conn.cursor() as cursor:
        for column in SCORE_COLUMNS:
            #here we firstly get the score ranges 
            cursor.execute(f"""
            SELECT MIN({table(PARK_TABLE_NAME,column)}), MAX({table(PARK_TABLE_NAME,column)})
            FROM {table(PARK_TABLE_NAME)}
            """)

            minimum, maximum = cursor.fetchone()

            score_ranges[column] = {
                "min": minimum,
                "max": maximum
            }
        
    #next, we actually upload all the parks
    #here wejoin polygons to ugs ids
        cursor.execute(f"""
            
           
            SELECT
                p."ugs_id",
                p."name",
                p."canopyscor",
                p."veghealth",
                p."canopycove",
                p."sp_count",
                p."mean_conne",
                g.GEOJSON
            FROM {table(PARK_TABLE_NAME)} p 
            JOIN {table(POLYGON_TABLE_NAME)} g
            
            ON p."ugs_id" = g.UGS_ID
            WHERE g.GEOJSON IS NOT NULL
        """)
        features = []
        
        #these columns you pull, have to match the number you return in the above SQL command
        for ugs_id,name,canopyscor,veghealth,canopycove,sp_count,mean_conne,GEOJSON in cursor: #GEOMETRY,fid,ugs_id,pan65,name,area_m2,canopyscor,veghealth,canopycove,sp_count,mean_conne,WKT_COL,GEOJSON_COL in cursor:
            features.append({
                "type": "Feature",
                "geometry": json.loads(GEOJSON),
                "properties": {
                    "id": ugs_id,
                    "name": name,
                    "canopyscor":canopyscor, #don't need to rename these - they get renamed in JS
                    "veghealth":veghealth,
                    "canopycove":canopycove,
                    "sp_count":sp_count,
                    "mean_conne":mean_conne
                }
            })

send_json({
    "type": "FeatureCollection",
    "features": features,
    "score_ranges": score_ranges
})

#except Exception:
    #send_error("Failed to retrieve parks")