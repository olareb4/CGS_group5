#!/usr/bin/env python3
import oracledb
import geopandas


credentials = open("../../credentials.txt").read().strip()
conn = oracledb.connect(credentials,config_dir="/etc/")
c = conn.cursor()
c.execute("SELECT * FROM S3041506.FB_20261209_NEIGHBOURHOODS_UPDATED_SIMD")

for row in c:
    print(row)

