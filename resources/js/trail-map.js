import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
maplibregl.config.WORKER_URL = maplibreWorkerUrl;

/**
 * Smooth raw waypoints into a curved GPS-like trail using Catmull-Rom splines
 * and precompute cumulative arc-length so animation speed stays constant.
 */
function buildSmoothRoute(rawCoords, subdivisions = 8) {
    if (!rawCoords || rawCoords.length < 2) {
        return { points: [], cumDist: [0], totalDist: 1 };
    }

    const points = [];
    const n = rawCoords.length;

    for (let i = 0; i < n - 1; i++) {
        const p0 = rawCoords[Math.max(0, i - 1)];
        const p1 = rawCoords[i];
        const p2 = rawCoords[i + 1];
        const p3 = rawCoords[Math.min(n - 1, i + 2)];

        for (let step = 0; step < subdivisions; step++) {
            const t = step / subdivisions;
            const t2 = t * t;
            const t3 = t2 * t;

            const interp = (a, b, c, d) =>
                0.5 *
                (2 * b +
                    (-a + c) * t +
                    (2 * a - 5 * b + 4 * c - d) * t2 +
                    (-a + 3 * b - 3 * c + d) * t3);

            points.push([
                interp(p0[0], p1[0], p2[0], p3[0]),
                interp(p0[1], p1[1], p2[1], p3[1]),
                interp(p0[2], p1[2], p2[2], p3[2]),
            ]);
        }
    }

    points.push(rawCoords[n - 1]);

    // Precompute cumulative distance for constant-speed progress sampling
    const cumDist = [0];
    let totalDist = 0;

    for (let i = 1; i < points.length; i++) {
        const dx = points[i][0] - points[i - 1][0];
        const dy = points[i][1] - points[i - 1][1];
        totalDist += Math.hypot(dx, dy);
        cumDist.push(totalDist);
    }

    return { points, cumDist, totalDist: totalDist || 1 };
}

/**
 * Sample exact position, elevation, and drawn trail segment at normalized progress t in [0, 1].
 * Always guarantees at least 2 coordinates for valid GeoJSON LineString rendering.
 */
function sampleRouteByProgress(smoothRoute, t) {
    const { points, cumDist, totalDist } = smoothRoute;
    if (!points.length) {
        return {
            lngLat: [110.4302, -7.5855],
            elevation: 895,
            segmentCoords: [
                [110.4302, -7.5855],
                [110.4302, -7.5855],
            ],
        };
    }

    const clamped = Math.max(0, Math.min(1, t));
    const targetDist = clamped * totalDist;

    let idx = 0;
    while (idx < cumDist.length - 2 && cumDist[idx + 1] < targetDist) {
        idx++;
    }

    const segStart = cumDist[idx];
    const segEnd = cumDist[idx + 1];
    const segLen = segEnd - segStart || 1;
    const localT = Math.max(0, Math.min(1, (targetDist - segStart) / segLen));

    const p0 = points[idx];
    const p1 = points[idx + 1];

    const lng = p0[0] + (p1[0] - p0[0]) * localT;
    const lat = p0[1] + (p1[1] - p0[1]) * localT;
    const elev = p0[2] + (p1[2] - p0[2]) * localT;

    const segmentCoords = points.slice(0, idx + 1).map((c) => [c[0], c[1]]);
    segmentCoords.push([lng, lat]);

    return {
        lngLat: [lng, lat],
        elevation: Math.round(elev),
        segmentCoords,
    };
}

/**
 * Render the minimal SVG elevation profile and return an updater for the active dot.
 */
