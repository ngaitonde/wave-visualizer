# 🌊 Wave Lab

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

- **Quickest:** open `index.html` in any modern browser (Chrome, Edge, Safari or Firefox).
- **With Docker:** `docker compose up --build`, then open the port shown. The included `Dockerfile` serves the page with nginx, and `docker-compose.yml` publishes it on `${HOST_PORT}`.

Works with a mouse or a touchscreen (tablets included).

## Project layout

```
index.html          the whole app: styles, graphs, sound, tutorials and challenges
Dockerfile          serves index.html with nginx
docker-compose.yml  runs the container
README.md           this file
```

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

## 💌 Suggestions for future tutorial topics

Have an idea for a new lesson or challenge, such as a topic your student is curious about, something that was confusing, or a feature that would help? Please send an email to **[n.gaitonde@gmail.com](mailto:n.gaitonde@gmail.com)**.

Some ideas already on the list:

- Inductors and LC circuits (resonance, like tuning a radio)
- Building a square wave from sine waves (Fourier series)
- Sampling and digital audio (why CDs use 44,100 samples per second)
- Light and color as waves; the electromagnetic spectrum
- Standing waves on a guitar string and in an organ pipe
- High-pass and band-pass filters (bass and treble controls)
