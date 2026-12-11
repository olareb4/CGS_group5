from db import table
import json


def get_score_ranges(cursor, table_name, score_columns):

    score_ranges = {}

    for column in score_columns:

        cursor.execute(f"""
            SELECT
                MIN({table(table_name, column)}),
                MAX({table(table_name, column)})
            FROM {table(table_name)}
        """)

        minimum, maximum = cursor.fetchone()

        score_ranges[column] = {
            "min": minimum,
            "max": maximum
        }

    return score_ranges

def create_feature(geometry, properties):

    return {
        "type": "Feature",
        "geometry": json.loads(geometry),
        "properties": properties
    }


def create_feature_collection(features, score_ranges=None):

    return {
        "type": "FeatureCollection",
        "features": features,
        "score_ranges": score_ranges or {}
    }