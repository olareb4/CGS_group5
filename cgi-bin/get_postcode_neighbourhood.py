#!/usr/bin/env python3

import json
import os
import sys

from db import connect, table, send_json, send_error

POSTCODE_TABLE_NAME = "FB_20261210_POSTCODES"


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
            p.DATAZONE

        FROM {table(POSTCODE_TABLE_NAME)} p

        WHERE REPLACE(UPPER(p.POSTCODE), ' ', '') = :postcode
    """
    cursor.execute(sql, postcode=postcode)

    rows = cursor.fetchall()

    if len(rows) == 0:
        return None

    if len(rows) > 1:
        raise ValueError("Multiple neighbourhoods found")

    return rows[0][0]

    try:
    with connect() as conn:
        with conn.cursor() as cursor:

            postcode = read_postcode() #'EH89QQ'#

            postcode = postcode.replace(" ", "").upper() # we remove spaces and make everything uppercase, to match the postcodes in postcode.io

            datazone = query_neighbourhood(cursor, postcode)


            send_json({
                "postcode": postcode,
                "datazone": datazone
            })

except Exception as e:
    send_error(str(e))