function initElevationProfile(points) {
    const linePath = document.getElementById('elevation-line');
    const areaPath = document.getElementById('elevation-area');
    const dot = document.getElementById('elevation-dot');

    if (!linePath || !areaPath || !dot || points.length < 2) {
        return () => {};
    }

    const width = 360;
    const height = 120;
    const padX = 12;
    const padY = 16;

    const elevations = points.map((c) => c[2]);
    const minE = Math.min(...elevations) - 30;
    const maxE = Math.max(...elevations) + 30;

    const svgPoints = points.map((c, i) => {
        const x = padX + (i / (points.length - 1)) * (width - padX * 2);
        const norm = (c[2] - minE) / (maxE - minE);
        const y = height - padY - norm * (height - padY * 2);
        return [x, y];
    });

    const dLine = svgPoints
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
        .join(' ');
    const dArea = `${dLine} L ${svgPoints[svgPoints.length - 1][0].toFixed(1)} ${(height - padY).toFixed(1)} L ${svgPoints[0][0].toFixed(1)} ${(height - padY).toFixed(1)} Z`;

    linePath.setAttribute('d', dLine);
    areaPath.setAttribute('d', dArea);

    const updateDot = (progress) => {
        const clamped = Math.max(0, Math.min(1, progress));
        const scaled = clamped * (svgPoints.length - 1);
        const idx = Math.min(Math.floor(scaled), svgPoints.length - 2);
        const localT = scaled - idx;
        const x = svgPoints[idx][0] + (svgPoints[idx + 1][0] - svgPoints[idx][0]) * localT;
        const y = svgPoints[idx][1] + (svgPoints[idx + 1][1] - svgPoints[idx][1]) * localT;
        dot.setAttribute('cx', x.toFixed(1));
        dot.setAttribute('cy', y.toFixed(1));
    };

    updateDot(0);
    return updateDot;
}

