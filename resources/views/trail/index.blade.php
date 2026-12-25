@extends('layouts.app')

@section('title', $event['name'])

@section('content')
<header class="site-header">
    <div class="container-golden site-header__inner">
        <a href="#top" class="brand-mark">{{ $event['name'] }}</a>

        <nav class="site-nav" aria-label="Navigasi Utama">
            <a href="#event" class="nav-link">Event</a>
            <a href="#map" class="nav-link">Peta</a>
            <a href="#route" class="nav-link">Rute</a>
        </nav>

        <a href="#map" class="btn btn--primary btn--icon-right" data-scroll-to="#map">
            <span>Lihat Peta</span>
            <svg class="btn__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </a>
    </div>
</header>

<main id="top">
    {{-- HERO: Golden Ratio 61.8% / 38.2% --}}
    <section class="section-hero">
        <div class="container-golden grid-golden items-end">
            <div class="hero-copy">
                <h1 class="display-title js-hero-reveal">{{ $event['name'] }}</h1>

                <p class="body-copy hero-lead js-hero-reveal">
                    {{ $event['hero_copy'] }}
                </p>

                <div class="hero-actions js-hero-reveal">
                    <a href="#map" class="btn btn--primary btn--icon-right" data-scroll-to="#map">
                        <span>Lihat Peta</span>
                        <svg class="btn__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </a>

                    <a href="#event" class="btn btn--outline" data-scroll-to="#event">
                        <span>Tentang Event</span>
                    </a>
                </div>
            </div>

            <div class="hero-visual js-hero-visual" aria-hidden="true">
                <div class="contour-plate">
                    <svg class="contour-svg" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle class="js-arc" cx="0" cy="400" r="392" fill="#C5E094" />
                        <circle class="js-arc" cx="0" cy="400" r="316" fill="#7BA64A" />
                        <circle class="js-arc" cx="0" cy="400" r="242" fill="#5A8432" />
                        <circle class="js-arc" cx="0" cy="400" r="168" fill="#468129" />
                        <circle class="js-arc" cx="0" cy="400" r="98" fill="#5B906B" />
                    </svg>

                    <div class="hero-metrics">
                        <span class="metric-pill">{{ $event['distance_km'] }}</span>
                        <span class="metric-pill">{{ $event['elevation_gain'] }}</span>
                        <span class="metric-pill">{{ $event['cut_off_time'] }}</span>
                    </div>
                </div>
            </div>
        </div>
    </section>

    {{-- EVENT INTRO: GSAP Swipe Slider (2 Slides, Slide 2 with Aerial Background) --}}
    <section id="event" class="section-band section-event">
        <div class="container-golden">
            <div class="slider-toolbar js-scroll-reveal">
                <span id="event-slide-counter" class="slider-counter">01 / 02</span>

                <div class="slider-actions">
                    <button type="button" id="event-prev" class="btn btn--outline btn--icon-only" aria-label="Slide sebelumnya" disabled>
                        <svg class="btn__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M15.5 10H4.5M4.5 10L9.25 5.25M4.5 10L9.25 14.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                    <button type="button" id="event-next" class="btn btn--primary btn--icon-only" aria-label="Slide berikutnya">
                        <svg class="btn__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M4.5 10H15.5M15.5 10L10.75 5.25M15.5 10L10.75 14.75" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </button>
                </div>
            </div>

            <div id="event-slider" class="event-slider-viewport" role="region" aria-roledescription="carousel" aria-label="Tentang Event">
                <div id="event-slider-track" class="event-slider-track">
                    {{-- Slide 01 --}}
                    <article class="event-slide event-slide--light" data-slide-index="0">
                        <div class="grid-golden-reverse">
                            <div>
                                <h2 class="heading-title js-split-scroll">Tentang Event</h2>
                            </div>

                            <div class="event-body">
                                @foreach ($event['about_paragraphs'] as $paragraph)
                                    <p class="body-copy js-split-scroll">{{ $paragraph }}</p>
                                @endforeach

                                <dl class="spec-list">
                                    <div class="spec-row">
                                        <dt>Tanggal</dt>
                                        <dd>{{ $event['date'] }}</dd>
                                    </div>
                                    <div class="spec-row">
                                        <dt>Lokasi</dt>
                                        <dd>{{ $event['location'] }}</dd>
                                    </div>
                                    <div class="spec-row">
                                        <dt>Kategori</dt>
                                        <dd>{{ $event['category'] }}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>
                    </article>

                    {{-- Slide 02 (Drone Aerial Background) --}}
                    <article class="event-slide event-slide--aerial" data-slide-index="1">
                        <img
                            src="{{ asset('images/merapi-aerial.jpg') }}"
                            alt="Puncak Gunung Merapi"
                            class="event-slide__bg js-slide-bg"
                            draggable="false"
                        >
                        <div class="event-slide__scrim" aria-hidden="true"></div>

                        <div class="event-slide__content grid-golden-reverse">
                            <div>
                                <h2 class="heading-title js-split-slide2">Medan 10K</h2>
                            </div>

                            <div class="event-body">
                                <p class="body-copy js-split-slide2">{{ $event['hero_copy'] }}</p>

                                <dl class="spec-list">
                                    <div class="spec-row">
                                        <dt>Jarak</dt>
                                        <dd>{{ $event['distance_km'] }}</dd>
                                    </div>
                                    <div class="spec-row">
                                        <dt>Elevasi</dt>
                                        <dd>{{ $event['elevation_gain'] }}</dd>
                                    </div>
                                    <div class="spec-row">
                                        <dt>Puncak</dt>
                                        <dd>1375 M</dd>
                                    </div>
                                    <div class="spec-row">
                                        <dt>Batas Waktu</dt>
                                        <dd>{{ $event['cut_off_time'] }}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>
                    </article>
                </div>
            </div>
        </div>
    </section>

    {{-- INTERACTIVE 3D MAP: Dynamic Morphing Scroll Transition + Golden Ratio 61.8% / 38.2% --}}
    <section id="map" class="section-band section-map">
        <div class="container-golden">
            <div class="map-head js-map-head">
                <h2 class="heading-title">Peta Rute 10K</h2>

                <div class="map-controls">
                    <button type="button" id="btn-replay-route" class="btn btn--primary btn--icon-left">
                        <svg class="btn__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                            <path d="M6.5 4.75L15.25 10L6.5 15.25V4.75Z" fill="currentColor"/>
                        </svg>
                        <span>Putar Rute</span>
                    </button>

                    <button type="button" id="btn-toggle-pitch" class="btn btn--outline" data-mode="3d">
                        <span>3D</span>
                    </button>

                    <button type="button" id="btn-reset-view" class="btn btn--outline">
                        <span>Reset</span>
                    </button>
                </div>
            </div>

            <div class="grid-golden map-layout">
                <div class="map-stage js-map-morph">
                    <div id="merapi-map" class="map-canvas" role="region" aria-label="Peta 3D Rute Merapi 10K"></div>

                    <div class="map-hud js-map-hud" aria-live="polite">
                        <span id="hud-distance">0.0 KM</span>
                        <span class="hud-sep">/</span>
                        <span id="hud-elevation">895 M</span>
                    </div>
                </div>

                <aside class="checkpoint-panel js-map-panel" aria-label="Daftar Checkpoint">
                    <div class="checkpoint-list" id="checkpoint-list">
                        @foreach ($route['checkpoints'] as $index => $cp)
                            <button
                                type="button"
                                class="checkpoint-item {{ $index === 0 ? 'is-active' : '' }}"
                                data-checkpoint-index="{{ $index }}"
                            >
                                <span class="checkpoint-code">{{ $cp['code'] }}</span>
                                <span class="checkpoint-name">{{ $cp['name'] }}</span>
                                <span class="checkpoint-stat">{{ $cp['km'] }}</span>
                            </button>
                        @endforeach
                    </div>

                    <div class="elevation-card">
                        <svg id="elevation-svg" class="elevation-svg" viewBox="0 0 360 120" fill="none" aria-label="Profil Elevasi 10K">
                            <defs>
                                <linearGradient id="elevFill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#7BA64A" stop-opacity="0.38" />
                                    <stop offset="100%" stop-color="#C5E094" stop-opacity="0.04" />
                                </linearGradient>
                            </defs>
                            <path id="elevation-area" fill="url(#elevFill)" />
                            <path id="elevation-line" stroke="#468129" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
                            <circle id="elevation-dot" r="5" fill="#468129" stroke="#F3EFEA" stroke-width="2" />
                        </svg>
                    </div>
                </aside>
            </div>
        </div>
    </section>

    {{-- ROUTE DATA TABLE: Golden Ratio 38.2% / 61.8% --}}
    <section id="route" class="section-band section-route">
        <div class="container-golden grid-golden-reverse">
            <div class="js-scroll-reveal">
                <h2 class="heading-title">Checkpoint</h2>
            </div>

            <div class="route-table js-scroll-reveal">
                @foreach ($route['checkpoints'] as $index => $cp)
                    <button type="button" class="route-row" data-jump-checkpoint="{{ $index }}">
                        <span class="route-row__code">{{ $cp['code'] }}</span>
                        <span class="route-row__name">{{ $cp['name'] }}</span>
                        <span class="route-row__km">{{ $cp['km'] }}</span>
                        <span class="route-row__elev">{{ $cp['elevation'] }}</span>
                    </button>
                @endforeach
            </div>
        </div>
    </section>
</main>

<footer class="site-footer">
    <div class="container-golden site-footer__inner">
        <span>{{ $event['name'] }}</span>
        <span>{{ $event['location'] }}</span>
    </div>
</footer>

<script id="merapi-route-data" type="application/json">@json($route)</script>
@endsection
