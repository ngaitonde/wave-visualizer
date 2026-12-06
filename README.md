# Wave Visualizer

An interactive introduction to waves, sound and simple electronics, written for middle-school students (roughly 6th grade and up). Students learn by changing things and watching what happens: moving sliders, dragging parts of the graph, listening to tones and watching charge flow around a circuit.

## What's inside

The app has five topics, each with a live graph, controls, guided tutorials and challenges, plus an About page.

| Topic | Covers |
|---|---|
| Wave basics | Amplitude, frequency, period, phase, sine and cosine. A rotating-point circle sits next to the graph on the same vertical scale, showing where sine and cosine come from. A "real sound" mode plays the wave so pitch and loudness can be heard. |
| Mixing waves | Superposition, constructive and destructive interference, intersections, beats, and why simple frequency ratios (octaves, fifths) sound consonant. |
| Resistor | Ohm's law (I = V ÷ R) with a DC battery or an AC supply, with charges animated around the circuit. |
| Capacitor | Charging and discharging through a resistor, and the time constant τ = R × C. |
| RC filter | A resistor and capacitor as a low-pass filter: cutoff frequency, gain, phase lag, the frequency response, and how a square wave is smoothed. |

### Ways to learn

- **Guided tutorials (18).** Each one explains an idea and then asks the student to change something, for example "drag Phase to 90°". The relevant control is highlighted, the app detects when the step is done, and then explains the result. Some steps are short multiple-choice questions. Every interactive step has a hint, and tutorials also offer "Show me", which performs the step.
- **Challenges (25).** Harder, open-ended goals with no step-by-step help, such as making two waves cancel, finding the note E5, getting 60 mA from 3 V, or designing a filter with its cutoff at middle C. Each is marked Easy, Medium or Hard and checked automatically. Hints are available, but there is no "Show me".
- **Direct manipulation.** On the Wave basics graph you can drag the point around the circle to move through time, drag the dashed amplitude lines, and drag the handle at the end of one cycle to change the frequency.
- **Sound.** Waves can be played through the speakers. Turn the volume down a little first.

Tutorial and challenge progress is saved in the browser's localStorage on that device.

## Running it

The app is a single page (`index.html`) with no build step and no dependencies.

- **Open the file.** Open `index.html` in a current browser. Everything works; no usage metrics are collected.
- **Run the server.** `node server.js` (Node 18 or later, no `npm install` needed), then open <http://localhost:8080>. This serves the page, collects anonymous usage metrics, and exposes them on port 9100 at `/metrics`.
- **Use Docker.** `docker compose up --build`. The `Dockerfile` runs `server.js`; `docker-compose.yml` publishes the app on `${HOST_PORT}` and marks port 9100 for Prometheus scraping.

It works with a mouse or a touchscreen.

## Project layout

```
index.html          the app: styles, graphs, sound, tutorials, challenges, About page
server.js           small Node server: serves the page, collects usage events, exposes metrics
Dockerfile          runs server.js
docker-compose.yml  runs the container
README.md           this file
```

## Usage metrics

When the app is served by `server.js`, the page sends small anonymous events to `POST /api/events`. The server aggregates them into Prometheus metrics at `http://<host>:9100/metrics`, which any Prometheus-compatible dashboard can chart (on Loop, the project's Metrics page).

| Metric | What it shows |
|---|---|
| `wave_page_views_total` | Page loads |
| `wave_active_users{window="5m"\|"1h"\|"24h"}` | Distinct visitors seen recently |
| `wave_tab_views_total{tab}` | How often each topic is opened |
| `wave_interactions_total{tab, kind}` | Interactions per topic (`slider`, `button`, `graph`, `toggle`) |
| `wave_tutorial_started_total{tutorial}`, `wave_tutorial_completed_total{tutorial}` | Tutorial popularity and completion |
| `wave_tutorial_steps_completed_total{tutorial, step}` | Where students stop within a tutorial |
| `wave_quiz_answers_total{quiz, result}` | Correct and incorrect quiz answers |
| `wave_quizzes_completed_total{quiz, first_try}` | Quizzes completed, and whether on the first attempt |
| `wave_hints_total{item, kind}` | Use of hints and "Show me" |
| `wave_challenge_started_total`, `_solved_total`, `_given_up_total` (`{challenge}`) | Challenge popularity and difficulty |

Privacy: each browser gets a random ID, used only to count active users. It is held in server memory, never logged, and no personal information is collected. Labels accept only topic, tutorial and challenge names that exist in `index.html`, which keeps the number of series small. Counters reset when the server restarts; Prometheus accounts for this.

## Adding a tutorial or challenge

Tutorials and challenges are plain data near the end of `index.html`, in the calls to `lessons('<tab>', [...])` and `challenges('<tab>', [...])`. Each step can have these fields:

| Field | Purpose |
|---|---|
| `say` | Explanation text (HTML allowed). |
| `setup` | Values to set when the step opens, e.g. `{ mode: 'slow', F: 2, P: 0 }`. |
| `do`, `check` | An instruction, and a function that returns `true` once it is done, e.g. `a => a.P === 90`. |
| `ok` | Message shown on success (text, or a function of the current values). |
| `quiz` | `{ q, options, answer, why }` for a multiple-choice question. |
| `hint`, `show` | Hint text, and (tutorials only) the values that "Show me" applies. |
| `glow` | Controls to highlight, e.g. `['F', 'play']`. |

The values a `check` can read, and the controls `glow` can highlight, are listed in each tab's `T.api` object.

## About page

The About page in the app describes the project, how to use it and what is collected. It links to the source code at <https://github.com/ngaitonde/wave-visualizer> and gives a contact address.

## Suggestions for future tutorials

If you have an idea for a new tutorial or challenge, found something confusing, or would like a feature, please email [n.gaitonde@gmail.com](mailto:n.gaitonde@gmail.com).
