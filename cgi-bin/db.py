import json
import os
from urllib.parse import parse_qs

import oracledb

TABLE_OWNER = "S3041506" #needs to be fraser's UUN

HERE = os.path.dirname(os.path.abspath(__file__))

CREDENTIALS = os.path.join(HERE, "..", "..", "credentials.txt")

#this tells oracle to retrieve LOBs directly and all at once - needed for our rendering on a map
oracledb.defaults.fetch_lobs = False

#this function connects to our DB using our credentials
def connect():
    # connection open
    credentials = open(CREDENTIALS).read().strip()
    
    return oracledb.connect(credentials, config_dir="/etc/") 

#updated to include optional column name
def table(name,column = None):
    if column == None:
        return TABLE_OWNER + "." + name
    else:
        return TABLE_OWNER +"."+name+'.'+column 


#send data as JSON string
def send_json(data, status="200 OK"):
    
    print("Status: " + status)
    print("Content-Type: application/json")
    print("Access-Control-Allow-Origin: *")   
    print()
    print(json.dumps(data, default=str))


def send_error(message, status="500 Internal Server Error"):
    
    send_json({"error": message}, status)
