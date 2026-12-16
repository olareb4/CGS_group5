#!/usr/bin/env python3

import db

try:
    conn = db.connect()
    c = conn.cursor()
    c.execute(
        "SELECT table_name FROM all_tables WHERE owner = :owner ORDER BY table_name",
        owner=db.TABLE_OWNER,
    )
    tables = [row[0] for row in c]
    conn.close()
    db.send_json({"status": "connected", "owner": db.TABLE_OWNER, "tables": tables})
except Exception as e:
    db.send_error(str(e))
