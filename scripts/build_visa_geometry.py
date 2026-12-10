"""Convert official ABS 2026 POA and LGA shapefiles for the local visa map."""

import argparse
import json
from pathlib import Path
import re
import sys
import unicodedata
from zipfile import ZipFile

import shapefile
from shapely import make_valid
from shapely.geometry import shape
from shapely.strtree import STRtree


ROOT = Path(__file__).resolve().parents[1]
ALPINE_LOCALITIES = {"20908": "Falls Creek", "21782": "Mount Buller"}
ALIASES = {
    ("New South Wales", "midwesternregional"): "midwestern",
    ("New South Wales", "nambucca"): "nambuccavalley",
    ("New South Wales", "tamworthregional"): "tamworth",
    ("Queensland", "northernpeninsula"): "northernpeninsulaarea",
    ("Queensland", "torresstrait"): "torresstraitisland",
    ("South Australia", "lowereyrepeninsula"): "lowereyre",
    ("Western Australia", "eastkimberley"): "wyndhameastkimberley",
}


def normalized(name):
    name = re.sub(r"\s*\([^)]*\)\s*$", "", name)
    name = unicodedata.normalize("NFKD", name).lower()
    return re.sub("[^a-z0-9]", "", name)


def records(path, include=lambda fields: True):
    with ZipFile(path) as archive:
        base = next(name[:-4] for name in archive.namelist() if name.endswith(".shp"))
        with archive.open(base + ".shp") as shp, archive.open(base + ".dbf") as dbf:
            reader = shapefile.Reader(shp=shp, dbf=dbf)
            for record in reader.iterShapeRecords():
                fields = record.record.as_dict()
                if record.shape.shapeType and include(fields):
                    geometry = make_valid(shape(record.shape.__geo_interface__)).simplify(0.004)
                    if not geometry.is_empty:
                        yield fields, geometry


def project(lon, lat):
    return round((lon - 112) * 20, 1), round((-lat - 9) * 22, 1)


def rings(geometry):
    if geometry.geom_type == "Polygon":
        yield geometry.exterior
        yield from geometry.interiors
    elif hasattr(geometry, "geoms"):
        for part in geometry.geoms:
            yield from rings(part)


def geometry_record(geometry):
    paths = []
    for ring in rings(geometry):
        points = [project(x, y) for x, y in ring.coords[:-1]]
        points = [point for index, point in enumerate(points) if index == 0 or point != points[index - 1]]
        if len(set(points)) >= 3:
            paths.append("M" + " ".join(f"{x:g},{y:g}" for x, y in points) + "Z")
    west, south, east, north = geometry.bounds
    return ["".join(paths), [*project(west, north), *project(east, south)]]


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n")


def build(postal_file, council_file, locality_file):
    areas = json.loads((ROOT / "data/visa-areas.json").read_text())
    councils = list(records(council_file))
    for fields, geometry in records(locality_file, lambda row: row["SAL_CODE26"] in ALPINE_LOCALITIES):
        code = fields["SAL_CODE26"]
        councils.append(({
            "LGA_CODE26": f"sal-{code}",
            "LGA_NAME26": ALPINE_LOCALITIES[code],
            "STE_NAME26": fields["STE_NAME26"],
        }, geometry))
    names = {
        (fields["STE_NAME26"], normalized(fields["LGA_NAME26"])): fields["LGA_CODE26"]
        for fields, _ in councils
    }
    council_groups = {}
    unmapped = {}
    for kind in ("bushfire", "severe_weather"):
        codes = set()
        unmapped[kind] = []
        for state, declared in areas[kind]["councils"].items():
            for name in declared:
                key = (state, normalized(name))
                match = names.get((state, ALIASES.get(key, key[1])))
                if match:
                    codes.add(match)
                else:
                    unmapped[kind].append(f"{name} ({state})")
                    print(f"{kind}: {state} / {name}", file=sys.stderr)
        council_groups[kind] = sorted(codes)

    index = STRtree([geometry for _, geometry in councils])
    council_meta = {
        fields["LGA_CODE26"]: [fields["LGA_NAME26"], fields["STE_NAME26"]]
        for fields, _ in councils
    }
    mapped_councils = set().union(*council_groups.values())
    council_geometry = {
        fields["LGA_CODE26"]: geometry_record(geometry)
        for fields, geometry in councils
        if fields["LGA_CODE26"] in mapped_councils
    }
    postal_meta = {}
    postal_geometry = {}
    for fields, geometry in records(postal_file):
        code = fields["POA_CODE26"]
        if not re.fullmatch(r"[0-9]{4}", code):
            continue
        overlap = [
            councils[item][0]
            for item in index.query(geometry, predicate="intersects")
            if geometry.intersection(councils[item][1]).area > 0.00001
        ]
        states = sorted({row["STE_NAME26"] for row in overlap})
        if code == "2899":
            states = ["Norfolk Island"]
        postal_meta[code] = [states, sorted({row["LGA_CODE26"] for row in overlap})]
        postal_geometry[code] = geometry_record(geometry)

    write_json(ROOT / "public/visa-map-geometry.json", {"postcodes": postal_geometry, "councils": council_geometry})
    write_json(ROOT / "data/visa-geography.json", {
        "postcodes": postal_meta, "councils": council_meta, "declared": council_groups, "unmapped": unmapped,
    })


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("postal", type=Path)
    parser.add_argument("councils", type=Path)
    parser.add_argument("localities", type=Path)
    args = parser.parse_args()
    build(args.postal, args.councils, args.localities)
