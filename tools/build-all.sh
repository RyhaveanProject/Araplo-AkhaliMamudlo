#!/bin/sh
# Xəritəni sıfırdan təkrar qurur (area.geojson + features/ -> chunks/, map.json, roads.json, sectors.json).
#   tools/build-all.sh [data qovluğu]     data: osm_all.json, *.parquet (susmaya görə ../data və ya $KEND_DATA)
# Ardıcıllıq vacibdir: mağaza, dini və ictimai obyektlər hazır bina konturlarını oxuyur, sonra xəritə yenidən qurulur.
set -e
R=$(cd "$(dirname "$0")/.." && pwd); D=${1:-${KEND_DATA:-$R/../data}}; D=$(cd "$D" && pwd); export KEND_DATA="$D"; cd "$R"
[ -f "$D/osm_all.json" ] || { echo "osm_all.json tapılmadı: $D" >&2; exit 1; }
node tools/gen/12-street.mjs "$D/osm_all.json"
node tools/build-chunks.mjs
node tools/gen/08-shops.mjs "$D/osm_all.json"
node tools/make-public.mjs "$D/osm_all.json"
python3 tools/09-worship.py "$D"
node tools/build-chunks.mjs
node tools/sectors.mjs --data "$D"
node tools/06-yard-check.mjs
node tools/14-overlap-check.mjs
