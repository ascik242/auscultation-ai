# Auscultation AI — ESP32 3D Heart Auscultation Simulator

Real-time **3D Anatomical Heart Auscultation & Clinical Exam Platform** built with **Three.js**, **Web Audio API**, and **PHP + MySQL** for ESP32 medical mannequin hardware.

## Features

- **Procedural 3D Anatomical Heart (`Three.js`)**:
  - Independently animated 4 chambers (LA, RA, LV, RV), great vessels, coronary arteries, and thoracic ribcage overlay.
  - 4 hinged heart valves (**Aortic**, **Pulmonary**, **Tricuspid**, **Mitral**) opening and closing in sync with systole/diastole.
  - **5 Auscultation Hotspots**: `1. Aortal`, `2. Pulmonal`, `3. Erb nuqtasi`, `4. Trikuspidal`, `5. Mitral` with automatic camera fly-to focus and X-Ray mode.
- **Audio-Reactive & Live Telemetry**:
  - Real-time **Phonocardiogram (PCG)** & **ECG** oscilloscope canvas driven by Web Audio `AnalyserNode`.
  - Stereo channel separation (`L`: heart sounds, `R`: Uzbek AI instructor voice in exam mode, or `L+R` in practice mode).
- **6 Clinical Scenarios (Normal & Pathologies)**:
  - `Normal`, `Aortal stenoz`, `Mitral yetishmovchilik`, `Aortal yetishmovchilik`, `Mitral stenoz`, and `Miltillovchi aritmiya (AFib)` with reverse regurgitant blood-flow jets, stenotic valve limits, irregular AFib rhythm, and synchronized Web Audio murmur synthesis.
- **2-Stage Practical Exam**:
  1. **Nuqtalarni topish**: Voice-guided 5-point auscultation exam.
  2. **Tashxis qo'yish**: Blind clinical diagnosis exam across all 6 scenarios.
- **Mobile Responsive**: Portrait-adaptive 3D FOV, touch-drag orbit support, and responsive telemetry layout.

## Setup (Hosting / Production)

1. Import `database.sql` into MySQL and run `setup_db.php` once to create the `health_events` table.
2. Copy `config/database.example.php` to `config/database.php` and configure your MySQL credentials.
3. Point your web server root to this directory (Apache `mod_rewrite` uses `.htaccess` for `/api/health/`, `/api/events/`, `/api/contact/`).
4. Configure your ESP32 device to send JSON `POST` events to `/api/health/`:
   ```json
   {
     "device": "ESP32_01",
     "contact": 1,
     "event": "point1_closed"
   }
   ```
5. Open `/admin/` (or `/`) in a browser.

## Local Demo (Without MySQL / ESP32)

Start a local PHP server and open `admin/preview.html`:

```bash
php -S 127.0.0.1:8080 -t .
```

Then visit `http://127.0.0.1:8080/admin/preview.html` to test the 3D heart, pathologies, audio synthesis, and exam modes using the built-in sensor simulator bar.