export function initMerapiMap() {
    const dataEl = document.getElementById('merapi-route-data');
    const mapContainer = document.getElementById('merapi-map');
    if (!dataEl || !mapContainer) return;

    const routeData = JSON.parse(dataEl.textContent);
    const smoothRoute = buildSmoothRoute(routeData.coordinates, 8);
    const smoothCoords2D = smoothRoute.points.map((p) => [p[0], p[1]]);
    const checkpoints = routeData.checkpoints;

    const hudDistance = document.getElementById('hud-distance');
    const hudElevation = document.getElementById('hud-elevation');
    const cpButtons = Array.from(document.querySelectorAll('[data-checkpoint-index]'));
    const jumpButtons = Array.from(document.querySelectorAll('[data-jump-checkpoint]'));
    const scrollToMapLinks = Array.from(document.querySelectorAll('[data-scroll-to="#map"]'));
    const btnReplay = document.getElementById('btn-replay-route');
    const btnTogglePitch = document.getElementById('btn-toggle-pitch');
    const btnReset = document.getElementById('btn-reset-view');

    const updateElevationDot = initElevationProfile(smoothRoute.points);

    const mapStyle = {
        version: 8,
        sources: {
            'esri-topo': {
                type: 'raster',
                tiles: [
                    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
                ],
                tileSize: 256,
                maxzoom: 18,
                attribution: '&copy; Esri, OpenStreetMap contributors',
            },
            'terrain-dem': {
                type: 'raster-dem',
                tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
                encoding: 'terrarium',
                tileSize: 256,
                maxzoom: 14,
            },
            'hillshade-dem': {
                type: 'raster-dem',
                tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
                encoding: 'terrarium',
                tileSize: 256,
                maxzoom: 14,
            },
        },
        layers: [
            {
                id: 'base-tiles',
                type: 'raster',
                source: 'esri-topo',
                paint: {
                    'raster-saturation': -0.2,
                    'raster-contrast': 0.05,
                    'raster-brightness-max': 0.96,
                },
            },
            {
                id: 'merapi-hillshade',
                type: 'hillshade',
                source: 'hillshade-dem',
                paint: {
                    'hillshade-exaggeration': 0.45,
                    'hillshade-highlight-color': '#C5E094',
                    'hillshade-shadow-color': '#468129',
                    'hillshade-accent-color': '#5B906B',
                },
            },
        ],
        sky: {
            'sky-color': '#F3EFEA',
            'horizon-color': '#C5E094',
            'fog-color': '#F3EFEA',
            'sky-horizon-blend': 0.5,
            'horizon-fog-blend': 0.65,
            'fog-ground-blend': 0.45,
        },
    };

    const map = new maplibregl.Map({
        container: mapContainer,
        style: mapStyle,
        center: routeData.center,
        zoom: routeData.zoom - 1.25,
        pitch: 16,
        bearing: routeData.bearing - 28,
        maxPitch: 75,
        antialias: true,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    const markerElements = [];
    let routeTween = null;
    let haloTween = null;
    let isStyleReady = false;
    let pendingAutoPlay = false;
    let hasAutoPlayed = false;
    let userTookControl = false;
    let is3D = true;

    const setReplayButtonLabel = (label) => {
        if (!btnReplay) return;
        const span = btnReplay.querySelector('span');
        if (span) span.textContent = label;
    };

    const setActiveCheckpointUI = (activeIndex) => {
        cpButtons.forEach((btn, i) => {
            btn.classList.toggle('is-active', i === activeIndex);
        });
        markerElements.forEach((el, i) => {
            if (el) el.classList.toggle('is-active', i === activeIndex);
        });
    };

    const updateProgressVisuals = (progress) => {
        const sample = sampleRouteByProgress(smoothRoute, progress);

        if (isStyleReady) {
            const activeSource = map.getSource('route-active');
            if (activeSource) {
                activeSource.setData({
                    type: 'Feature',
                    geometry: {
                        type: 'LineString',
                        coordinates: sample.segmentCoords,
                    },
                });
            }

            const runnerSource = map.getSource('runner-point');
            if (runnerSource) {
                runnerSource.setData({
                    type: 'Feature',
                    geometry: {
                        type: 'Point',
                        coordinates: sample.lngLat,
                    },
                });
            }
        }

        if (hudDistance) {
            hudDistance.textContent = `${(progress * 10).toFixed(1)} KM`;
        }
        if (hudElevation) {
            hudElevation.textContent = `${sample.elevation} M`;
        }

        updateElevationDot(progress);
        return sample;
    };

    const stopRouteAnimation = () => {
        if (routeTween) {
            routeTween.kill();
            routeTween = null;
        }
        setReplayButtonLabel('Putar Rute');
    };

    const focusCheckpoint = (index) => {
        const cp = checkpoints[index];
        if (!cp) return;

        userTookControl = true;
        stopRouteAnimation();
        setActiveCheckpointUI(index);
        updateProgressVisuals(cp.progress);

        map.flyTo({
            center: cp.camera.center,
            zoom: cp.camera.zoom,
            pitch: is3D ? cp.camera.pitch : 0,
            bearing: is3D ? cp.camera.bearing : 0,
            duration: 1300,
            essential: true,
        });
    };

    const playRouteAnimation = () => {
        if (!isStyleReady) {
            pendingAutoPlay = true;
            return;
        }

        // Toggle pause if already playing
        if (routeTween && routeTween.isActive()) {
            stopRouteAnimation();
            return;
        }

        stopRouteAnimation();
        map.stop(); // Cancel any active flyTo/easeTo so GSAP has exclusive camera control
        setReplayButtonLabel('Jeda');

        const startSample = sampleRouteByProgress(smoothRoute, 0);
        const overviewCenter = routeData.center;

        // GSAP drives progress, camera orbit, pitch curve, and zoom in lockstep
        const animState = {
            progress: 0,
            bearing: routeData.bearing - 14,
            zoomOffset: 0,
            pitchOffset: 0,
        };

        // Smooth camera blend from current view into the trail start, then full 10K flyover
        const tl = gsap.timeline({
            onComplete: () => {
                routeTween = null;
                setReplayButtonLabel('Putar Ulang');
                // Pull back slightly to frame the full completed 10K loop
                map.easeTo({
                    center: overviewCenter,
                    zoom: routeData.zoom,
                    pitch: is3D ? routeData.pitch : 0,
                    bearing: is3D ? routeData.bearing + 24 : 0,
                    duration: 1100,
                });
            },
        });

        tl.to(animState, {
            progress: 1,
            bearing: routeData.bearing + 56,
            duration: 8,
            ease: 'power1.inOut',
            onUpdate: () => {
                const sample = updateProgressVisuals(animState.progress);

                // Smoothly follow runner while keeping Merapi slope framed
                const followWeight = 0.58;
                const camLng = overviewCenter[0] * (1 - followWeight) + sample.lngLat[0] * followWeight;
                const camLat = overviewCenter[1] * (1 - followWeight) + sample.lngLat[1] * followWeight;

                // Dynamic elevation climb feel: zoom closer & pitch gently near Plawangan Ridge (~0.5 progress)
                const climbArc = Math.sin(animState.progress * Math.PI);
                const dynamicZoom = routeData.zoom + climbArc * 0.7;
                const dynamicPitch = is3D ? Math.min(62, routeData.pitch + climbArc * 6) : 0;
                const dynamicBearing = is3D ? animState.bearing : 0;

                map.jumpTo({
                    center: [camLng, camLat],
                    zoom: dynamicZoom,
                    pitch: dynamicPitch,
                    bearing: dynamicBearing,
                });

                // Sync active checkpoint highlight
                let activeIdx = 0;
                for (let i = 0; i < checkpoints.length; i++) {
                    if (animState.progress >= checkpoints[i].progress - 0.03) {
                        activeIdx = i;
                    }
                }
                setActiveCheckpointUI(activeIdx);
            },
        });

        // Initial frame
        updateProgressVisuals(0);
        if (is3D) {
            map.jumpTo({
                center: [
                    overviewCenter[0] * 0.42 + startSample.lngLat[0] * 0.58,
                    overviewCenter[1] * 0.42 + startSample.lngLat[1] * 0.58,
                ],
                zoom: routeData.zoom,
                pitch: routeData.pitch,
                bearing: animState.bearing,
            });
        }

        routeTween = tl;
    };

    const setupMapLayers = () => {
        if (isStyleReady) return;
        isStyleReady = true;

        // Enable real 3D mountain terrain safely after style initializes
        if (is3D && map.getSource('terrain-dem')) {
            map.setTerrain({ source: 'terrain-dem', exaggeration: 1.5 });
        }

        // Full ghost trail loop (smoothed)
        map.addSource('route-full', {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: {
                    type: 'LineString',
                    coordinates: smoothCoords2D,
                },
            },
        });

        map.addLayer({
            id: 'route-full-line',
            type: 'line',
            source: 'route-full',
            layout: {
                'line-join': 'round',
                'line-cap': 'round',
            },
            paint: {
                'line-color': '#5B906B',
                'line-width': 4,
                'line-opacity': 0.4,
                'line-dasharray': [2, 2],
            },
        });

        // GSAP animated active trail (initialized with 2 valid points)
        const initialSample = sampleRouteByProgress(smoothRoute, 0);
        map.addSource('route-active', {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: {
                    type: 'LineString',
                    coordinates: initialSample.segmentCoords,
                },
            },
        });

        map.addLayer({
            id: 'route-active-casing',
            type: 'line',
            source: 'route-active',
            layout: {
                'line-join': 'round',
                'line-cap': 'round',
            },
            paint: {
                'line-color': '#468129',
                'line-width': 8,
                'line-opacity': 0.95,
            },
        });

        map.addLayer({
            id: 'route-active-core',
            type: 'line',
            source: 'route-active',
            layout: {
                'line-join': 'round',
                'line-cap': 'round',
            },
            paint: {
                'line-color': '#C5E094',
                'line-width': 3.2,
                'line-opacity': 1,
            },
        });

        // Live runner indicator
        map.addSource('runner-point', {
            type: 'geojson',
            data: {
                type: 'Feature',
                geometry: {
                    type: 'Point',
                    coordinates: initialSample.lngLat,
                },
            },
        });

        map.addLayer({
            id: 'runner-halo',
            type: 'circle',
            source: 'runner-point',
            paint: {
                'circle-radius': 12,
                'circle-color': '#C5E094',
                'circle-opacity': 0.6,
            },
        });

        map.addLayer({
            id: 'runner-dot',
            type: 'circle',
            source: 'runner-point',
            paint: {
                'circle-radius': 6.5,
                'circle-color': '#468129',
                'circle-stroke-width': 2.5,
                'circle-stroke-color': '#F3EFEA',
            },
        });

        // Continuous GSAP pulse on the runner halo
        const haloState = { radius: 10, opacity: 0.65 };
        haloTween = gsap.to(haloState, {
            radius: 20,
            opacity: 0.12,
            duration: 1.15,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
            onUpdate: () => {
                if (map.getLayer('runner-halo')) {
                    map.setPaintProperty('runner-halo', 'circle-radius', haloState.radius);
                    map.setPaintProperty('runner-halo', 'circle-opacity', haloState.opacity);
                }
            },
        });

        // Checkpoint HTML markers
        checkpoints.forEach((cp, index) => {
            if (index === checkpoints.length - 1) {
                markerElements.push(markerElements[0]);
                return;
            }

            const el = document.createElement('button');
            el.type = 'button';
            el.className = `merapi-marker ${index === 0 ? 'is-active' : ''}`;
            el.textContent = cp.code;
            el.setAttribute('aria-label', `${cp.code} ${cp.name}`);
            el.addEventListener('click', () => focusCheckpoint(index));

            new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat(cp.coordinates)
                .addTo(map);

            markerElements.push(el);
        });

        // If user already scrolled to the map before style finished, play immediately
        if (pendingAutoPlay) {
            pendingAutoPlay = false;
            hasAutoPlayed = true;
            playRouteAnimation();
        }
    };

    // style.load fires immediately for inline styles without stalling on slow tiles
    map.on('style.load', setupMapLayers);
    if (map.isStyleLoaded()) {
        setupMapLayers();
    }

    // Cancel camera animation cleanly if user drags or zooms manually
    const cancelOnUserInteract = () => {
        userTookControl = true;
        if (routeTween && routeTween.isActive()) {
            stopRouteAnimation();
        }
    };
    map.on('dragstart', cancelOnUserInteract);
    map.on('wheel', cancelOnUserInteract);
    map.on('touchstart', cancelOnUserInteract);

    // Seamless Dynamic Morphing Transition on Scroll (Clip-Path + Scale + 3D Camera Tilt-Up)
    const mapSection = document.getElementById('map');
    const mapMorphStage = document.querySelector('.js-map-morph');
    const mapHead = document.querySelector('.js-map-head');
    const mapPanel = document.querySelector('.js-map-panel');
    const mapHud = document.querySelector('.js-map-hud');

    if (mapSection && mapMorphStage) {
        const morphTl = gsap.timeline({
            scrollTrigger: {
                trigger: mapSection,
                start: 'top 92%',
                end: 'top 18%',
                scrub: 0.85,
                onUpdate: (self) => {
                    // Continuously morph MapLibre 3D camera from aerial 2D-ish overview into 3D mountain relief
                    if (isStyleReady && !userTookControl && !hasAutoPlayed) {
                        const p = self.progress;
                        const eased = 1 - Math.pow(1 - p, 2.2);
                        const targetZoom = routeData.zoom - 1.25 + eased * 1.25;
                        const targetPitch = is3D ? 16 + eased * (routeData.pitch - 16) : 0;
                        const targetBearing = is3D ? routeData.bearing - 28 + eased * 28 : 0;

                        map.jumpTo({
                            center: routeData.center,
                            zoom: targetZoom,
                            pitch: targetPitch,
                            bearing: targetBearing,
                        });
                    }

                    // Seamlessly hand off into 10K route playback once morph completes
                    if (self.progress >= 0.9 && !hasAutoPlayed && !userTookControl) {
                        hasAutoPlayed = true;
                        playRouteAnimation();
                    }
                },
            },
        });

        morphTl.fromTo(
            mapMorphStage,
            {
                clipPath: 'inset(9% 11% 9% 11% round 56px)',
                scale: 0.92,
                y: 48,
                opacity: 0.72,
            },
            {
                clipPath: 'inset(0% 0% 0% 0% round 12px)',
                scale: 1,
                y: 0,
                opacity: 1,
                ease: 'none',
                duration: 1,
            },
            0
        );

        if (mapHead) {
            morphTl.fromTo(
                mapHead,
                { y: 28, opacity: 0 },
                { y: 0, opacity: 1, ease: 'none', duration: 0.55 },
                0
            );
        }

        if (mapPanel) {
            morphTl.fromTo(
                mapPanel,
                { y: 44, opacity: 0 },
                { y: 0, opacity: 1, ease: 'none', duration: 0.75 },
                0.22
            );
        }

        if (mapHud) {
            morphTl.fromTo(
                mapHud,
                { y: 16, opacity: 0 },
                { y: 0, opacity: 1, ease: 'none', duration: 0.4 },
                0.55
            );
        }
    }

    // Clicking "Lihat Peta" CTA triggers route animation right after scrolling into view
    scrollToMapLinks.forEach((link) => {
        link.addEventListener('click', () => {
            setTimeout(() => {
                if (!hasAutoPlayed) {
                    hasAutoPlayed = true;
                    playRouteAnimation();
                }
            }, 500);
        });
    });

    // Checkpoint sidebar buttons
    cpButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.checkpointIndex);
            focusCheckpoint(idx);
        });
    });

    // Bottom checkpoint table rows jump to map and focus checkpoint
    jumpButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = Number(btn.dataset.jumpCheckpoint);
            if (mapSection) {
                mapSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            setTimeout(() => focusCheckpoint(idx), 450);
        });
    });

    // Replay / Pause button
    if (btnReplay) {
        btnReplay.addEventListener('click', () => {
            userTookControl = true;
            hasAutoPlayed = true;
            playRouteAnimation();
        });
    }

    // 3D / 2D pitch toggle
    if (btnTogglePitch) {
        btnTogglePitch.addEventListener('click', () => {
            userTookControl = true;
            is3D = !is3D;
            btnTogglePitch.dataset.mode = is3D ? '3d' : '2d';
            btnTogglePitch.querySelector('span').textContent = is3D ? '3D' : '2D';
            btnTogglePitch.classList.toggle('is-active', !is3D);

            if (is3D) {
                if (map.getSource('terrain-dem')) {
                    map.setTerrain({ source: 'terrain-dem', exaggeration: 1.5 });
                }
                map.easeTo({ pitch: routeData.pitch, bearing: routeData.bearing, duration: 800 });
            } else {
                map.setTerrain(null);
                map.easeTo({ pitch: 0, bearing: 0, duration: 800 });
            }
        });
    }

    // Reset camera view
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            userTookControl = true;
            stopRouteAnimation();
            updateProgressVisuals(1);
            setActiveCheckpointUI(checkpoints.length - 1);
            map.flyTo({
                center: routeData.center,
                zoom: routeData.zoom,
                pitch: is3D ? routeData.pitch : 0,
                bearing: is3D ? routeData.bearing : 0,
                duration: 1100,
            });
        });
    }

    // Cleanup guard if needed
    window.addEventListener('beforeunload', () => {
        if (haloTween) haloTween.kill();
        if (routeTween) routeTween.kill();
    });
}
