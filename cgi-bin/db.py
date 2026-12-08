import json
import os
from urllib.parse import parse_qs

import oracledb

TABLE_OWNER = "S3041506"

HERE = os.path.dirname(os.path.abspath(__file__))
CREDENTIALS = os.path.join(HERE, "..", "..", "credentials.txt")

oracledb.defaults.fetch_lobs = False

def connect():
    """Open a connection to Oracle (same as Practical 4)."""
    credentials = open(CREDENTIALS).read().strip()
    return oracledb.connect(credentials, config_dir="/etc/")


def table(name):
    """Full table name, e.g. table("PARKS") -> "S3021018.PARKS"."""
    return TABLE_OWNER + "." + name


def get_param(name, default=None):
    """Read a value from the web address, e.g. ?postcode=EH8 8AS -> get_param("postcode")."""
    params = parse_qs(os.environ.get("QUERY_STRING", ""))
    return params.get(name, [default])[0]


def send_json(data, status="200 OK"):
    """Send data back to the web page as JSON."""
    print("Status: " + status)
    print("Content-Type: application/json")
    print("Access-Control-Allow-Origin: *")   # lets group members test from their own computers
    print()
    print(json.dumps(data, default=str))


def send_error(message, status="500 Internal Server Error"):
    """Send an error message back to the web page as JSON."""
    send_json({"error": message}, status)
