<?php
// admin/index.php
require_once '../config/config.php';
?>
<!DOCTYPE html>
<html lang="uz">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Yurak Auskultatsiyasi 3D Simulyator - ESP32</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/dashboard.css">
</head>
<body>
    <div class="app-shell">
        <!-- TOP HUD -->
        <header class="top-hud">
            <div class="brand-group">
                <div class="brand-pulse" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                    </svg>
                </div>
                <div>
                    <h1 class="brand-title">YURAK AUSKULTATSIYASI</h1>
                    <div class="brand-sub">3D Anatomik Telemetriya &amp; Amaliy Imtihon Tizimi</div>
                </div>
            </div>

            <div class="hud-center">
                <div class="mode-selector">
                    <button id="mode-erkin" class="mode-btn active" type="button">Mashq rejimi</button>
                    <button id="mode-imtihon" class="mode-btn" type="button">Imtihon rejimi</button>
                </div>
            </div>

            <div class="hud-actions">
                <div class="conn-pill" id="hm-connection-status">
                    <span class="conn-dot"></span>
                    <span id="conn-text">ULANISH KUTILMOQDA</span>
                </div>
                <button id="enable-audio-btn" class="audio-btn" type="button">Ovozni yoqish</button>
            </div>
        </header>

        <!-- MAIN WORKSPACE -->
        <main class="workspace-grid">
            <!-- LEFT / CENTER: 3D HEART & PCG TELEMETRY -->
            <section class="stage-card">
                <div class="canvas-wrapper">
                    <canvas id="heart-3d-canvas"></canvas>
                    <div id="hotspot-labels-layer" class="hotspot-labels-layer"></div>

                    <!-- 3D View Toggles -->
                    <div class="stage-toolbar">
                        <button id="btn-toggle-ribs" class="tool-chip active" type="button">Ko'krak qafasi</button>
                        <button id="btn-toggle-xray" class="tool-chip active" type="button">X-Ray (Klapanlar)</button>
                        <button id="btn-reset-cam" class="tool-chip" type="button">Kamera tiklash</button>
                        <button id="btn-pan-toggle" class="tool-chip" type="button">Kanal: L+R</button>
                    </div>

                    <!-- Stereo Channel Live Meters -->
                    <div class="stereo-hud">
                        <div class="stereo-row">
                            <span class="stereo-tag left">L</span>
                            <span>Yurak</span>
                            <div class="stereo-meter"><div id="stereo-fill-left" class="stereo-fill left"></div></div>
                        </div>
                        <div class="stereo-row">
                            <span class="stereo-tag right">R</span>
                            <span>Instruktor</span>
                            <div class="stereo-meter"><div id="stereo-fill-right" class="stereo-fill right"></div></div>
                        </div>
                    </div>

                    <!-- Live Contact & Cardiac Cycle Overlay -->
                    <div class="stage-status-overlay">
                        <div id="live-point-pill" class="live-point-pill">
                            <span class="state-orb"></span>
                            <div>
                                <div id="live-point-label" class="live-point-label">SENSOR HOLATI</div>
                                <div id="live-point-title" class="live-point-title">KUTILMOQDA...</div>
                            </div>
                        </div>

                        <div class="phase-badge">
                            <span id="pathology-hud-tag" class="pathology-hud-tag normal">HOLAT: NORMAL</span>
                            <span id="cardiac-phase-label" class="phase-label">DIASTOLA (S2)</span>
                            <span id="cardiac-bpm-val" class="bpm-val">68 BPM</span>
                        </div>
                    </div>
                </div>

                <!-- Live ECG & Phonocardiogram Strip -->
                <div class="telemetry-strip">
                    <div class="telemetry-header">
                        <span>Jonli Telemetriya (EKG &amp; Fonokardiogramma)</span>
                        <div class="telemetry-legend">
                            <span class="legend-item"><span class="legend-dot ecg"></span>EKG Sikli</span>
                            <span class="legend-item"><span class="legend-dot pcg"></span>PCG (.wav tovush to'lqini)</span>
                        </div>
                    </div>
                    <canvas id="pcg-canvas"></canvas>
                </div>
            </section>

            <!-- RIGHT SIDEBAR -->
            <aside class="sidebar-col">
                <!-- PRACTICE MODE SIDEBAR -->
                <div id="erkin-sidebar">
                    <div class="panel-card" style="margin-bottom: 14px;">
                        <h2 class="panel-title">
                            <span>Klinik Holat (Patologiya)</span>
                        </h2>
                        <div class="scenario-grid">
                            <button type="button" class="scenario-btn active" data-scenario="normal">Normal (Sog'lom)</button>
                            <button type="button" class="scenario-btn" data-scenario="aortic_stenosis">Aortal stenoz</button>
                            <button type="button" class="scenario-btn" data-scenario="mitral_regurg">Mitral yetishmovchilik</button>
                            <button type="button" class="scenario-btn" data-scenario="aortic_regurg">Aortal yetishmovchilik</button>
                            <button type="button" class="scenario-btn" data-scenario="mitral_stenosis">Mitral stenoz</button>
                            <button type="button" class="scenario-btn" data-scenario="arrhythmia">Aritmiya (AFib)</button>
                        </div>
                        <div id="scenario-clinical-note" class="scenario-clinical-note"></div>
                    </div>

                    <div class="panel-card" style="margin-bottom: 14px;">
                        <h2 class="panel-title">
                            <span>Anatomik Ma'lumot</span>
                        </h2>
                        <h3 id="anatomy-point-name" class="anatomy-point-name">Nuqtani tanlang</h3>
                        <p id="anatomy-desc" class="anatomy-desc">Manekendagi 5 ta nuqtadan biriga fonendoskopni qo'ying yoki 3D nuqtani bosing.</p>

                        <div class="anatomy-meta">
                            <div class="meta-box">
                                <span>Joylashuvi</span>
                                <strong id="anatomy-location">—</strong>
                            </div>
                            <div class="meta-box">
                                <span>Klapan / Faza</span>
                                <strong id="anatomy-valve">—</strong>
                            </div>
                        </div>

                        <div class="points-list">
                            <div class="point-item" data-point="1">
                                <div class="point-item-left"><span class="point-num">1</span><strong>Aortal</strong></div>
                                <span class="point-status">Kutilmoqda</span>
                            </div>
                            <div class="point-item" data-point="2">
                                <div class="point-item-left"><span class="point-num">2</span><strong>Pulmonal</strong></div>
                                <span class="point-status">Kutilmoqda</span>
                            </div>
                            <div class="point-item" data-point="3">
                                <div class="point-item-left"><span class="point-num">3</span><strong>Erb nuqtasi</strong></div>
                                <span class="point-status">Kutilmoqda</span>
                            </div>
                            <div class="point-item" data-point="4">
                                <div class="point-item-left"><span class="point-num">4</span><strong>Trikuspidal</strong></div>
                                <span class="point-status">Kutilmoqda</span>
                            </div>
                            <div class="point-item" data-point="5">
                                <div class="point-item-left"><span class="point-num">5</span><strong>Mitral</strong></div>
                                <span class="point-status">Kutilmoqda</span>
                            </div>
                        </div>

                        <div class="practice-controls">
                            <span style="font-size: 12px; color: var(--text-muted);">Tinglash tezligi:</span>
                            <div class="speed-pills">
                                <button type="button" class="speed-btn" data-rate="0.7">0.7x (Sekin)</button>
                                <button type="button" class="speed-btn active" data-rate="1">1.0x (Normal)</button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- EXAM MODE SIDEBAR -->
                <div id="imtihon-sidebar" style="display: none;">
                    <div class="panel-card" style="margin-bottom: 14px;">
                        <h2 class="panel-title">
                            <span>Amaliy Imtihon</span>
                        </h2>

                        <div class="exam-type-tabs">
                            <button type="button" class="exam-type-btn active" data-exam-type="points">1. Nuqtalarni topish</button>
                            <button type="button" class="exam-type-btn" data-exam-type="diag">2. Tashxis qo'yish</button>
                        </div>

                        <div id="exam-points-box">
                            <div class="exam-stepper">
                                <div class="step-pill">1. Aort</div>
                                <div class="step-pill">2. Pulm</div>
                                <div class="step-pill">3. Erb</div>
                                <div class="step-pill">4. Trik</div>
                                <div class="step-pill">5. Mitr</div>
                            </div>

                            <div class="exam-status-box">
                                <div id="exam-task-counter">Topshiriq: 1 / 5</div>
                                <p id="exam-status-text">Fonendoskopni kerakli nuqtaga joylashtiring</p>
                                <div id="exam-feedback" class="exam-feedback"></div>
                            </div>

                            <div id="exam-final-result" style="display: none;">
                                <div class="score-title"><span id="exam-score-val">0</span></div>
                                <div class="score-stats">
                                    <div>To'g'ri <strong id="exam-correct-val" class="stat-correct">0</strong></div>
                                    <div>Xato <strong id="exam-mistake-val" class="stat-wrong">0</strong></div>
                                </div>
                                <button id="restart-exam-btn" class="exam-btn-primary" type="button">Qayta topshirish</button>
                            </div>
                        </div>

                        <div id="exam-diag-box" style="display: none;">
                            <div class="exam-status-box" style="margin-bottom: 10px;">
                                <div id="diag-score-summary" style="font-size: 13px; font-weight: 700; color: #c084fc; margin-bottom: 4px;">Natija: 0 / 0</div>
                                <p style="margin: 0; font-size: 13px; color: #cbd5e1;">Barcha nuqtalarni tinglab chiqing va qaysi klinik holat ekanligini tanlang:</p>
                            </div>

                            <div class="diag-options-grid">
                                <button type="button" class="diag-option-btn" data-diag="normal">Normal (Sog'lom yurak)</button>
                                <button type="button" class="diag-option-btn" data-diag="aortic_stenosis">Aortal stenoz</button>
                                <button type="button" class="diag-option-btn" data-diag="mitral_regurg">Mitral yetishmovchilik (Regurgitatsiya)</button>
                                <button type="button" class="diag-option-btn" data-diag="aortic_regurg">Aortal yetishmovchilik (Regurgitatsiya)</button>
                                <button type="button" class="diag-option-btn" data-diag="mitral_stenosis">Mitral stenoz</button>
                                <button type="button" class="diag-option-btn" data-diag="arrhythmia">Miltillovchi aritmiya (AFib)</button>
                            </div>

                            <div id="diag-feedback" class="exam-feedback"></div>
                            <button id="diag-next-btn" class="exam-btn-primary" type="button" style="display: none; margin-top: 10px;">Keyingi klinik holat</button>
                        </div>
                    </div>
                </div>

                <!-- REAL-TIME VALVES MATRIX -->
                <div class="panel-card">
                    <h2 class="panel-title">
                        <span>Klapanlar Dinamikasi</span>
                    </h2>
                    <div class="valves-grid">
                        <div class="valve-card" data-valve="aortic">
                            <span class="valve-name">Aortal</span>
                            <span class="valve-state-tag">YOPIQ</span>
                        </div>
                        <div class="valve-card" data-valve="pulmonary">
                            <span class="valve-name">Pulmonal</span>
                            <span class="valve-state-tag">YOPIQ</span>
                        </div>
                        <div class="valve-card" data-valve="tricuspid">
                            <span class="valve-name">Trikuspidal</span>
                            <span class="valve-state-tag">OCHIQ</span>
                        </div>
                        <div class="valve-card" data-valve="mitral">
                            <span class="valve-name">Mitral</span>
                            <span class="valve-state-tag">OCHIQ</span>
                        </div>
                    </div>
                </div>

                <!-- EVENT HISTORY -->
                <div class="panel-card">
                    <h2 class="panel-title">
                        <span>Oxirgi Sensor Voqealari</span>
                    </h2>
                    <div class="hm-history">
                        <table class="hm-table">
                            <thead>
                                <tr>
                                    <th>VAQT</th>
                                    <th>VOQEA</th>
                                </tr>
                            </thead>
                            <tbody id="hm-history-body">
                                <tr>
                                    <td colspan="2" style="text-align: center; padding: 20px; color: var(--text-dim);">
                                        Ma'lumotlar yuklanmoqda...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </aside>
        </main>
    </div>

    <div id="toast-stack" class="toast-stack"></div>

    <script src="assets/three.min.js"></script>
    <script src="assets/heart3d.js"></script>
    <script src="assets/app.js"></script>
</body>
</html>
