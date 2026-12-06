# 🌊 Wave Visualizer

An interactive, hands-on way to learn about **waves, sound and simple electronics**. It was made for curious middle-school students (around 6th grade and up), and grown-ups who want to refresh the basics are welcome too.

Instead of reading formulas, students **drag sliders, grab parts of the graph, listen to real tones and watch circuits come alive** until they figure out the rules for themselves.

---

## What's inside

The app has five tabs. Each one has a live graph, sliders, guided tutorials and challenges.

| Tab | What you explore |
|---|---|
| 〰️ **Wave Basics** | Amplitude, frequency, period, phase, sine vs. cosine. A spinning-dot circle sits next to the graph (same scale), showing where sine and cosine come from. Switch to *Real sound* to hear pitch and loudness. |
| ➕ **Mix Waves** | Adding two waves together (superposition), constructive and destructive interference, where waves cross (intersections), beats, and why some notes sound good together (octaves, fifths). |
| 🔌 **Resistor** | Ohm's Law (I = V ÷ R) with a battery (DC) or a wall-socket-style supply (AC). Animated charges flow around the circuit. |
| 🔋 **Capacitor** | Charging and discharging a capacitor through a resistor, and the time constant τ = R × C ("the bucket and the hose"). |
| 🎚️ **RC Filter** | A resistor and capacitor working as a low-pass filter: cutoff frequency, gain, phase lag, frequency response, and how a square wave gets smoothed. |

### Ways to learn

- **📖 Guided tutorials** (18 lessons). Each lesson explains one idea, then asks the student to change something ("drag Phase to 90°"). The right control glows, the app checks when it's done, and then explains what just happened. Some steps are short quizzes.
  - **💡 Hint** is available on every interactive step and quiz.
  - **🪄 Show me** appears after a hint and does the step for you, so nobody gets stuck.
- **🏆 Challenges** (25 puzzles). These are harder goals with no step-by-step help, such as *Make silence*, *Find the note E5*, *Get 60 mA from 3 V* or *Design a filter with its cutoff at middle C*. Each one is rated ⭐ to ⭐⭐⭐ and checked automatically. The header keeps a running trophy count.
- **✋ Direct manipulation**. On the Wave Basics graph you can:
  - drag the **orange dot** around the circle to move through time,
  - drag the **green dashed lines** to change the amplitude,
  - drag the **purple handle** to stretch or shrink one cycle (changing the frequency).
- **🔊 Real sound**. Hear the waves you build. *Please turn the volume down a little before pressing Play.*

Progress on tutorials and challenges is saved in the browser (localStorage) on that device.

---

## Running it

It's a single, self-contained web page (`index.html`) with no build step and no dependencies.

- **Quickest:** open `index.html` in any modern browser (Chrome, Edge, Safari or Firefox). Everything works, but no usage metrics are collected.
- **With the server:** `node server.js` (Node 18+, no `npm install` needed), then open <http://localhost:8080>. This serves the page, collects anonymous usage metrics, and exposes them on port 9100 at `/metrics`.
- **With Docker:** `docker compose up --build`. The `Dockerfile` runs `server.js`, and `docker-compose.yml` publishes the app on `${HOST_PORT}` and marks port 9100 for Prometheus scraping.

Works with a mouse or a touchscreen (tablets included).

## Project layout

```
index.html          the whole app: styles, graphs, sound, tutorials, challenges, About page
server.js           tiny Node server: serves the page, collects usage events, exposes metrics
Dockerfile          runs server.js
docker-compose.yml  runs the container
README.md           this file
```

## Usage metrics

When the app is served by `server.js`, the page sends small anonymous events to `POST /api/events`. The server turns them into Prometheus metrics at `http://<host>:9100/metrics`, which you can chart on any Prometheus-compatible dashboard (on Loop, use the project's **Metrics** page).

| Metric | What it tells you |
|---|---|
| `wave_page_views_total` | Page loads |
| `wave_active_users{window="5m"\|"1h"\|"24h"}` | Distinct visitors seen recently |
| `wave_tab_views_total{tab}` | Which tabs are opened most |
| `wave_interactions_total{tab, kind}` | Which tabs are most interacted with (`slider`, `button`, `graph`, `toggle`) |
| `wave_tutorial_started_total{tutorial}` / `wave_tutorial_completed_total{tutorial}` | Most popular guided tutorials, and how many are finished |
| `wave_tutorial_steps_completed_total{tutorial, step}` | Where students drop off inside a tutorial |
| `wave_quiz_answers_total{quiz, result}` | Right and wrong quiz answers |
| `wave_quizzes_completed_total{quiz, first_try}` | Quizzes completed, and whether on the first try |
| `wave_hints_total{item, kind}` | How often 💡 Hint and 🪄 Show me are used |
| `wave_challenge_started_total` / `_solved_total` / `_given_up_total` `{challenge}` | Challenge popularity and difficulty |

**Privacy:** each browser gets a random ID, used only to count active users. It's kept in server memory, never logged, and nothing personal is collected. Labels only accept tab, tutorial and challenge names that exist in `index.html`, so the number of series stays small. Counters restart from zero when the server restarts; Prometheus handles this.

### Adding a tutorial or challenge

Lessons and challenges are plain data near the bottom of `index.html`, in the calls to `lessons('<tab>', [...])` and `challenges('<tab>', [...])`. Each step can have these fields:

| Field | Purpose |
|---|---|
| `say` | Explanation text (HTML allowed). |
| `setup` | Values to set when the step opens, e.g. `{ mode: 'slow', F: 2, P: 0 }`. |
| `do` + `check` | An instruction, plus a function that returns `true` once it's done, e.g. `a => a.P === 90`. |
| `ok` | Message shown on success (text, or a function of the current values). |
| `quiz` | `{ q, options, answer, why }` for a multiple-choice question. |
| `hint` / `show` | Hint text, and (tutorials only) the values that **🪄 Show me** applies. |
| `glow` | Controls to highlight, e.g. `['F', 'play']`. |

The values a `check` can read, and the controls `glow` can highlight, are listed in each tab's `T.api` object.

---

## About page

The **ℹ️ About** tab in the app explains what Wave Visualizer is, how to use it and how privacy works. It links to the source code at <https://github.com/ngaitonde/wave-visualizer> and has a contact email.

## 💌 Suggestions for future tutorial topics

Have an idea for a new lesson or challenge, such as a topic your student is curious about, something that was confusing, or a feature that would help? Please send an email to **[n.gaitonde@gmail.com](mailto:n.gaitonde@gmail.com)**.
