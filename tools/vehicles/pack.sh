cd "$(dirname "$(readlink -f "$0")")"; python3 - <<'P'
import json,os
O={}
for f in('car','bike','carl','bikel'):
    d=json.load(open(f+'.json'));l='l' if f[-1]=='l' else ''
    if 'body' in d:O['car'+l]=d['body'];O['carw'+l]=d['wheel']
    else:O['bike'+l]=d['bike'];O['bikew'+l]=d['bikew']
json.dump(O,open('../../game/data/rides.json','w'),separators=(',',':'));print(os.path.getsize('../../game/data/rides.json'))
P
