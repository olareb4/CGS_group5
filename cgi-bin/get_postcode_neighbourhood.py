#!/usr/bin/env python3

import json
import os
import sys

from db import connect, table, send_json, send_error

POSTCODE_TABLE_NAME = "FB_20261210_POSTCODES"

print("Request method:", os.environ.get("REQUEST_METHOD"), file=sys.stderr)

print("Content type:", os.environ.get("CONTENT_TYPE"), file=sys.stderr)

print("Content length:", os.environ.get("CONTENT_LENGTH"), file=sys.stderr)

def read_postcode():

    content_length = int(
        os.environ.get("CONTENT_LENGTH", 0)
    )

    

    if content_length <= 0 or content_length > 10000:
        raise ValueError("Invalid request size")

    selection = json.loads(
        sys.stdin.buffer.read(content_length)
    )

    postcode = selection.get("postcode")

  

    return postcode


def query_neighbourhood(cursor, postcode):


    sql = f"""
        SELECT DISTINCT
            {table(POSTCODE_TABLE_NAME,"DataZone")}

        FROM {table(POSTCODE_TABLE_NAME)}

        WHERE REPLACE(UPPER("Name"), ' ', '') = :postcode
    """

    

    cursor.execute(sql, postcode=postcode)

    rows = cursor.fetchall()



    if len(rows) == 0:
        return None

    if len(rows) > 1:
        raise ValueError("Multiple neighbourhoods found")

    return rows[0][0]


with connect() as conn:
    with conn.cursor() as cursor:

        postcode = read_postcode() #'EH89QQ'#

        postcode = postcode.replace(" ", "").upper()

        datazone = query_neighbourhood(cursor, postcode)


        send_json({
            "postcode": postcode,
            "datazone": datazone
        })


