import json
import os
from urllib.parse import parse_qs

import oracledb

TABLE_OWNER = "S3041506" #needs to be fraser's UUN

HERE = os.path.dirname(os.path.abspath(__file__))
#I haven't edited this path.join
CREDENTIALS = os.path.join(HERE, "..", "..", "credentials.txt")

oracledb.defaults.fetch_lobs = False

def connect():
    # connection open
    credentials = open(CREDENTIALS).read().strip()
    
    
    return oracledb.connect(credentials, config_dir="/etc/")) #change the below line, when Nicola is running
     #oracledb.connect(user = 's3041506',password='!', dsn="ora-geoslrn-kb1live.is.ed.ac.uk:1842/GLRNLIVE_PRMY.is.ed.ac.uk")


#updated to include optional column name
def table(name,column = None):
    if column == None:
        return TABLE_OWNER + "." + name
    else:
        return TABLE_OWNER +"."+name+'."'+column+'"' #note the speech marks - important for the column name!

def get_param(name, default=None):
    
    params = parse_qs(os.environ.get("QUERY_STRING", ""))
    return params.get(name, [default])[0]


def send_json(data, status="200 OK"):
    
    print("Status: " + status)
    print("Content-Type: application/json")
    print("Access-Control-Allow-Origin: *")   
    print()
    print(json.dumps(data, default=str))


def send_error(message, status="500 Internal Server Error"):
    
    send_json({"error": message}, status)
