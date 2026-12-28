# Wadi-e-Soon

A free-roam 3D browser game set in the real Soon valley, Khushab, Punjab. The college campus at Naushera is built in detail: walk through the gate, the galleries, all 33 classroom doors, the canteen, the stairs and the roof.

It is plain JavaScript with three.js, which is included. There is no build step.

## Run it

You need a modern browser with WebGL 2 and either Node.js or Python. Opening `index.html` by double-click does not work, because browsers block module files opened that way.

```
node tools/serve.js
```

or

```
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000

## Controls

| Key | What it does |
|---|---|
| W A S D and mouse | Walk, drive, look |
| Shift, Z, Space | Run, stroll, jump (handbrake in a vehicle) |
| E | Open a gate or door, get in or out |
| M | Map |
| C | Camera |
| H, R, T | Horn, radio, call your car |

On a phone the game shows touch buttons. The graphics level (Low, Medium, High, Ultra) is under "Controls and settings". The game never changes it by itself.

## Folders

| Folder | What is in it |
|---|---|
| `game/` | The whole game. This folder alone is enough to play or host it. |
| `game/js/campus.js` | The college: walls, galleries, stairs, washrooms, grounds. `rooms.js` has the classrooms and canteen, `props.js` and `parked.js` the small things, `plants.js`, `flags.js` and `wind.js` the outdoors. |
| `game/js/hero.js`, `people.js` | The main character, and how people move |
| `game/js/rides.js`, `vehicles.js` | The modelled car and motorbike, and the older vehicles |
| `game/js/campusmat.js`, `sky.js`, `gfx.js` | Surfaces, sunlight and picture quality |
| `tools/tests/` | Automatic checks that play the game in a hidden browser |
| `tools/character/`, `people/`, `vehicles/`, `plants/`, `campus/`, `map/` | The scripts that made the data files. You do not need them to play. |

## Tests

```
npm install
npx playwright install chromium
npm test
```

This walks set routes through the campus, opens every classroom door, checks the camera against walls, and starts the phone version. Results and pictures go into `shots/`. It takes a few minutes. Other checks, run from this folder:

```
node tools/tests/quality.js game        the graphics level never changes by itself
bash tools/tests/slide.sh game          feet stay still on the ground
node tools/tests/time.js game 1         time per frame at four places (0 Low, 1 Medium, 2 High, 3 Ultra)
bash tools/tests/fixed.sh now 1         pictures from ten fixed camera places
```

## Rebuilding the data

Only needed if you change a model. Run the scripts from this folder. The vehicles need only `pip install numpy manifold3d bpy`:

```
cd tools/vehicles
python3 car.py && python3 bike.py && LOD=.4 python3 car.py && LOD=.22 python3 bike.py && bash pack.sh
```

The other scripts read source material that is not in this repository because of its size. Put it in `src/`: the Microsoft Rocketbox library in `src/microsoft-rocketbox`, the CMU motion files in `src/bvh`, and the Poly Haven models in `src/plants`. The character's face also needs the owner's own photo, which is left out on purpose.

## Known limits

- Speed has been measured only on a computer without a graphics chip, so the real frame rate on a laptop or phone is not known yet.
- The sides and back of the character's head are a guess from one front photo.
- Trees look a little coarse at middle distance.
- Vehicles outside the campus still use older, simpler models.
- Room contents, some partitions, the parked motorbikes and other details not visible in the reference photos are guesses.

## Licences

See [LICENCES.md](LICENCES.md).
