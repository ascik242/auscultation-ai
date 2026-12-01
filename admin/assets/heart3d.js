/**
 * Heart3D - Procedural Anatomical 3D Heart Simulator (Three.js)
 * Built for ESP32 Heart Auscultation Telemetry & Exam System
 */
(function (global) {
    'use strict';

    const POINT_DEFINITIONS = {
        1: {
            id: 1,
            name: 'Aortal',
            valveKey: 'aortic',
            pos: [ -0.76, 1.18, 1.18 ],
            camTarget: [ -0.22, 0.65, 0.15 ],
            camSpherical: { theta: -0.35, phi: 1.32, radius: 5.2 }
        },
        2: {
            id: 2,
            name: 'Pulmonal',
            valveKey: 'pulmonary',
            pos: [ 0.68, 1.16, 1.18 ],
            camTarget: [ 0.18, 0.65, 0.2 ],
            camSpherical: { theta: 0.35, phi: 1.32, radius: 5.2 }
        },
        3: {
            id: 3,
            name: 'Erb nuqtasi',
            valveKey: 'erb',
            pos: [ 0.72, 0.44, 1.24 ],
            camTarget: [ 0.15, 0.35, 0.25 ],
            camSpherical: { theta: 0.22, phi: 1.42, radius: 5.3 }
        },
        4: {
            id: 4,
            name: 'Trikuspidal',
            valveKey: 'tricuspid',
            pos: [ 0.38, -0.45, 1.30 ],
            camTarget: [ -0.1, -0.18, 0.2 ],
            camSpherical: { theta: -0.18, phi: 1.5, radius: 5.2 }
        },
        5: {
            id: 5,
            name: 'Mitral',
            valveKey: 'mitral',
            pos: [ 1.45, -1.02, 1.02 ],
            camTarget: [ 0.55, -0.45, 0.1 ],
            camSpherical: { theta: 0.52, phi: 1.56, radius: 5.1 }
        }
    };

    const DEFAULT_CAM = {
        target: [0.05, 0.15, 0],
        theta: 0.08,
        phi: 1.44,
        radius: 6.7
    };

    const PATHOLOGY_PROFILES = {
        normal: {
            bpm: 72,
            irregular: false,
            fibrillateAtria: false,
            aorticMaxOpen: 0.92,
            aorticMinOpen: 0.02,
            mitralMaxOpen: 0.92,
            mitralMinOpen: 0.02,
            lvScale: 1.0,
            laScale: 1.0,
            regurg: null,
            stenosis: null
        },
        aortic_stenosis: {
            bpm: 76,
            irregular: false,
            fibrillateAtria: false,
            aorticMaxOpen: 0.34,
            aorticMinOpen: 0.02,
            mitralMaxOpen: 0.92,
            mitralMinOpen: 0.02,
            lvScale: 1.12,
            laScale: 1.0,
            regurg: null,
            stenosis: 'aortic'
        },
        mitral_regurg: {
            bpm: 84,
            irregular: false,
            fibrillateAtria: false,
            aorticMaxOpen: 0.92,
            aorticMinOpen: 0.02,
            mitralMaxOpen: 0.92,
            mitralMinOpen: 0.28,
            lvScale: 1.06,
            laScale: 1.14,
            regurg: 'mitral',
            stenosis: null
        },
        aortic_regurg: {
            bpm: 80,
            irregular: false,
            fibrillateAtria: false,
            aorticMaxOpen: 0.92,
            aorticMinOpen: 0.28,
            mitralMaxOpen: 0.92,
            mitralMinOpen: 0.02,
            lvScale: 1.10,
            laScale: 1.0,
            regurg: 'aortic',
            stenosis: null
        },
        mitral_stenosis: {
            bpm: 78,
            irregular: false,
            fibrillateAtria: false,
            aorticMaxOpen: 0.88,
            aorticMinOpen: 0.02,
            mitralMaxOpen: 0.35,
            mitralMinOpen: 0.02,
            lvScale: 0.98,
            laScale: 1.20,
            regurg: null,
            stenosis: 'mitral'
        },
        arrhythmia: {
            bpm: 108,
            irregular: true,
            fibrillateAtria: true,
            aorticMaxOpen: 0.88,
            aorticMinOpen: 0.02,
            mitralMaxOpen: 0.88,
            mitralMinOpen: 0.02,
            lvScale: 1.0,
            laScale: 1.05,
            regurg: null,
            stenosis: null
        }
    };

    class Heart3DViewer {
        constructor(canvasEl, labelsLayerEl, options = {}) {
            this.canvas = canvasEl;
            this.labelsLayer = labelsLayerEl;
            this.onHotspotClick = options.onHotspotClick || null;
            this.onPhaseChange = options.onPhaseChange || null;
            this.onBeat = options.onBeat || null;

            this.showRibs = true;
            this.xrayMode = true;
            this.timeScale = 1.0;
            this.activePointId = null;
            this.activeState = 'unknown'; // 'closed' | 'opened' | 'unknown'
            this.examTargetId = null;
            this.scenarioKey = 'normal';

            // Cardiac cycle & audio reactivity state
            this.cyclePhase = 0; // 0..1 within one heartbeat
            this.bpm = 72;
            this.currentCycleBpm = 72;
            this.audioEnergy = 0;      // smoothed 0..1
            this.audioPeak = 0;        // beat transient 0..1
            this.isPlayingAudio = false;
            this.lastBeatTrigger = 0;
            this.beatIntervals = [];
            this.currentCardiacLabel = 'DIASTOLA';

            // Camera spherical state
            this.camCurrent = {
                theta: DEFAULT_CAM.theta,
                phi: DEFAULT_CAM.phi,
                radius: DEFAULT_CAM.radius,
                target: new THREE.Vector3(...DEFAULT_CAM.target)
            };
            this.camGoal = {
                theta: DEFAULT_CAM.theta,
                phi: DEFAULT_CAM.phi,
                radius: DEFAULT_CAM.radius,
                target: new THREE.Vector3(...DEFAULT_CAM.target)
            };
            this.userDragging = false;
            this.userManualOverrideUntil = 0;

            this.chambers = {};
            this.valves = {};
            this.hotspots = {};
            this.hotspotBadges = {};
            this.bloodStreams = [];
            this.regurgStreams = {};
            this.vesselMaterials = [];

            this._initScene();
            this._buildLighting();
            this._buildHeartAnatomy();
            this._buildValves();
            this._buildBloodParticles();
            this._buildRibcage();
            this._buildHotspots();
            this._initControls();
            this._animate();
        }

        _initScene() {
            this.scene = new THREE.Scene();

            const w = this.canvas.clientWidth || 800;
            const h = this.canvas.clientHeight || 500;
            const aspect = w / h;
            const initFov = aspect < 1.05 ? Math.min(54, 40 + (1.05 - aspect) * 28) : 40;
            this.camera = new THREE.PerspectiveCamera(initFov, aspect, 0.1, 100);

            this.renderer = new THREE.WebGLRenderer({
                canvas: this.canvas,
                antialias: true,
                alpha: true,
                powerPreference: 'high-performance'
            });
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            this.renderer.setSize(w, h, false);
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
            this.renderer.toneMappingExposure = 1.15;

            this.rootGroup = new THREE.Group();
            this.scene.add(this.rootGroup);

            this.heartGroup = new THREE.Group();
            this.rootGroup.add(this.heartGroup);

            window.addEventListener('resize', () => this.resize());
        }

        resize() {
            if (!this.canvas || !this.renderer) return;
            const parent = this.canvas.parentElement;
            const w = parent ? parent.clientWidth : this.canvas.clientWidth;
            const h = parent ? parent.clientHeight : this.canvas.clientHeight;
            if (!w || !h) return;
            const aspect = w / h;
            this.camera.aspect = aspect;
            this.camera.fov = aspect < 1.05 ? Math.min(54, 40 + (1.05 - aspect) * 28) : 40;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(w, h, false);
        }

        _buildLighting() {
            const ambient = new THREE.AmbientLight(0x94a3b8, 0.85);
            this.scene.add(ambient);

            const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
            keyLight.position.set(4, 6, 7);
            this.scene.add(keyLight);

            const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
            fillLight.position.set(-6, 2, 4);
            this.scene.add(fillLight);

            const rimLight = new THREE.DirectionalLight(0xf43f5e, 0.95);
            rimLight.position.set(2, -4, -5);
            this.scene.add(rimLight);

            this.innerHeartLight = new THREE.PointLight(0xfb7185, 0.9, 6);
            this.innerHeartLight.position.set(0.1, 0.0, 0.2);
            this.heartGroup.add(this.innerHeartLight);
        }

        _createSculptedChamber(radius, segments, deformFn, material) {
            const geom = new THREE.SphereGeometry(radius, segments, segments);
            const posAttr = geom.attributes.position;
            const v = new THREE.Vector3();
            for (let i = 0; i < posAttr.count; i++) {
                v.fromBufferAttribute(posAttr, i);
                deformFn(v);
                posAttr.setXYZ(i, v.x, v.y, v.z);
            }
            geom.computeVertexNormals();
            return new THREE.Mesh(geom, material);
        }

        _makeChamberMat(colorHex, emissiveHex, baseOpacity = 0.42) {
            return new THREE.MeshPhysicalMaterial({
                color: colorHex,
                emissive: emissiveHex,
                emissiveIntensity: 0.22,
                roughness: 0.26,
                metalness: 0.08,
                transmission: 0.15,
                transparent: true,
                opacity: baseOpacity,
                side: THREE.DoubleSide,
                depthWrite: false
            });
        }

        _buildHeartAnatomy() {
            // 1. LEFT VENTRICLE (LV - Chap qorincha, points down-right on screen = patient's left apex)
            const lvMat = this._makeChamberMat(0xe11d48, 0x881337, 0.46);
            const lvMesh = this._createSculptedChamber(0.95, 36, (v) => {
                // Elongate vertically, taper bottom into cardiac apex
                v.y *= 1.38;
                v.x *= 0.86;
                v.z *= 0.84;
                if (v.y < 0) {
                    const t = Math.min(1, -v.y / 1.32);
                    const taper = 1 - 0.58 * Math.pow(t, 1.35);
                    v.x *= taper;
                    v.z *= taper;
                    v.x += 0.42 * Math.pow(t, 1.2); // tilt apex toward +X (patient left)
                }
            }, lvMat);
            lvMesh.position.set(0.45, -0.35, -0.05);
            lvMesh.rotation.z = 0.22;
            this.heartGroup.add(lvMesh);
            this.chambers.lv = { mesh: lvMesh, baseScale: new THREE.Vector3(1, 1, 1), mat: lvMat };

            // 2. RIGHT VENTRICLE (RV - O'ng qorincha, anterior crescent)
            const rvMat = this._makeChamberMat(0xbe123c, 0x4c1d95, 0.44);
            const rvMesh = this._createSculptedChamber(0.84, 34, (v) => {
                v.y *= 1.22;
                v.x *= 0.88;
                v.z *= 0.72;
                if (v.y < 0) {
                    const t = Math.min(1, -v.y / 1.05);
                    v.x *= 1 - 0.45 * t;
                    v.z *= 1 - 0.35 * t;
                    v.x += 0.22 * t;
                }
                if (v.y > 0) {
                    v.x += 0.14 * v.y; // infundibulum toward pulmonary trunk
                }
            }, rvMat);
            rvMesh.position.set(-0.22, -0.28, 0.34);
            rvMesh.rotation.z = 0.16;
            this.heartGroup.add(rvMesh);
            this.chambers.rv = { mesh: rvMesh, baseScale: new THREE.Vector3(1, 1, 1), mat: rvMat };

            // 3. RIGHT ATRIUM (RA - O'ng bo'lmacha, screen-left upper)
            const raMat = this._makeChamberMat(0x6366f1, 0x312e81, 0.44);
            const raMesh = this._createSculptedChamber(0.60, 28, (v) => {
                v.y *= 1.08;
                v.x *= 0.92;
                v.z *= 0.85;
                if (v.x > 0 && v.y > 0) {
                    v.z += 0.12; // auricle protrusion
                }
            }, raMat);
            raMesh.position.set(-0.78, 0.48, 0.08);
            this.heartGroup.add(raMesh);
            this.chambers.ra = { mesh: raMesh, baseScale: new THREE.Vector3(1, 1, 1), mat: raMat };

            // 4. LEFT ATRIUM (LA - Chap bo'lmacha, posterior upper-right)
            const laMat = this._makeChamberMat(0xf43f5e, 0x9f1239, 0.42);
            const laMesh = this._createSculptedChamber(0.56, 28, (v) => {
                v.x *= 1.08;
                v.y *= 0.95;
                v.z *= 0.88;
            }, laMat);
            laMesh.position.set(0.52, 0.62, -0.35);
            this.heartGroup.add(laMesh);
            this.chambers.la = { mesh: laMesh, baseScale: new THREE.Vector3(1, 1, 1), mat: laMat };

            // 5. GREAT VESSELS
            // Aorta & Aortic Arch
            const aortaMat = new THREE.MeshPhysicalMaterial({
                color: 0xfb7185,
                emissive: 0x9f1239,
                emissiveIntensity: 0.25,
                roughness: 0.25,
                transparent: true,
                opacity: 0.62,
                depthWrite: false
            });
            this.vesselMaterials.push(aortaMat);

            const aortaCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.08, 0.25, 0.02),
                new THREE.Vector3(-0.14, 0.95, 0.12),
                new THREE.Vector3(-0.08, 1.62, 0.05),
                new THREE.Vector3(0.32, 1.72, -0.25),
                new THREE.Vector3(0.54, 1.25, -0.58),
                new THREE.Vector3(0.38, -0.85, -0.65)
            ]);
            const aortaGeo = new THREE.TubeGeometry(aortaCurve, 48, 0.23, 18, false);
            this.heartGroup.add(new THREE.Mesh(aortaGeo, aortaMat));

            // 3 Aortic Arch Superior Branches
            const branchOffsets = [
                [[-0.12, 1.58, 0.05], [-0.28, 2.25, 0.04]],
                [[0.08, 1.70, -0.05], [0.10, 2.34, -0.08]],
                [[0.26, 1.66, -0.20], [0.42, 2.26, -0.25]]
            ];
            branchOffsets.forEach(([p1, p2]) => {
                const c = new THREE.CatmullRomCurve3([
                    new THREE.Vector3(...p1),
                    new THREE.Vector3(...p2)
                ]);
                this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.075, 12, false), aortaMat));
            });

            // Pulmonary Trunk & Bifurcation
            const pulmMat = new THREE.MeshPhysicalMaterial({
                color: 0x38bdf8,
                emissive: 0x0369a1,
                emissiveIntensity: 0.25,
                roughness: 0.28,
                transparent: true,
                opacity: 0.58,
                depthWrite: false
            });
            this.vesselMaterials.push(pulmMat);

            const pulmCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.08, 0.25, 0.38),
                new THREE.Vector3(0.15, 0.85, 0.42),
                new THREE.Vector3(0.28, 1.26, 0.16),
                new THREE.Vector3(0.88, 1.32, -0.18)
            ]);
            this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(pulmCurve, 32, 0.19, 16, false), pulmMat));

            const rightPulmCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.25, 1.22, 0.16),
                new THREE.Vector3(-0.35, 1.20, -0.15),
                new THREE.Vector3(-0.98, 1.15, -0.28)
            ]);
            this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rightPulmCurve, 20, 0.14, 14, false), pulmMat));

            // Superior & Inferior Vena Cava
            const svcCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.82, 0.72, 0.02),
                new THREE.Vector3(-0.85, 1.48, -0.04),
                new THREE.Vector3(-0.82, 2.15, -0.06)
            ]);
            this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(svcCurve, 20, 0.18, 14, false), pulmMat));

            const ivcCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.75, 0.12, -0.10),
                new THREE.Vector3(-0.78, -0.95, -0.20)
            ]);
            this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ivcCurve, 12, 0.18, 14, false), pulmMat));

            // Coronary Arteries (LAD & RCA) on exterior surface
            const coronaryMat = new THREE.MeshBasicMaterial({
                color: 0xfda4af,
                transparent: true,
                opacity: 0.65
            });
            const ladCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0.05, 0.50, 0.62),
                new THREE.Vector3(0.20, 0.02, 0.85),
                new THREE.Vector3(0.45, -0.62, 0.76),
                new THREE.Vector3(0.75, -1.18, 0.42)
            ]);
            this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ladCurve, 28, 0.026, 8, false), coronaryMat));

            const rcaCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-0.18, 0.48, 0.56),
                new THREE.Vector3(-0.56, 0.05, 0.62),
                new THREE.Vector3(-0.46, -0.62, 0.52),
                new THREE.Vector3(-0.10, -0.95, 0.30)
            ]);
            this.heartGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rcaCurve, 24, 0.022, 8, false), coronaryMat));
        }

        _createValveAssembly(name, pos, rot, radius, leafletCount, colorHex, openDir = 1) {
            const group = new THREE.Group();
            group.position.set(...pos);
            group.rotation.set(...rot);

            const ringMat = new THREE.MeshBasicMaterial({
                color: colorHex,
                transparent: true,
                opacity: 0.85
            });
            const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.026, 12, 28), ringMat);
            ring.rotation.x = Math.PI / 2;
            group.add(ring);

            const glowMat = new THREE.MeshBasicMaterial({
                color: colorHex,
                transparent: true,
                opacity: 0.25,
                side: THREE.DoubleSide
            });
            const halo = new THREE.Mesh(new THREE.RingGeometry(radius * 0.9, radius * 1.45, 28), glowMat);
            halo.rotation.x = Math.PI / 2;
            group.add(halo);

            // Hinged Leaflets
            const leaflets = [];
            const leafletMat = new THREE.MeshPhongMaterial({
                color: 0xfef08a,
                emissive: colorHex,
                emissiveIntensity: 0.45,
                transparent: true,
                opacity: 0.88,
                side: THREE.DoubleSide
            });

            const sectorAngle = (Math.PI * 2) / leafletCount;
            for (let i = 0; i < leafletCount; i++) {
                const pivot = new THREE.Group();
                const angle = i * sectorAngle;
                pivot.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
                pivot.rotation.y = -angle;

                // Wedge/petal extending inward toward center
                const shape = new THREE.Shape();
                shape.moveTo(0, 0);
                shape.quadraticCurveTo(-radius * 0.55, radius * 0.42, -radius * 0.96, 0);
                shape.quadraticCurveTo(-radius * 0.55, -radius * 0.42, 0, 0);

                const leafGeo = new THREE.ShapeGeometry(shape, 10);
                leafGeo.rotateX(Math.PI / 2);
                const leafMesh = new THREE.Mesh(leafGeo, leafletMat);
                pivot.add(leafMesh);
                group.add(pivot);
                leaflets.push(pivot);
            }

            this.heartGroup.add(group);
            this.valves[name] = {
                group,
                ringMat,
                glowMat,
                leafletMat,
                leaflets,
                baseColor: new THREE.Color(colorHex),
                openAmount: 0,
                openDir
            };
        }

        _buildValves() {
            // Aortic Valve (LV -> Aorta, opens upward)
            this._createValveAssembly('aortic', [-0.04, 0.55, 0.08], [0.25, 0.1, -0.2], 0.21, 3, 0x22d3ee, 1);
            // Pulmonary Valve (RV -> Pulmonary trunk, opens upward)
            this._createValveAssembly('pulmonary', [0.06, 0.62, 0.40], [0.35, -0.2, 0.2], 0.19, 3, 0x38bdf8, 1);
            // Tricuspid Valve (RA -> RV, opens downward into RV)
            this._createValveAssembly('tricuspid', [-0.46, 0.12, 0.22], [0.15, 0.15, -0.65], 0.25, 3, 0xa78bfa, -1);
            // Mitral Valve (LA -> LV, opens downward into LV)
            this._createValveAssembly('mitral', [0.46, 0.24, -0.14], [0.2, -0.1, 0.55], 0.24, 2, 0xf472b6, -1);
        }

        _buildBloodParticles() {
            const createStream = (curvePts, count, colorHex, phaseType) => {
                const curve = new THREE.CatmullRomCurve3(curvePts.map(p => new THREE.Vector3(...p)));
                const positions = new Float32Array(count * 3);
                const progress = new Float32Array(count);
                for (let i = 0; i < count; i++) {
                    progress[i] = i / count;
                    const pt = curve.getPointAt(progress[i]);
                    positions[i * 3] = pt.x;
                    positions[i * 3 + 1] = pt.y;
                    positions[i * 3 + 2] = pt.z;
                }
                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                const mat = new THREE.PointsMaterial({
                    color: colorHex,
                    size: 0.065,
                    transparent: true,
                    opacity: 0.85,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });
                const points = new THREE.Points(geo, mat);
                this.heartGroup.add(points);
                this.bloodStreams.push({ curve, geo, progress, count, phaseType, mat });
            };

            // Venous stream: SVC -> RA -> Tricuspid -> RV -> Pulmonary Artery
            createStream([
                [-0.84, 1.9, -0.05],
                [-0.78, 0.55, 0.08],
                [-0.46, 0.12, 0.22],
                [-0.18, -0.35, 0.34],
                [0.06, 0.62, 0.40],
                [0.25, 1.24, 0.16],
                [0.85, 1.30, -0.15]
            ], 65, 0x38bdf8, 'venous');

            // Arterial stream: LA -> Mitral -> LV -> Aortic Valve -> Aortic Arch
            createStream([
                [0.65, 0.72, -0.45],
                [0.50, 0.52, -0.28],
                [0.45, 0.18, -0.12],
                [0.52, -0.45, 0.02],
                [0.10, 0.10, 0.06],
                [-0.04, 0.55, 0.08],
                [-0.10, 1.55, 0.05],
                [0.45, 1.38, -0.50]
            ], 75, 0xfb7185, 'arterial');

            // Pathological Reverse Regurgitant Jets (hidden unless active scenario uses them)
            const createRegurgJet = (key, curvePts, count, colorHex) => {
                const curve = new THREE.CatmullRomCurve3(curvePts.map(p => new THREE.Vector3(...p)));
                const positions = new Float32Array(count * 3);
                const progress = new Float32Array(count);
                for (let i = 0; i < count; i++) {
                    progress[i] = i / count;
                    const pt = curve.getPointAt(progress[i]);
                    positions[i * 3] = pt.x;
                    positions[i * 3 + 1] = pt.y;
                    positions[i * 3 + 2] = pt.z;
                }
                const geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
                const mat = new THREE.PointsMaterial({
                    color: colorHex,
                    size: 0.09,
                    transparent: true,
                    opacity: 0.9,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });
                const points = new THREE.Points(geo, mat);
                points.visible = false;
                this.heartGroup.add(points);
                this.regurgStreams[key] = { curve, geo, progress, count, mat, points };
            };

            // Mitral regurgitation: LV -> back through Mitral valve into LA (systole)
            createRegurgJet('mitral', [
                [0.42, -0.35, -0.02],
                [0.45, 0.02, -0.10],
                [0.46, 0.24, -0.14],
                [0.50, 0.52, -0.28],
                [0.56, 0.78, -0.38]
            ], 42, 0xfbbf24);

            // Aortic regurgitation: Aorta -> back through Aortic valve into LV (diastole)
            createRegurgJet('aortic', [
                [-0.10, 1.15, 0.10],
                [-0.06, 0.78, 0.09],
                [-0.04, 0.55, 0.08],
                [0.10, 0.15, 0.04],
                [0.36, -0.35, -0.02]
            ], 42, 0xfbbf24);
        }

        _buildRibcage() {
            this.ribGroup = new THREE.Group();
            const ribMat = new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                transparent: true,
                opacity: 0.13
            });

            // Sternum (to'sh suyagi)
            const sternumCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 1.85, 1.35),
                new THREE.Vector3(0, 0.65, 1.44),
                new THREE.Vector3(0, -0.55, 1.38)
            ]);
            this.ribGroup.add(new THREE.Mesh(new THREE.TubeGeometry(sternumCurve, 16, 0.055, 10, false), ribMat));

            // 5 pairs of anterior ribs framing the auscultation spaces
            const ribHeights = [1.55, 1.02, 0.48, -0.06, -0.62];
            ribHeights.forEach((y, idx) => {
                const spread = 2.05 + idx * 0.15;
                const depth = 1.42 - idx * 0.02;
                [-1, 1].forEach((side) => {
                    const curve = new THREE.CatmullRomCurve3([
                        new THREE.Vector3(side * 0.06, y + 0.06, depth),
                        new THREE.Vector3(side * (spread * 0.52), y - 0.06, depth - 0.12),
                        new THREE.Vector3(side * spread, y - 0.16, 0.25),
                        new THREE.Vector3(side * (spread * 0.72), y + 0.05, -1.15)
                    ]);
                    this.ribGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.028, 8, false), ribMat));
                });
            });

            this.rootGroup.add(this.ribGroup);
        }

        _buildHotspots() {
            Object.values(POINT_DEFINITIONS).forEach((pt) => {
                const group = new THREE.Group();
                group.position.set(...pt.pos);

                const coreMat = new THREE.MeshBasicMaterial({
                    color: 0x38bdf8,
                    transparent: true,
                    opacity: 0.9
                });
                const core = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), coreMat);
                group.add(core);

                const pulseMat = new THREE.MeshBasicMaterial({
                    color: 0x38bdf8,
                    transparent: true,
                    opacity: 0.55,
                    side: THREE.DoubleSide
                });
                const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.17, 28), pulseMat);
                group.add(pulseRing);

                this.rootGroup.add(group);
                this.hotspots[pt.id] = {
                    group,
                    core,
                    coreMat,
                    pulseRing,
                    pulseMat,
                    posVec: new THREE.Vector3(...pt.pos)
                };

                // Create DOM badge inside labelsLayer
                if (this.labelsLayer) {
                    const badge = document.createElement('button');
                    badge.type = 'button';
                    badge.className = 'hs-badge';
                    badge.innerHTML = `<span class="hs-num">${pt.id}</span><span>${pt.name}</span>`;
                    badge.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (this.onHotspotClick) this.onHotspotClick(pt.id);
                    });
                    this.labelsLayer.appendChild(badge);
                    this.hotspotBadges[pt.id] = badge;
                }
            });
        }

        _initControls() {
            let lastX = 0;
            let lastY = 0;

            const startDrag = (x, y) => {
                this.userDragging = true;
                this.userManualOverrideUntil = performance.now() + 6000;
                lastX = x;
                lastY = y;
            };

            const moveDrag = (x, y) => {
                if (!this.userDragging) return;
                const dx = x - lastX;
                const dy = y - lastY;
                lastX = x;
                lastY = y;
                this.camGoal.theta -= dx * 0.008;
                this.camGoal.phi = Math.max(0.45, Math.min(2.65, this.camGoal.phi - dy * 0.008));
                this.userManualOverrideUntil = performance.now() + 6000;
            };

            const endDrag = () => {
                this.userDragging = false;
            };

            this.canvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
            window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
            window.addEventListener('mouseup', endDrag);

            this.canvas.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1 && e.touches[0]) {
                    startDrag(e.touches[0].clientX, e.touches[0].clientY);
                }
            }, { passive: true });
            window.addEventListener('touchmove', (e) => {
                if (this.userDragging && e.touches.length === 1 && e.touches[0]) {
                    e.preventDefault();
                    moveDrag(e.touches[0].clientX, e.touches[0].clientY);
                }
            }, { passive: false });
            window.addEventListener('touchend', endDrag);

            this.canvas.addEventListener('wheel', (e) => {
                e.preventDefault();
                this.camGoal.radius = Math.max(3.6, Math.min(10.5, this.camGoal.radius + e.deltaY * 0.004));
                this.userManualOverrideUntil = performance.now() + 6000;
            }, { passive: false });
        }

        // Public API
        setRibcageVisible(visible) {
            this.showRibs = visible;
            if (this.ribGroup) this.ribGroup.visible = visible;
        }

        setXrayMode(enabled) {
            this.xrayMode = enabled;
        }

        setTimeScale(scale) {
            this.timeScale = Math.max(0.4, Math.min(1.5, Number(scale) || 1.0));
        }

        setScenario(scenarioKey) {
            this.scenarioKey = PATHOLOGY_PROFILES[scenarioKey] ? scenarioKey : 'normal';
            const prof = PATHOLOGY_PROFILES[this.scenarioKey];
            this.bpm = prof.bpm;
            this.currentCycleBpm = prof.bpm;
        }

        getScenarioProfile() {
            return PATHOLOGY_PROFILES[this.scenarioKey] || PATHOLOGY_PROFILES.normal;
        }

        resetCamera() {
            this.userManualOverrideUntil = 0;
            this.camGoal.theta = DEFAULT_CAM.theta;
            this.camGoal.phi = DEFAULT_CAM.phi;
            this.camGoal.radius = DEFAULT_CAM.radius;
            this.camGoal.target.set(...DEFAULT_CAM.target);
        }

        setActiveContact(pointId, state) {
            this.activePointId = pointId ? Number(pointId) : null;
            this.activeState = state || 'unknown';

            if (this.activePointId && this.activeState === 'closed' && POINT_DEFINITIONS[this.activePointId]) {
                const pt = POINT_DEFINITIONS[this.activePointId];
                if (performance.now() > this.userManualOverrideUntil || !this.userDragging) {
                    this.camGoal.theta = pt.camSpherical.theta;
                    this.camGoal.phi = pt.camSpherical.phi;
                    this.camGoal.radius = pt.camSpherical.radius;
                    this.camGoal.target.set(...pt.camTarget);
                }
            } else if (this.activeState === 'opened') {
                this.resetCamera();
            }

            this._refreshHotspotBadges();
        }

        setExamTarget(targetId) {
            this.examTargetId = targetId ? Number(targetId) : null;
            this._refreshHotspotBadges();
        }

        flashWrongHotspot(pointId) {
            const badge = this.hotspotBadges[pointId];
            if (!badge) return;
            badge.classList.remove('exam-wrong');
            void badge.offsetWidth;
            badge.classList.add('exam-wrong');
            setTimeout(() => badge.classList.remove('exam-wrong'), 1200);
        }

        _refreshHotspotBadges() {
            Object.entries(this.hotspotBadges).forEach(([idStr, badge]) => {
                const id = Number(idStr);
                badge.classList.remove('active-closed', 'active-opened', 'exam-target');
                if (this.activePointId === id) {
                    if (this.activeState === 'closed') badge.classList.add('active-closed');
                    else if (this.activeState === 'opened') badge.classList.add('active-opened');
                }
                if (this.examTargetId === id) {
                    badge.classList.add('exam-target');
                }
            });
        }

        feedAudioMetrics(energy, peak, isPlaying) {
            this.isPlayingAudio = isPlaying;
            this.audioEnergy += (energy - this.audioEnergy) * 0.35;
            if (peak > this.audioPeak) {
                this.audioPeak = peak;
                const now = performance.now();
                if (now - this.lastBeatTrigger > 320 && now - this.lastBeatTrigger < 1800) {
                    const instBpm = 60000 / (now - this.lastBeatTrigger);
                    this.beatIntervals.push(instBpm);
                    if (this.beatIntervals.length > 5) this.beatIntervals.shift();
                    const avg = this.beatIntervals.reduce((a, b) => a + b, 0) / this.beatIntervals.length;
                    this.bpm = Math.round(Math.max(48, Math.min(160, avg)));
                }
                this.lastBeatTrigger = now;
            } else {
                this.audioPeak *= 0.88;
            }
        }

        _updateCardiacAnimation(dt, elapsed) {
            const prof = this.getScenarioProfile();

            // Determine current cycle frequency (irregular AFib varies per beat)
            const effectiveBpm = prof.irregular
                ? this.currentCycleBpm
                : (this.scenarioKey === 'normal' && this.isPlayingAudio ? this.bpm : prof.bpm);

            const prevP = this.cyclePhase;
            const nextP = prevP + dt * (effectiveBpm / 60);
            const wrapped = nextP >= 1;
            this.cyclePhase = ((nextP % 1) + 1) % 1;
            const p = this.cyclePhase;

            if (wrapped && prof.irregular) {
                this.currentCycleBpm = Math.round(74 + Math.random() * 72); // 74..146 BPM irregular AFib
            }

            // Fire beat callbacks for synchronized pathological synth audio
            if (this.onBeat) {
                if ((prevP < 0.04 && p >= 0.04) || (wrapped && p >= 0.04)) {
                    this.onBeat('S1', effectiveBpm);
                }
                if (prevP < 0.38 && p >= 0.38) {
                    this.onBeat('S2', effectiveBpm);
                }
            }

            // Atrial contraction (absent / fibrillating in AFib)
            const atrialKick = prof.fibrillateAtria
                ? 0.08 * Math.sin(elapsed * 26)
                : Math.exp(-Math.pow((p - 0.90) / 0.06, 2));
            // Ventricular systole (0.04 -> 0.36)
            const systoleWave = (p >= 0.02 && p <= 0.40)
                ? Math.sin(((p - 0.02) / 0.38) * Math.PI)
                : 0;
            // S1 & S2 sharp impulses
            const s1Impulse = Math.exp(-Math.pow((p - 0.05) / 0.035, 2));
            const s2Impulse = Math.exp(-Math.pow((p - 0.38) / 0.035, 2));

            // Blend audio reactivity when wav/synth is active
            const audioBoost = this.isPlayingAudio ? (this.audioEnergy * 0.55 + this.audioPeak * 0.45) : 0;
            const ventContract = Math.min(1, systoleWave * 0.72 + audioBoost * 0.42);
            const atriaContract = prof.fibrillateAtria
                ? (0.04 + 0.035 * Math.sin(elapsed * 32))
                : Math.min(1, atrialKick * 0.65 + (1 - systoleWave) * 0.08 + audioBoost * 0.12);

            // Deform chambers smoothly (including pathological hypertrophy/enlargement)
            if (this.chambers.lv) {
                const baseLv = prof.lvScale || 1.0;
                const s = (1 - ventContract * 0.13) * baseLv;
                this.chambers.lv.mesh.scale.set(s, (1 - ventContract * 0.08) * baseLv, s);
                this.chambers.lv.mat.emissiveIntensity = 0.22 + ventContract * 0.5 + audioBoost * 0.4;
            }
            if (this.chambers.rv) {
                const s = 1 - ventContract * 0.12;
                this.chambers.rv.mesh.scale.set(s, 1 - ventContract * 0.07, s);
                this.chambers.rv.mat.emissiveIntensity = 0.20 + ventContract * 0.45 + audioBoost * 0.35;
            }
            if (this.chambers.ra) {
                const tremor = prof.fibrillateAtria ? Math.sin(elapsed * 34) * 0.035 : 0;
                const s = 1 - atriaContract * 0.11 + ventContract * 0.05 + tremor;
                this.chambers.ra.mesh.scale.set(s, s, s);
            }
            if (this.chambers.la) {
                const baseLa = prof.laScale || 1.0;
                const tremor = prof.fibrillateAtria ? Math.cos(elapsed * 29) * 0.035 : 0;
                const s = (1 - atriaContract * 0.11 + ventContract * 0.05 + tremor) * baseLa;
                this.chambers.la.mesh.scale.set(s, s, s);
            }

            // Chamber X-ray opacity & focused highlighting
            const targetOpacity = this.xrayMode ? 0.28 : 0.72;
            const activePt = this.activePointId && this.activeState === 'closed'
                ? POINT_DEFINITIONS[this.activePointId]
                : null;

            Object.values(this.chambers).forEach((ch) => {
                ch.mat.opacity += (targetOpacity - ch.mat.opacity) * 0.12;
            });
            this.vesselMaterials.forEach((m) => {
                const goalOp = this.xrayMode ? 0.42 : 0.74;
                m.opacity += (goalOp - m.opacity) * 0.12;
            });

            // Valve open/close animation with pathological stenosis & regurgitation limits
            const isSystole = p >= 0.04 && p <= 0.39;
            const avOpenGoal = isSystole
                ? prof.mitralMinOpen
                : Math.min(prof.mitralMaxOpen, 0.88 + Math.max(0, atrialKick) * 0.12);
            const slOpenGoal = isSystole ? prof.aorticMaxOpen : prof.aorticMinOpen;

            const valveGoals = {
                aortic: slOpenGoal,
                pulmonary: isSystole ? 0.92 : 0.02,
                mitral: avOpenGoal,
                tricuspid: isSystole ? 0.02 : (0.88 + Math.max(0, atrialKick) * 0.12)
            };

            Object.entries(this.valves).forEach(([vKey, vObj]) => {
                const goal = valveGoals[vKey];
                vObj.openAmount += (goal - vObj.openAmount) * 0.26;

                // Rotate leaflets outward into flow direction vs flat when closed
                const hingeAngle = vObj.openAmount * 1.15 * vObj.openDir;
                vObj.leaflets.forEach((pivot) => {
                    pivot.rotation.z = -hingeAngle;
                });

                const isFocused = activePt && (
                    activePt.valveKey === vKey ||
                    (activePt.valveKey === 'erb' && (vKey === 'aortic' || vKey === 'pulmonary'))
                );
                const isPathologyValve = prof.stenosis === vKey || prof.regurg === vKey;

                if (isPathologyValve) {
                    vObj.ringMat.color.setHex(0xf59e0b);
                    vObj.glowMat.color.setHex(0xf59e0b);
                } else {
                    vObj.ringMat.color.copy(vObj.baseColor);
                    vObj.glowMat.color.copy(vObj.baseColor);
                }

                const baseScale = prof.stenosis === vKey ? 0.85 : 1.0;
                vObj.ringMat.opacity = isFocused || isPathologyValve ? 1.0 : 0.65;
                vObj.glowMat.opacity = isFocused
                    ? (0.45 + audioBoost * 0.45)
                    : (isPathologyValve ? 0.35 : 0.16);
                vObj.leafletMat.emissiveIntensity = isFocused ? 0.95 : (isPathologyValve ? 0.65 : 0.35);
                vObj.group.scale.setScalar((isFocused ? (1.16 + audioBoost * 0.12) : 1.0) * baseScale);
            });

            // Inner heart light intensity
            this.innerHeartLight.intensity = 0.65 + (s1Impulse + s2Impulse) * 1.1 + audioBoost * 1.4;

            // Update blood particles (faster turbulent arterial stream in aortic stenosis)
            this.bloodStreams.forEach((stream) => {
                let speed = isSystole
                    ? (stream.phaseType === 'arterial' ? 0.42 : 0.28)
                    : (stream.phaseType === 'arterial' ? 0.14 : 0.24);
                if (prof.stenosis === 'aortic' && stream.phaseType === 'arterial' && isSystole) {
                    speed = 0.72;
                } else if (prof.stenosis === 'mitral' && stream.phaseType === 'arterial' && !isSystole) {
                    speed = 0.08;
                }
                const extra = audioBoost * 0.25;
                const posAttr = stream.geo.attributes.position;
                for (let i = 0; i < stream.count; i++) {
                    stream.progress[i] = (((stream.progress[i] + dt * (speed + extra)) % 1) + 1) % 1;
                    const pt = stream.curve.getPointAt(stream.progress[i]);
                    posAttr.setXYZ(i, pt.x, pt.y, pt.z);
                }
                posAttr.needsUpdate = true;
                stream.mat.opacity = 0.55 + audioBoost * 0.4;
            });

            // Update Pathological Regurgitant Reverse Jets
            Object.entries(this.regurgStreams).forEach(([rKey, jet]) => {
                const active = prof.regurg === rKey && (
                    (rKey === 'mitral' && isSystole) ||
                    (rKey === 'aortic' && !isSystole)
                );
                jet.points.visible = prof.regurg === rKey;
                if (jet.points.visible) {
                    const jetSpeed = active ? 0.85 : 0.08;
                    const posAttr = jet.geo.attributes.position;
                    for (let i = 0; i < jet.count; i++) {
                        jet.progress[i] = (((jet.progress[i] + dt * jetSpeed) % 1) + 1) % 1;
                        const pt = jet.curve.getPointAt(jet.progress[i]);
                        posAttr.setXYZ(i, pt.x, pt.y, pt.z);
                    }
                    posAttr.needsUpdate = true;
                    jet.mat.opacity = active ? 0.95 : 0.12;
                }
            });

            // Update Hotspot 3D Rings
            Object.entries(this.hotspots).forEach(([idStr, hs]) => {
                const id = Number(idStr);
                const isClosed = this.activePointId === id && this.activeState === 'closed';
                const isOpened = this.activePointId === id && this.activeState === 'opened';
                const isExamTarget = this.examTargetId === id;

                if (isClosed) {
                    hs.coreMat.color.setHex(0x10b981);
                    hs.pulseMat.color.setHex(0x34d399);
                    const wave = (elapsed * 1.8) % 1;
                    hs.pulseRing.scale.setScalar(1 + wave * 2.4 + audioBoost * 0.9);
                    hs.pulseMat.opacity = (1 - wave) * 0.85;
                } else if (isOpened) {
                    hs.coreMat.color.setHex(0xf43f5e);
                    hs.pulseMat.color.setHex(0xfb7185);
                    hs.pulseRing.scale.setScalar(1.2);
                    hs.pulseMat.opacity = 0.45;
                } else if (isExamTarget) {
                    hs.coreMat.color.setHex(0xa855f7);
                    hs.pulseMat.color.setHex(0xc084fc);
                    const wave = (elapsed * 1.2) % 1;
                    hs.pulseRing.scale.setScalar(1 + wave * 1.6);
                    hs.pulseMat.opacity = (1 - wave) * 0.65;
                } else {
                    hs.coreMat.color.setHex(0x38bdf8);
                    hs.pulseMat.color.setHex(0x38bdf8);
                    hs.pulseRing.scale.setScalar(1.0);
                    hs.pulseMat.opacity = 0.25;
                }
                hs.pulseRing.lookAt(this.camera.position);
            });

            // Notify phase change for UI valves matrix
            const phaseLabel = isSystole ? 'SISTOLA (S1)' : 'DIASTOLA (S2)';
            if (phaseLabel !== this.currentCardiacLabel || this.onPhaseChange) {
                this.currentCardiacLabel = phaseLabel;
                if (this.onPhaseChange) {
                    this.onPhaseChange({
                        isSystole,
                        label: phaseLabel,
                        bpm: Math.round(effectiveBpm),
                        scenario: this.scenarioKey,
                        irregular: prof.irregular,
                        valves: {
                            aortic: valveGoals.aortic > 0.45,
                            pulmonary: valveGoals.pulmonary > 0.45,
                            tricuspid: valveGoals.tricuspid > 0.45,
                            mitral: valveGoals.mitral > 0.45
                        }
                    });
                }
            }
        }

        _updateCamera() {
            const lerpFactor = this.userDragging ? 0.25 : 0.065;
            this.camCurrent.theta += (this.camGoal.theta - this.camCurrent.theta) * lerpFactor;
            this.camCurrent.phi += (this.camGoal.phi - this.camCurrent.phi) * lerpFactor;
            this.camCurrent.radius += (this.camGoal.radius - this.camCurrent.radius) * lerpFactor;
            this.camCurrent.target.lerp(this.camGoal.target, lerpFactor);

            const r = this.camCurrent.radius;
            const sinPhi = Math.sin(this.camCurrent.phi);
            const x = this.camCurrent.target.x + r * sinPhi * Math.sin(this.camCurrent.theta);
            const y = this.camCurrent.target.y + r * Math.cos(this.camCurrent.phi);
            const z = this.camCurrent.target.z + r * sinPhi * Math.cos(this.camCurrent.theta);

            this.camera.position.set(x, y, z);
            this.camera.lookAt(this.camCurrent.target);
        }

        _updateProjectedLabels() {
            if (!this.labelsLayer) return;
            const w = this.canvas.clientWidth;
            const h = this.canvas.clientHeight;
            if (!w || !h) return;

            const proj = new THREE.Vector3();
            Object.entries(this.hotspots).forEach(([idStr, hs]) => {
                const badge = this.hotspotBadges[idStr];
                if (!badge) return;

                proj.copy(hs.posVec);
                proj.project(this.camera);

                if (proj.z > 1) {
                    badge.style.opacity = '0';
                    badge.style.pointerEvents = 'none';
                } else {
                    const rawX = (proj.x * 0.5 + 0.5) * w;
                    const rawY = (-proj.y * 0.5 + 0.5) * h;
                    const padX = Math.min(46, w * 0.14);
                    const x = Math.max(padX, Math.min(w - padX, rawX));
                    const y = Math.max(28, Math.min(h - 14, rawY));
                    badge.style.left = `${x}px`;
                    badge.style.top = `${y}px`;
                    badge.style.opacity = '1';
                    badge.style.pointerEvents = 'auto';
                }
            });
        }

        _animate() {
            let lastTime = performance.now();
            const startTime = lastTime;

            const loop = (now) => {
                requestAnimationFrame(loop);
                const rawDt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
                const dt = rawDt * this.timeScale;
                lastTime = now;
                const elapsed = Math.max(0, (now - startTime) / 1000);

                // Subtle organic float
                this.heartGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.04;

                this._updateCardiacAnimation(dt, elapsed);
                this._updateCamera();
                this.renderer.render(this.scene, this.camera);
                this._updateProjectedLabels();
            };
            requestAnimationFrame(loop);
        }
    }

    global.Heart3DViewer = Heart3DViewer;
    global.HEART_POINT_DEFINITIONS = POINT_DEFINITIONS;
})(window);
