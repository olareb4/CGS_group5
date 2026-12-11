#!/usr/bin/env python3

import json
import sys
from db import connect, table, send_json, send_error

PARK_TABLE_NAME = "FB_20261210_UGS_SCORES"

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
        cursor.execute(f"""
           SELECT {table(PARK_TABLE_NAME,'ugs_id')},{table(PARK_TABLE_NAME,'name')},{table(PARK_TABLE_NAME,'canopyscor')},
           {table(PARK_TABLE_NAME,'veghealth')},{table(PARK_TABLE_NAME,'canopycove')},{table(PARK_TABLE_NAME,'sp_count')},
           {table(PARK_TABLE_NAME,'mean_conne')},{table(PARK_TABLE_NAME,'WKT_COL')}
            FROM {table(PARK_TABLE_NAME)}
            WHERE WKT_COL NOT LIKE '%MULTIPOLYGON ((%'
            --WHERE  {table(PARK_TABLE_NAME,"ugs_id")} = '6f315d1'
        """)
        features = []
        print("DONE")
        #these columns you pull, have to match the number you return in the above SQL command
        for ugs_id,name,canopyscor,veghealth,canopycove,sp_count,mean_conne,WKT_COL in cursor: #GEOMETRY,fid,ugs_id,pan65,name,area_m2,canopyscor,veghealth,canopycove,sp_count,mean_conne,WKT_COL,GEOJSON_COL in cursor:
            features.append({
                "type": "Feature",
                "geometry": json.loads(WKT_COL),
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