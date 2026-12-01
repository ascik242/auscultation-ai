/**
 * ESP32 Heart Auscultation Telemetry, Pathology Synthesizer & Exam Controller
 */
(function () {
    'use strict';

    const POINT_META = {
        1: {
            name: 'Aortal',
            location: "2-qovurg'alar oralig'i, to'sh suyagining o'ng cheti",
            valve: 'Aortal klapan (S2)',
            desc: "Chap qorinchadan aortaga chiqadigan qon oqimi va yarimoysimon klapanning yopilish (S2) tovushi eng aniq eshitiladi."
        },
        2: {
            name: 'Pulmonal',
            location: "2-qovurg'alar oralig'i, to'sh suyagining chap cheti",
            valve: 'Pulmonal klapan (S2)',
            desc: "O'pka arteriyasi klapani yopilishi hamda o'ng qorincha chiqish yo'lidagi tovushlar aniq eshitiladi."
        },
        3: {
            name: 'Erb nuqtasi',
            location: "3-qovurg'alar oralig'i, to'sh suyagining chap cheti",
            valve: 'Aortal & Pulmonal proyeksiya',
            desc: "Yurak asosi va ikkala yarimoysimon klapan tovushlari muvozanatli eshitiladigan qo'shimcha auskultatsiya nuqtasi."
        },
        4: {
            name: 'Trikuspidal',
            location: "4–5-qovurg'alar oralig'i, chap pastki sternal chet",
            valve: 'Uch tabaqali klapan (S1)',
            desc: "O'ng bo'lmacha va o'ng qorincha orasidagi klapan ochilib-yopilishi (S1) hamda o'ng yurak tovushlari eshitiladi."
        },
        5: {
            name: 'Mitral',
            location: "5-qovurg'alar oralig'i, chap o'rta o'mrov chizig'i",
            valve: 'Ikki tabaqali klapan (S1)',
            desc: "Yurak cho'qqisida (apex) chap qorincha qisqarishi va mitral klapan yopilishi (S1) eng kuchli eshitiladi."
        }
    };

    const SCENARIO_META = {
        normal: {
            key: 'normal',
            name: "Normal (Sog'lom)",
            short: 'Normal',
            primaryPoint: 1,
            summary: "Klapanlar to'liq ochilib-yopiladi, S1 va S2 tovushlari aniq, shovqin yo'q (72 BPM).",
            bestPoints: 'Barcha 5 ta nuqta toza',
            pointGains: { 1: 1.0, 2: 1.0, 3: 1.0, 4: 1.0, 5: 1.0 }
        },
        aortic_stenosis: {
            key: 'aortic_stenosis',
            name: 'Aortal stenoz',
            short: 'Aortal stenoz',
            primaryPoint: 1,
            summary: "Aortal klapan tor ochiladi (~34%). Sistolada kuchli crescendo-decrescendo (romb) shovqin va aortada tez turbulent oqim.",
            bestPoints: '1-nuqta (Aortal) va 3-nuqta (Erb)',
            pointGains: { 1: 1.30, 2: 0.60, 3: 1.05, 4: 0.50, 5: 0.45 }
        },
        mitral_regurg: {
            key: 'mitral_regurg',
            name: 'Mitral yetishmovchilik',
            short: 'Mitral regurg.',
            primaryPoint: 5,
            summary: "Sistolada mitral klapan to'liq yopilmaydi: chap qorinchadan bo'lmachaga teskari oqim qaytadi va pansistolik shovqin eshitiladi.",
            bestPoints: '5-nuqta (Mitral / cho\'qqi)',
            pointGains: { 1: 0.45, 2: 0.50, 3: 0.70, 4: 0.60, 5: 1.35 }
        },
        aortic_regurg: {
            key: 'aortic_regurg',
            name: 'Aortal yetishmovchilik',
            short: 'Aortal regurg.',
            primaryPoint: 3,
            summary: "Diastolada aortal klapan jipslashmaydi: aortadan chap qorinchaga teskari oqim qaytib, erta diastolik shovqin hosil qiladi.",
            bestPoints: '3-nuqta (Erb) va 1-nuqta (Aortal)',
            pointGains: { 1: 1.05, 2: 0.55, 3: 1.35, 4: 0.55, 5: 0.45 }
        },
        mitral_stenosis: {
            key: 'mitral_stenosis',
            name: 'Mitral stenoz',
            short: 'Mitral stenoz',
            primaryPoint: 5,
            summary: "Diastolada mitral klapan tor ochiladi (~35%), chap bo'lmacha kengayadi va past chastotali diastolik g'uvillash eshitiladi.",
            bestPoints: '5-nuqta (Mitral / cho\'qqi)',
            pointGains: { 1: 0.45, 2: 0.45, 3: 0.55, 4: 0.50, 5: 1.35 }
        },
        arrhythmia: {
            key: 'arrhythmia',
            name: 'Miltillovchi aritmiya',
            short: 'Aritmiya (AFib)',
            primaryPoint: 5,
            summary: "Bo'lmachalar tartibsiz titraydi (P-to'lqin yo'q), qorinchalar notekis RR intervallarda tez-tez qisqaradi (74–146 BPM).",
            bestPoints: 'Barcha nuqtalarda notekis ritm',
            pointGains: { 1: 1.0, 2: 1.0, 3: 1.05, 4: 1.0, 5: 1.20 }
        }
    };

    const SOUND_FILES = {
        1: 'sounds/sound_1.wav',
        2: 'sounds/sound_2.wav',
        3: 'sounds/sound_3.wav',
        4: 'sounds/sound_4.wav',
        5: 'sounds/sound_5.wav'
    };

    const EXAM_AUDIO = {
        1: { task: '', correct: 'imtihon rejim/correct_1.wav', wrong: 'imtihon rejim/wrong_1.wav' },
        2: { task: 'imtihon rejim/task_2.wav', correct: 'imtihon rejim/correct_2.wav', wrong: 'imtihon rejim/wrong_2.wav' },
        3: { task: 'imtihon rejim/task_3.wav', correct: 'imtihon rejim/correct_3.wav', wrong: 'imtihon rejim/wrong_3.wav' },
        4: { task: 'imtihon rejim/task_4.wav', correct: 'imtihon rejim/correct_4.wav', wrong: 'imtihon rejim/wrong_4.wav' },
        5: { task: 'imtihon rejim/task_5.wav', correct: 'imtihon rejim/correct_5.wav', wrong: 'imtihon rejim/wrong_5.wav' }
    };

    const EXAM_RESULTS = {
        100: 'imtihon rejim/score_100.wav',
        80: 'imtihon rejim/score_80.wav',
        60: 'imtihon rejim/score_60.wav',
        fail: 'imtihon rejim/fail.wav',
        start: 'imtihon rejim/start.wav'
    };

    // Core State
    let currentMode = 'erkin'; // 'erkin' | 'imtihon'
    let currentExamType = 'points'; // 'points' | 'diag'
    let currentScenario = 'normal';
    let audioEnabled = false;
    let heartPanMode = 'stereo'; // 'stereo' (0, both ears in practice) | 'left' (-1, strict left ear)
    let audioCtx = null;
    let heartInputBus = null;
    let leftPanner = null;
    let rightPanner = null;
    let leftAnalyser = null;
    let rightAnalyser = null;
    let noiseBuffer = null;
    let playbackRate = 1.0;

    const activeHeartAudios = {}; // contactId -> { audio, source }
    let activeExamAudio = null;   // { audio, source }

    let hasInitializedPoll = false;
    let lastKnownEventId = null;
    let isFetching = false;
    let latestContactId = null;
    let latestState = 'unknown';
    const visitedPoints = new Set();

    // Point-Finding Exam State
    const examOrder = [1, 2, 3, 4, 5];
    let examState = 'IDLE';
    let examScore = 0;
    let examMistakes = 0;
    let currentTask = 0;
    let examFirstAttemptCorrect = true;
    let currentTargetId = null;
    let examRunning = false;
    let processingAnswer = false;
    let taskOutcomes = {};

    // Diagnostic Exam State
    let diagSecretScenario = 'aortic_stenosis';
    let diagTotalAsked = 0;
    let diagCorrectCount = 0;
    let diagAnswered = false;

    function showToast(message, type = 'info') {
        const stack = document.getElementById('toast-stack');
        if (!stack) return;
        const el = document.createElement('div');
        el.className = `toast ${type === 'warn' ? 'warn' : ''}`;
        el.textContent = message;
        stack.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(8px)';
            el.style.transition = 'all 0.25s ease';
            setTimeout(() => el.remove(), 260);
        }, 3800);
    }

    // 3D Heart Viewer Init
    const canvas3d = document.getElementById('heart-3d-canvas');
    const labelsLayer = document.getElementById('hotspot-labels-layer');
    let heart3D = null;

    if (canvas3d && typeof window.Heart3DViewer === 'function') {
        heart3D = new window.Heart3DViewer(canvas3d, labelsLayer, {
            onHotspotClick: (pointId) => {
                if (currentMode === 'erkin' || (currentMode === 'imtihon' && currentExamType === 'diag')) {
                    triggerLocalPreview(pointId);
                }
            },
            onPhaseChange: updateValvesAndPhaseUI,
            onBeat: (beatType, bpm) => {
                triggerSynthBeat(beatType, bpm);
            }
        });
    }

    // Web Audio Init + Compressor + Pink Noise Buffer for Realistic Murmurs
    function initAudioContext() {
        if (audioCtx) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioCtx();

        const compressor = audioCtx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, audioCtx.currentTime);
        compressor.knee.setValueAtTime(18, audioCtx.currentTime);
        compressor.ratio.setValueAtTime(4, audioCtx.currentTime);
        compressor.attack.setValueAtTime(0.005, audioCtx.currentTime);
        compressor.release.setValueAtTime(0.15, audioCtx.currentTime);

        heartInputBus = audioCtx.createGain();
        heartInputBus.gain.value = 1.0;

        leftPanner = audioCtx.createStereoPanner();
        updateHeartPan();

        leftAnalyser = audioCtx.createAnalyser();
        leftAnalyser.fftSize = 512;
        leftAnalyser.smoothingTimeConstant = 0.72;

        heartInputBus.connect(compressor);
        compressor.connect(leftPanner);
        leftPanner.connect(leftAnalyser);
        leftAnalyser.connect(audioCtx.destination);

        rightPanner = audioCtx.createStereoPanner();
        rightPanner.pan.value = 1; // O'ng quloq: AI instruktor
        rightAnalyser = audioCtx.createAnalyser();
        rightAnalyser.fftSize = 256;
        rightAnalyser.smoothingTimeConstant = 0.75;
        rightPanner.connect(rightAnalyser);
        rightAnalyser.connect(audioCtx.destination);

        // 2-second pink-filtered noise buffer for realistic valvular murmurs
        const len = audioCtx.sampleRate * 2;
        noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.997 * b0 + white * 0.029;
            b1 = 0.985 * b1 + white * 0.032;
            b2 = 0.950 * b2 + white * 0.048;
            data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.22) * 1.6));
        }
    }

    function updateHeartPan() {
        if (!leftPanner || !audioCtx) return;
        const forceLeft = (currentMode === 'imtihon' && currentExamType === 'points') || heartPanMode === 'left';
        leftPanner.pan.setValueAtTime(forceLeft ? -1 : 0, audioCtx.currentTime);
    }

    function ensureAudioUnlocked() {
        initAudioContext();
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        if (!audioEnabled) {
            audioEnabled = true;
            const btn = document.getElementById('enable-audio-btn');
            if (btn) {
                btn.classList.add('enabled');
                btn.textContent = 'Ovoz faol';
            }
        }
    }

    function isSynthActive() {
        return audioEnabled &&
            currentScenario !== 'normal' &&
            latestState === 'closed' &&
            Boolean(latestContactId) &&
            !(currentMode === 'imtihon' && currentExamType === 'points');
    }

    // Frame-locked Web Audio Heart Sound & Murmur Synthesizer (Demo / Pathology)
    function triggerSynthBeat(beatType, bpm) {
        if (!isSynthActive() || !audioCtx || !heartInputBus) return;
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
            return;
        }

        const t = audioCtx.currentTime;
        const scen = SCENARIO_META[currentScenario] || SCENARIO_META.normal;
        const pointGain = scen.pointGains[latestContactId] ?? 0.7;
        const cycleSec = 60 / Math.max(48, (bpm || 75) * playbackRate);

        // 1. S1 ("Lub") or S2 ("Dub") audible chest-piece thump (70-360 Hz for all speakers)
        const osc = audioCtx.createOscillator();
        const thumpGain = audioCtx.createGain();
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(beatType === 'S1' ? 380 : 460, t);

        const baseLoudness = 0.85 * Math.max(0.65, Math.min(1.2, pointGain));
        if (beatType === 'S1') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(140, t);
            osc.frequency.exponentialRampToValueAtTime(56, t + 0.11);
            thumpGain.gain.setValueAtTime(0.001, t);
            thumpGain.gain.linearRampToValueAtTime(baseLoudness, t + 0.012);
            thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
            osc.connect(lp);
            lp.connect(thumpGain);
            thumpGain.connect(heartInputBus);
            osc.start(t);
            osc.stop(t + 0.15);
        } else {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(190, t);
            osc.frequency.exponentialRampToValueAtTime(78, t + 0.085);
            thumpGain.gain.setValueAtTime(0.001, t);
            thumpGain.gain.linearRampToValueAtTime(baseLoudness * 0.88, t + 0.01);
            thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
            osc.connect(lp);
            lp.connect(thumpGain);
            thumpGain.connect(heartInputBus);
            osc.start(t);
            osc.stop(t + 0.12);
        }

        // 2. Pathological Murmur Envelope synchronized to S1 or S2
        if (!noiseBuffer) return;

        const playMurmur = (startOffset, duration, peakGain, freqHz, qVal, shape) => {
            const src = audioCtx.createBufferSource();
            src.buffer = noiseBuffer;
            src.loop = true;

            const bp = audioCtx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(freqHz, t + startOffset);
            bp.Q.setValueAtTime(qVal, t + startOffset);

            const g = audioCtx.createGain();
            const st = t + startOffset;
            const amp = Math.max(0.08, peakGain * pointGain);

            g.gain.setValueAtTime(0.0001, st);
            if (shape === 'diamond') {
                g.gain.linearRampToValueAtTime(amp, st + duration * 0.48);
                g.gain.exponentialRampToValueAtTime(0.001, st + duration);
            } else if (shape === 'plateau') {
                g.gain.linearRampToValueAtTime(amp, st + 0.025);
                g.gain.setValueAtTime(amp * 0.92, st + duration - 0.035);
                g.gain.exponentialRampToValueAtTime(0.001, st + duration);
            } else if (shape === 'decrescendo') {
                g.gain.linearRampToValueAtTime(amp, st + 0.02);
                g.gain.exponentialRampToValueAtTime(0.001, st + duration);
            } else if (shape === 'rumble') {
                g.gain.linearRampToValueAtTime(amp * 0.85, st + duration * 0.35);
                g.gain.linearRampToValueAtTime(amp, st + duration * 0.85);
                g.gain.exponentialRampToValueAtTime(0.001, st + duration);
            }

            src.connect(bp);
            bp.connect(g);
            g.connect(heartInputBus);
            src.start(st, Math.random() * 0.8);
            src.stop(st + duration + 0.02);
        };

        const sysDur = Math.max(0.18, cycleSec * 0.30);
        const diaDur = Math.max(0.22, cycleSec * 0.46);

        if (currentScenario === 'aortic_stenosis' && beatType === 'S1') {
            playMurmur(0.04, sysDur, 0.62, 380, 1.2, 'diamond');
        } else if (currentScenario === 'mitral_regurg' && beatType === 'S1') {
            playMurmur(0.02, sysDur, 0.55, 520, 1.05, 'plateau');
        } else if (currentScenario === 'aortic_regurg' && beatType === 'S2') {
            playMurmur(0.02, diaDur * 0.82, 0.54, 580, 1.1, 'decrescendo');
        } else if (currentScenario === 'mitral_stenosis' && beatType === 'S2') {
            playMurmur(0.07, diaDur * 0.78, 0.62, 210, 1.3, 'rumble');
        }
    }

    function stopHeartAudio(contactId) {
        const entry = activeHeartAudios[contactId];
        if (!entry) return;
        try {
            entry.audio.pause();
            entry.audio.currentTime = 0;
            if (entry.source) entry.source.disconnect();
        } catch (e) {
            console.warn(e);
        }
        delete activeHeartAudios[contactId];
    }

    function stopAllHeartAudios() {
        Object.keys(activeHeartAudios).forEach((id) => stopHeartAudio(id));
    }

    function playHeartAudio(contactId) {
        if (!audioEnabled || !SOUND_FILES[contactId]) return;
        stopHeartAudio(contactId);

        // Pathological scenarios (when not in point-finding exam) use real-time synchronized synth
        if (currentScenario !== 'normal' && !(currentMode === 'imtihon' && currentExamType === 'points')) {
            return;
        }

        const audio = new Audio(SOUND_FILES[contactId]);
        audio.loop = true;
        audio.playbackRate = playbackRate;

        let source = null;
        if (audioCtx && heartInputBus) {
            try {
                if (audioCtx.state === 'suspended') audioCtx.resume();
                source = audioCtx.createMediaElementSource(audio);
                source.connect(heartInputBus);
            } catch (e) {
                console.warn('Audio routing error:', e);
            }
        }

        activeHeartAudios[contactId] = { audio, source };
        audio.play().catch((err) => console.warn('Audio play blocked:', err));
    }

    function stopExamAudio() {
        if (!activeExamAudio) return;
        try {
            activeExamAudio.audio.pause();
            activeExamAudio.audio.currentTime = 0;
            if (activeExamAudio.source) activeExamAudio.source.disconnect();
        } catch (e) {
            console.warn(e);
        }
        activeExamAudio = null;
    }

    function playExamAudio(fileUrl, onComplete) {
        stopExamAudio();

        let completed = false;
        const finish = () => {
            if (!completed) {
                completed = true;
                if (onComplete) onComplete();
            }
        };

        if (!fileUrl) {
            finish();
            return;
        }

        const audio = new Audio(fileUrl);
        let source = null;

        if (audioCtx && rightPanner) {
            try {
                if (audioCtx.state === 'suspended') audioCtx.resume();
                source = audioCtx.createMediaElementSource(audio);
                source.connect(rightPanner);
            } catch (e) {
                console.warn('Exam audio routing error:', e);
            }
        }

        activeExamAudio = { audio, source };

        audio.onerror = () => {
            console.warn('Audio topilmadi:', fileUrl);
            finish();
        };
        audio.onended = () => finish();

        audio.play().catch((e) => {
            console.warn('Exam audio blocked:', e);
            setTimeout(finish, 500);
        });
    }

    function applyScenario(scenarioKey, options = {}) {
        const key = SCENARIO_META[scenarioKey] ? scenarioKey : 'normal';
        currentScenario = key;
        const meta = SCENARIO_META[key];

        if (heart3D) heart3D.setScenario(key);

        if (options.fromUserClick) {
            ensureAudioUnlocked();
            // Agar hali birorta nuqta qo'yilmagan bo'lsa, darhol eshitilishi uchun asosiy nuqtani aktivlashtiramiz
            if (latestState !== 'closed' || !latestContactId) {
                const ptId = meta.primaryPoint || 1;
                latestContactId = ptId;
                latestState = 'closed';
                visitedPoints.add(ptId);
                updateActivePointUI(ptId, 'closed');
                if (heart3D) heart3D.setActiveContact(ptId, 'closed');
            }
        }

        updateHeartPan();

        // Refresh audio source if a point is currently closed
        if (audioEnabled && latestContactId && latestState === 'closed') {
            stopAllHeartAudios();
            if (key === 'normal') {
                playHeartAudio(latestContactId);
            }
        } else if (key !== 'normal') {
            stopAllHeartAudios();
        }

        // Update Scenario Buttons & Note (unless hidden in Diag Exam)
        if (!options.silentUI) {
            document.querySelectorAll('.scenario-btn').forEach((btn) => {
                btn.classList.toggle('active', btn.dataset.scenario === key);
            });
            const noteEl = document.getElementById('scenario-clinical-note');
            if (noteEl) {
                noteEl.innerHTML = `<strong>${meta.name} • Asosiy nuqta: ${meta.bestPoints}</strong>${meta.summary}`;
            }
        }

        updatePathologyHudTag();
    }

    function updatePathologyHudTag() {
        const tag = document.getElementById('pathology-hud-tag');
        if (!tag) return;
        if (currentMode === 'imtihon' && currentExamType === 'diag' && !diagAnswered) {
            tag.className = 'pathology-hud-tag';
            tag.textContent = 'KLINIK HOLAT: YASHIRIN (TASHXIS QO\'YING)';
            return;
        }
        const meta = SCENARIO_META[currentScenario] || SCENARIO_META.normal;
        tag.className = `pathology-hud-tag ${currentScenario === 'normal' ? 'normal' : ''}`;
        tag.textContent = `HOLAT: ${meta.short.toUpperCase()}`;
    }

    function triggerLocalPreview(pointId) {
        ensureAudioUnlocked();
        const isSameClosed = (latestContactId === Number(pointId) && latestState === 'closed');
        if (isSameClosed) {
            stopHeartAudio(pointId);
            latestState = 'opened';
            updateActivePointUI(pointId, 'opened');
            if (heart3D) heart3D.setActiveContact(pointId, 'opened');
            return;
        }

        stopAllHeartAudios();
        latestContactId = Number(pointId);
        latestState = 'closed';
        visitedPoints.add(Number(pointId));
        if (audioEnabled) playHeartAudio(pointId);
        updateActivePointUI(pointId, 'closed');
        if (heart3D) heart3D.setActiveContact(pointId, 'closed');
    }

    // UI Updaters
    function updateActivePointUI(contactId, state) {
        const cId = contactId ? Number(contactId) : null;
        const meta = cId ? POINT_META[cId] : null;

        const pill = document.getElementById('live-point-pill');
        const labelEl = document.getElementById('live-point-label');
        const titleEl = document.getElementById('live-point-title');
        if (pill && labelEl && titleEl) {
            pill.classList.remove('closed', 'opened');
            if (meta) {
                if (state === 'closed') {
                    pill.classList.add('closed');
                    labelEl.textContent = "FONENDOSKOP QO'YILDI";
                } else if (state === 'opened') {
                    pill.classList.add('opened');
                    labelEl.textContent = 'FONENDOSKOP OLINDI';
                } else {
                    labelEl.textContent = 'HOLAT';
                }
                titleEl.textContent = `${cId}-nuqta: ${meta.name}`;
            } else {
                labelEl.textContent = 'SENSOR HOLATI';
                titleEl.textContent = 'KUTILMOQDA...';
            }
        }

        const nameEl = document.getElementById('anatomy-point-name');
        const descEl = document.getElementById('anatomy-desc');
        const locEl = document.getElementById('anatomy-location');
        const valveEl = document.getElementById('anatomy-valve');

        if (nameEl && descEl && locEl && valveEl) {
            if (meta) {
                nameEl.textContent = `${cId}. ${meta.name} nuqtasi`;
                descEl.textContent = meta.desc;
                locEl.textContent = meta.location;
                valveEl.textContent = meta.valve;
            } else {
                nameEl.textContent = 'Nuqtani tanlang';
                descEl.textContent = "Manekendagi 5 ta nuqtadan biriga fonendoskopni qo'ying yoki 3D nuqtani bosing.";
                locEl.textContent = '—';
                valveEl.textContent = '—';
            }
        }

        document.querySelectorAll('.point-item').forEach((item) => {
            const id = Number(item.dataset.point);
            item.classList.toggle('active', id === cId && state === 'closed');
            item.classList.toggle('visited', visitedPoints.has(id));
            const st = item.querySelector('.point-status');
            if (st) {
                if (id === cId && state === 'closed') st.textContent = 'TINGLANMOQDA';
                else if (visitedPoints.has(id)) st.textContent = "KO'RILDI ✓";
                else st.textContent = 'Kutilmoqda';
            }
        });
    }

    function updateValvesAndPhaseUI(phaseInfo) {
        const phaseEl = document.getElementById('cardiac-phase-label');
        const bpmEl = document.getElementById('cardiac-bpm-val');
        if (phaseEl) {
            phaseEl.textContent = phaseInfo.irregular ? 'AFIB (NOTEKIS)' : phaseInfo.label;
        }
        if (bpmEl) bpmEl.textContent = `${phaseInfo.bpm} BPM`;

        const activePtValve = (latestContactId && latestState === 'closed')
            ? window.HEART_POINT_DEFINITIONS[latestContactId]?.valveKey
            : null;

        Object.entries(phaseInfo.valves).forEach(([vKey, isOpen]) => {
            const card = document.querySelector(`.valve-card[data-valve="${vKey}"]`);
            if (!card) return;
            card.classList.toggle('is-open', isOpen);
            const isFocused = activePtValve === vKey || (activePtValve === 'erb' && (vKey === 'aortic' || vKey === 'pulmonary'));
            card.classList.toggle('is-focused', isFocused);
            const tag = card.querySelector('.valve-state-tag');
            if (tag) tag.textContent = isOpen ? 'OCHIQ' : 'YOPIQ';
        });
    }

    // Point-Finding Exam Logic
    function renderExamStepper() {
        document.querySelectorAll('.step-pill').forEach((pill, idx) => {
            pill.classList.remove('current', 'done-clean', 'done-mistake');
            if (taskOutcomes[idx] === 'clean') {
                pill.classList.add('done-clean');
            } else if (taskOutcomes[idx] === 'mistake') {
                pill.classList.add('done-mistake');
            } else if (examRunning && idx === currentTask && examState !== 'EXAM_COMPLETE') {
                pill.classList.add('current');
            }
        });
    }

    function setExamFeedback(text, kind) {
        const fb = document.getElementById('exam-feedback');
        if (!fb) return;
        if (!text) {
            fb.className = 'exam-feedback';
            fb.textContent = '';
            return;
        }
        fb.className = `exam-feedback ${kind}`;
        fb.textContent = text;
    }

    function updateExamUI() {
        const statusEl = document.getElementById('exam-status-text');
        const counterEl = document.getElementById('exam-task-counter');
        const resultEl = document.getElementById('exam-final-result');

        if (examState === 'EXAM_COMPLETE') {
            statusEl.textContent = 'Imtihon yakunlandi';
            counterEl.textContent = '5 / 5';
            resultEl.style.display = 'block';
            document.getElementById('exam-score-val').textContent = examScore * 20;
            document.getElementById('exam-correct-val').textContent = examScore;
            document.getElementById('exam-mistake-val').textContent = examMistakes;
        } else if (examState !== 'IDLE') {
            resultEl.style.display = 'none';
            statusEl.textContent = 'Fonendoskopni kerakli nuqtaga joylashtiring';
            counterEl.textContent = `Topshiriq: ${currentTask + 1} / 5`;
        }
        renderExamStepper();
    }

    function startExam() {
        stopAllHeartAudios();
        stopExamAudio();
        applyScenario('normal');
        currentTask = 0;
        examScore = 0;
        examMistakes = 0;
        taskOutcomes = {};
        examRunning = true;
        processingAnswer = false;
        examState = 'PLAY_START_AUDIO';
        setExamFeedback('', '');
        if (heart3D) heart3D.resetCamera();
        updateExamUI();

        playExamAudio(EXAM_RESULTS.start, () => {
            if (!examRunning || currentMode !== 'imtihon' || currentExamType !== 'points') return;
            playCurrentTask();
        });
    }

    function playCurrentTask() {
        if (!examRunning || currentMode !== 'imtihon' || currentExamType !== 'points') return;
        if (currentTask >= examOrder.length) {
            finishExam();
            return;
        }
        currentTargetId = examOrder[currentTask];
        examFirstAttemptCorrect = true;
        examState = 'PLAY_TASK_AUDIO';
        updateExamUI();

        playExamAudio(EXAM_AUDIO[currentTargetId].task, () => {
            if (!examRunning || currentMode !== 'imtihon' || currentExamType !== 'points') return;
            examState = 'WAIT_SENSOR';
        });
    }

    function nextTask() {
        currentTask++;
        if (currentTask >= examOrder.length) {
            finishExam();
        } else {
            playCurrentTask();
        }
    }

    function handleExamSensor(sensorId) {
        if (examState !== 'WAIT_SENSOR' || processingAnswer || !examRunning) return;

        processingAnswer = true;
        examState = 'CHECK_SENSOR';
        const chosenId = parseInt(sensorId, 10);
        const targetId = parseInt(currentTargetId, 10);

        if (chosenId === targetId) {
            if (examFirstAttemptCorrect) {
                examScore++;
                taskOutcomes[currentTask] = 'clean';
            } else {
                taskOutcomes[currentTask] = 'mistake';
            }
            examState = 'CORRECT';
            setExamFeedback(`To'g'ri! ${POINT_META[targetId].name} nuqtasi aniqlandi.`, 'ok');
            renderExamStepper();

            playExamAudio(EXAM_AUDIO[currentTargetId].correct, () => {
                processingAnswer = false;
                if (!examRunning || currentMode !== 'imtihon' || currentExamType !== 'points') return;
                setExamFeedback('', '');
                nextTask();
            });
        } else {
            examMistakes++;
            examFirstAttemptCorrect = false;
            examState = 'WRONG';
            const chosenName = POINT_META[chosenId]?.name || `${chosenId}-nuqta`;
            setExamFeedback(`Xato! Siz "${chosenName}" nuqtasiga qo'ydingiz. Qayta urinib ko'ring.`, 'err');
            if (heart3D) heart3D.flashWrongHotspot(chosenId);

            playExamAudio(EXAM_AUDIO[currentTargetId].wrong, () => {
                if (!examRunning || currentMode !== 'imtihon' || currentExamType !== 'points') return;
                examState = 'WAIT_SENSOR';
                processingAnswer = false;
            });
        }
    }

    function finishExam() {
        examState = 'CALCULATE_RESULT';
        const finalScore = examScore * 20;
        let resultAudio = EXAM_RESULTS.fail;
        if (finalScore === 100) resultAudio = EXAM_RESULTS[100];
        else if (finalScore === 80) resultAudio = EXAM_RESULTS[80];
        else if (finalScore === 60) resultAudio = EXAM_RESULTS[60];

        examState = 'PLAY_RESULT_AUDIO';
        playExamAudio(resultAudio, () => {
            examState = 'EXAM_COMPLETE';
            examRunning = false;
            updateExamUI();
        });
    }

    // Diagnostic Exam Logic (Patologiyani aniqlash)
    function startDiagnosticRound() {
        const keys = Object.keys(SCENARIO_META);
        const candidates = keys.filter((k) => k !== diagSecretScenario);
        diagSecretScenario = candidates[Math.floor(Math.random() * candidates.length)] || 'aortic_stenosis';
        diagAnswered = false;

        applyScenario(diagSecretScenario, { silentUI: true });

        const fb = document.getElementById('diag-feedback');
        if (fb) {
            fb.className = 'exam-feedback';
            fb.textContent = '';
        }
        const nextBtn = document.getElementById('diag-next-btn');
        if (nextBtn) nextBtn.style.display = 'none';

        document.querySelectorAll('.diag-option-btn').forEach((btn) => {
            btn.disabled = false;
            btn.classList.remove('correct', 'wrong');
        });
        updatePathologyHudTag();
    }

    function handleDiagChoice(chosenKey) {
        if (diagAnswered) return;
        diagAnswered = true;
        diagTotalAsked++;

        const isCorrect = chosenKey === diagSecretScenario;
        if (isCorrect) diagCorrectCount++;

        document.querySelectorAll('.diag-option-btn').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.diag === diagSecretScenario) {
                btn.classList.add('correct');
            } else if (btn.dataset.diag === chosenKey && !isCorrect) {
                btn.classList.add('wrong');
            }
        });

        const secretMeta = SCENARIO_META[diagSecretScenario];
        const fb = document.getElementById('diag-feedback');
        if (fb) {
            fb.className = `exam-feedback ${isCorrect ? 'ok' : 'err'}`;
            fb.textContent = isCorrect
                ? `To'g'ri tashxis! Bu "${secretMeta.name}". ${secretMeta.summary}`
                : `Noto'g'ri. To'g'ri javob: "${secretMeta.name}". ${secretMeta.summary}`;
        }

        const scoreEl = document.getElementById('diag-score-summary');
        if (scoreEl) {
            scoreEl.textContent = `Natija: ${diagCorrectCount} / ${diagTotalAsked}`;
        }

        const nextBtn = document.getElementById('diag-next-btn');
        if (nextBtn) nextBtn.style.display = 'block';
        updatePathologyHudTag();
    }

    // Event Listeners
    document.getElementById('enable-audio-btn').addEventListener('click', function () {
        ensureAudioUnlocked();
        updateHeartPan();
        showToast("Ovoz yoqildi! Mashq rejimida ikkala quloq (yoki Chap kanal), imtihonda L: Yurak • R: AI.");

        if (latestContactId && latestState === 'closed' && currentScenario === 'normal') {
            playHeartAudio(latestContactId);
        }
    });

    const btnPanToggle = document.getElementById('btn-pan-toggle');
    if (btnPanToggle) {
        btnPanToggle.addEventListener('click', () => {
            heartPanMode = heartPanMode === 'stereo' ? 'left' : 'stereo';
            updateHeartPan();
            btnPanToggle.textContent = heartPanMode === 'stereo' ? 'Kanal: L+R' : 'Kanal: Chap (L)';
            btnPanToggle.classList.toggle('active', heartPanMode === 'left');
        });
    }

    document.getElementById('mode-erkin').addEventListener('click', function () {
        if (currentMode === 'erkin') return;
        currentMode = 'erkin';
        this.classList.add('active');
        document.getElementById('mode-imtihon').classList.remove('active');
        document.getElementById('erkin-sidebar').style.display = 'block';
        document.getElementById('imtihon-sidebar').style.display = 'none';

        stopExamAudio();
        stopAllHeartAudios();
        examRunning = false;
        processingAnswer = false;
        examState = 'IDLE';
        setExamFeedback('', '');
        if (heart3D) heart3D.resetCamera();
        applyScenario(currentScenario);
    });

    document.getElementById('mode-imtihon').addEventListener('click', function () {
        if (!audioEnabled) {
            showToast("Avval tepadan 'Ovozni yoqish' tugmasini bosing!", 'warn');
            return;
        }
        currentMode = 'imtihon';
        this.classList.add('active');
        document.getElementById('mode-erkin').classList.remove('active');
        document.getElementById('erkin-sidebar').style.display = 'none';
        document.getElementById('imtihon-sidebar').style.display = 'block';

        stopAllHeartAudios();
        updateHeartPan();
        if (currentExamType === 'points') {
            startExam();
        } else {
            startDiagnosticRound();
        }
    });

    // Exam Type Switcher (Points vs Diagnostic)
    document.querySelectorAll('.exam-type-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.examType;
            if (!type || type === currentExamType) return;
            currentExamType = type;

            document.querySelectorAll('.exam-type-btn').forEach((b) => b.classList.toggle('active', b === btn));
            document.getElementById('exam-points-box').style.display = type === 'points' ? 'block' : 'none';
            document.getElementById('exam-diag-box').style.display = type === 'diag' ? 'block' : 'none';

            stopExamAudio();
            stopAllHeartAudios();
            examRunning = false;
            processingAnswer = false;
            examState = 'IDLE';
            updateHeartPan();

            if (currentMode === 'imtihon') {
                if (type === 'points') startExam();
                else startDiagnosticRound();
            }
        });
    });

    document.querySelectorAll('.diag-option-btn').forEach((btn) => {
        btn.addEventListener('click', () => handleDiagChoice(btn.dataset.diag));
    });

    const diagNextBtn = document.getElementById('diag-next-btn');
    if (diagNextBtn) {
        diagNextBtn.addEventListener('click', startDiagnosticRound);
    }

    const restartExamBtn = document.getElementById('restart-exam-btn');
    if (restartExamBtn) {
        restartExamBtn.addEventListener('click', () => {
            if (currentMode === 'imtihon' && currentExamType === 'points') startExam();
        });
    }

    // Pathology Scenario Buttons (Mashq mode)
    document.querySelectorAll('.scenario-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            applyScenario(btn.dataset.scenario, { fromUserClick: true });
        });
    });

    // 3D Toolbar Controls
    const btnRibs = document.getElementById('btn-toggle-ribs');
    const btnXray = document.getElementById('btn-toggle-xray');
    const btnResetCam = document.getElementById('btn-reset-cam');

    if (btnRibs && heart3D) {
        btnRibs.addEventListener('click', () => {
            const next = !heart3D.showRibs;
            heart3D.setRibcageVisible(next);
            btnRibs.classList.toggle('active', next);
        });
    }
    if (btnXray && heart3D) {
        btnXray.addEventListener('click', () => {
            const next = !heart3D.xrayMode;
            heart3D.setXrayMode(next);
            btnXray.classList.toggle('active', next);
        });
    }
    if (btnResetCam && heart3D) {
        btnResetCam.addEventListener('click', () => heart3D.resetCamera());
    }

    // Practice Speed Controls
    document.querySelectorAll('.speed-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            playbackRate = parseFloat(btn.dataset.rate) || 1.0;
            if (heart3D) heart3D.setTimeScale(playbackRate);
            document.querySelectorAll('.speed-btn').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            Object.values(activeHeartAudios).forEach((entry) => {
                entry.audio.playbackRate = playbackRate;
            });
        });
    });

    // Practice Checklist Click
    document.querySelectorAll('.point-item').forEach((item) => {
        item.addEventListener('click', () => {
            if (currentMode === 'erkin' || (currentMode === 'imtihon' && currentExamType === 'diag')) {
                triggerLocalPreview(Number(item.dataset.point));
            }
        });
    });

    // Live PCG + ECG Waveform Renderer & Audio Analyser Loop
    const pcgCanvas = document.getElementById('pcg-canvas');
    const pcgCtx = pcgCanvas ? pcgCanvas.getContext('2d') : null;
    const leftMeterFill = document.getElementById('stereo-fill-left');
    const rightMeterFill = document.getElementById('stereo-fill-right');

    let leftTimeData = null;
    let rightTimeData = null;
    const ecgBuffer = new Array(220).fill(0);
    let lastEnergy = 0;

    function getEcgSample(phase, irregular) {
        const pWave = irregular ? 0 : 0.14 * Math.exp(-Math.pow((phase - 0.88) / 0.032, 2));
        const fibBaseline = irregular
            ? (0.03 * Math.sin(performance.now() * 0.045) + 0.02 * Math.cos(performance.now() * 0.078))
            : 0;
        const qWave = -0.16 * Math.exp(-Math.pow((phase - 0.015) / 0.010, 2));
        const rWave = 0.95 * Math.exp(-Math.pow((phase - 0.04) / 0.012, 2));
        const sWave = -0.26 * Math.exp(-Math.pow((phase - 0.068) / 0.012, 2));
        const tWave = 0.24 * Math.exp(-Math.pow((phase - 0.26) / 0.048, 2));
        return pWave + fibBaseline + qWave + rWave + sWave + tWave;
    }

    function renderTelemetryLoop() {
        requestAnimationFrame(renderTelemetryLoop);

        const isHeartPlaying = Object.keys(activeHeartAudios).length > 0 || isSynthActive();
        let energy = 0;
        let peak = 0;

        if (leftAnalyser && isHeartPlaying) {
            if (!leftTimeData) leftTimeData = new Uint8Array(leftAnalyser.fftSize);
            leftAnalyser.getByteTimeDomainData(leftTimeData);

            let sumSq = 0;
            for (let i = 0; i < leftTimeData.length; i++) {
                const v = (leftTimeData[i] - 128) / 128;
                sumSq += v * v;
            }
            const rms = Math.sqrt(sumSq / leftTimeData.length);
            energy = Math.min(1, rms * 3.8);
            if (energy > lastEnergy * 1.35 && energy > 0.12) {
                peak = Math.min(1, energy * 1.4);
            }
            lastEnergy = energy;
        } else {
            lastEnergy *= 0.85;
        }

        if (heart3D) {
            heart3D.feedAudioMetrics(energy, peak, isHeartPlaying);
        }

        if (leftMeterFill) {
            leftMeterFill.style.width = `${Math.round(energy * 100)}%`;
        }

        if (rightMeterFill) {
            let rightEnergy = 0;
            if (rightAnalyser && activeExamAudio && !activeExamAudio.audio.paused) {
                if (!rightTimeData) rightTimeData = new Uint8Array(rightAnalyser.fftSize);
                rightAnalyser.getByteTimeDomainData(rightTimeData);
                let sumSq = 0;
                for (let i = 0; i < rightTimeData.length; i++) {
                    const v = (rightTimeData[i] - 128) / 128;
                    sumSq += v * v;
                }
                rightEnergy = Math.min(1, Math.sqrt(sumSq / rightTimeData.length) * 3.5);
            }
            rightMeterFill.style.width = `${Math.round(rightEnergy * 100)}%`;
        }

        if (pcgCanvas && pcgCtx) {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const cw = pcgCanvas.clientWidth;
            const ch = pcgCanvas.clientHeight;
            if (cw && ch && (pcgCanvas.width !== cw * dpr || pcgCanvas.height !== ch * dpr)) {
                pcgCanvas.width = cw * dpr;
                pcgCanvas.height = ch * dpr;
            }

            pcgCtx.save();
            pcgCtx.scale(dpr, dpr);
            pcgCtx.clearRect(0, 0, cw, ch);

            pcgCtx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
            pcgCtx.lineWidth = 1;
            pcgCtx.beginPath();
            pcgCtx.moveTo(0, ch * 0.48);
            pcgCtx.lineTo(cw, ch * 0.48);
            pcgCtx.stroke();

            const phase = heart3D ? heart3D.cyclePhase : ((performance.now() / 900) % 1);
            const isIrregular = currentScenario === 'arrhythmia';
            ecgBuffer.push(getEcgSample(phase, isIrregular));
            if (ecgBuffer.length > 220) ecgBuffer.shift();

            const ecgBaseY = ch * 0.34;
            const ecgAmp = ch * 0.24;
            pcgCtx.beginPath();
            for (let i = 0; i < ecgBuffer.length; i++) {
                const x = (i / (ecgBuffer.length - 1)) * cw;
                const y = ecgBaseY - ecgBuffer[i] * ecgAmp;
                if (i === 0) pcgCtx.moveTo(x, y);
                else pcgCtx.lineTo(x, y);
            }
            pcgCtx.strokeStyle = isIrregular ? '#fbbf24' : '#10b981';
            pcgCtx.lineWidth = 1.8;
            pcgCtx.shadowColor = isIrregular ? 'rgba(251, 191, 36, 0.55)' : 'rgba(16, 185, 129, 0.55)';
            pcgCtx.shadowBlur = 8;
            pcgCtx.stroke();
            pcgCtx.shadowBlur = 0;

            const pcgBaseY = ch * 0.74;
            const pcgAmp = ch * 0.22;
            pcgCtx.beginPath();
            if (leftTimeData && isHeartPlaying) {
                const step = Math.max(1, Math.floor(leftTimeData.length / 180));
                for (let i = 0, xIdx = 0; i < leftTimeData.length; i += step, xIdx++) {
                    const x = (xIdx / Math.floor(leftTimeData.length / step)) * cw;
                    const v = ((leftTimeData[i] - 128) / 128) * 1.9;
                    const y = pcgBaseY + Math.max(-1, Math.min(1, v)) * pcgAmp;
                    if (i === 0) pcgCtx.moveTo(x, y);
                    else pcgCtx.lineTo(x, y);
                }
            } else {
                pcgCtx.moveTo(0, pcgBaseY);
                pcgCtx.lineTo(cw, pcgBaseY);
            }
            pcgCtx.strokeStyle = isHeartPlaying ? '#22d3ee' : 'rgba(34, 211, 238, 0.28)';
            pcgCtx.lineWidth = 1.8;
            pcgCtx.shadowColor = 'rgba(34, 211, 238, 0.5)';
            pcgCtx.shadowBlur = isHeartPlaying ? 8 : 0;
            pcgCtx.stroke();
            pcgCtx.restore();
        }
    }

    renderTelemetryLoop();

    // History Table
    function renderHistoryTable(events) {
        const historyBody = document.getElementById('hm-history-body');
        if (!historyBody) return;
        historyBody.innerHTML = '';

        if (!events || events.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 2;
            td.style.textAlign = 'center';
            td.style.padding = '20px';
            td.style.color = 'var(--text-dim)';
            td.textContent = "Hozircha voqealar yo'q";
            tr.appendChild(td);
            historyBody.appendChild(tr);
            return;
        }

        events.forEach((ev) => {
            const tr = document.createElement('tr');
            const timeTd = document.createElement('td');
            timeTd.textContent = ev.created_at || new Date().toLocaleTimeString();

            const eventTd = document.createElement('td');
            const isClosed = typeof ev.event === 'string' && ev.event.endsWith('_closed');
            const pName = POINT_META[ev.contact]?.name || `Nuqta #${ev.contact}`;

            const strong = document.createElement('strong');
            strong.textContent = pName;

            const badge = document.createElement('span');
            badge.className = `ev-badge ${isClosed ? 'closed' : 'opened'}`;
            badge.textContent = isClosed ? "QO'YILDI" : 'OLINDI';

            eventTd.appendChild(strong);
            eventTd.appendChild(badge);
            tr.appendChild(timeTd);
            tr.appendChild(eventTd);
            historyBody.appendChild(tr);
        });
    }

    // Main Polling Loop (/api/health/)
    async function loadHealthMonitor() {
        if (isFetching) return;
        isFetching = true;

        const connPill = document.getElementById('hm-connection-status');
        const connText = document.getElementById('conn-text');

        try {
            const response = await fetch('/api/health/', { cache: 'no-store' });
            if (!response.ok) throw new Error('Network error');

            const data = await response.json();

            if (connPill && connText) {
                connPill.classList.remove('err');
                connPill.classList.add('ok');
                const devName = data.device ? ` • ${data.device}` : '';
                connText.textContent = `ESP32 FAOL${devName}`;
            }

            const events = Array.isArray(data.events) ? data.events : [];

            if (!hasInitializedPoll) {
                hasInitializedPoll = true;
                if (events.length > 0) {
                    lastKnownEventId = Number(events[0].id);
                }
                latestContactId = data.contact && data.contact !== 'N/A' ? Number(data.contact) : null;
                latestState = data.state || 'unknown';
                if (latestContactId && latestState === 'closed') {
                    visitedPoints.add(latestContactId);
                }
                updateActivePointUI(latestContactId, latestState);
                if (heart3D) heart3D.setActiveContact(latestContactId, latestState);
                renderHistoryTable(events);
                return;
            }

            if (events.length > 0) {
                const newEvents = events
                    .filter((e) => lastKnownEventId === null || Number(e.id) > lastKnownEventId)
                    .reverse();

                for (const ev of newEvents) {
                    const c = Number(ev.contact);
                    if (c && SOUND_FILES[c] && typeof ev.event === 'string') {
                        if (ev.event.endsWith('_closed')) {
                            latestContactId = c;
                            latestState = 'closed';
                            visitedPoints.add(c);

                            playHeartAudio(c);
                            updateActivePointUI(c, 'closed');
                            if (heart3D) heart3D.setActiveContact(c, 'closed');

                            if (currentMode === 'imtihon' && currentExamType === 'points') {
                                handleExamSensor(c);
                            }
                        } else if (ev.event.endsWith('_opened')) {
                            stopHeartAudio(c);
                            latestContactId = c;
                            latestState = 'opened';
                            updateActivePointUI(c, 'opened');
                            if (heart3D) heart3D.setActiveContact(c, 'opened');
                        }
                    }
                }

                lastKnownEventId = Number(events[0].id);
                if (newEvents.length > 0) {
                    renderHistoryTable(events);
                }
            }
        } catch (error) {
            console.error(error);
            if (connPill && connText) {
                connPill.classList.remove('ok');
                connPill.classList.add('err');
                connText.textContent = 'ULANISHDA XATOLIK';
            }
        } finally {
            isFetching = false;
        }
    }

    window.__unlockAudioIfNeeded = ensureAudioUnlocked;

    // Initialize default scenario UI
    applyScenario('normal');
    loadHealthMonitor();
    setInterval(loadHealthMonitor, 300);
})();
