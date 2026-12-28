cd "$(dirname "$(readlink -f "$0")")/../.."; mkdir -p shots; n=$#; node tools/tests/hs.js x "$@"; python3 -c "
from PIL import Image
n=$n;W=Image.new('RGB',(640*n,700))
for i in range(n):W.paste(Image.open(f'shots/hs-{i}.jpg'),(i*640,0))
W.save('shots/h.jpg',quality=92)"
