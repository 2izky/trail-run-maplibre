import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Observer } from 'gsap/Observer';
import { SplitText } from 'gsap/SplitText';
import { initMerapiMap } from './trail-map';

gsap.registerPlugin(ScrollTrigger, Observer, SplitText);

function initEventLineSplits() {
    const scrollSplitTargets = gsap.utils.toArray('.js-split-scroll');
    const slide2SplitTargets = gsap.utils.toArray('.js-split-slide2');
    const slide1Instances = [];
    const slide2Instances = [];

    const playSplitReveal = (instances) => {
        instances.forEach((inst, groupIdx) => {
            if (inst.lines && inst.lines.length) {
                gsap.fromTo(
                    inst.lines,
                    { yPercent: 120 },
                    {
                        yPercent: 0,
                        duration: 0.72,
                        stagger: 0.08,
                        delay: groupIdx * 0.08,
                        ease: 'power3.out',
                        overwrite: 'auto',
                    }
                );
            }
        });
    };

    document.fonts.ready.then(() => {
        if (scrollSplitTargets.length) {
            gsap.set(scrollSplitTargets, { opacity: 1 });

            scrollSplitTargets.forEach((text) => {
                const inst = SplitText.create(text, {
                    type: 'words,lines',
                    mask: 'lines',
                    linesClass: 'line',
                    autoSplit: true,
                    onSplit: (instance) => {
                        return gsap.from(instance.lines, {
                            yPercent: 120,
                            duration: 0.72,
                            stagger: 0.08,
                            ease: 'power3.out',
                            scrollTrigger: {
                                trigger: '#event',
                                start: 'top 85%',
                                once: true,
                            },
                        });
                    },
                });
                slide1Instances.push(inst);
            });
        }

        slide2SplitTargets.forEach((text) => {
            const inst = SplitText.create(text, {
                type: 'words,lines',
                mask: 'lines',
                linesClass: 'line',
                autoSplit: true,
            });
            slide2Instances.push(inst);
        });

        ScrollTrigger.refresh();
    });

    return {
        replaySlide1: () => playSplitReveal(slide1Instances),
        replaySlide2: () => playSplitReveal(slide2Instances),
    };
}

function initEventSwipeSlider({ replaySlide1, replaySlide2 }) {
    const viewport = document.getElementById('event-slider');
    const track = document.getElementById('event-slider-track');
    const prevBtn = document.getElementById('event-prev');
    const nextBtn = document.getElementById('event-next');
    const counter = document.getElementById('event-slide-counter');

    if (!viewport || !track) return;

    const slides = Array.from(track.querySelectorAll('.event-slide'));
    const slideBg = viewport.querySelector('.js-slide-bg');
    const total = slides.length;
    if (total < 2) return;

    let currentIndex = 0;
    let dragDeltaX = 0;
    let isDragging = false;

    const getWidth = () => viewport.getBoundingClientRect().width || 1;

    const updateUI = () => {
        if (counter) {
            counter.textContent = `0${currentIndex + 1} / 0${total}`;
        }
        if (prevBtn) prevBtn.disabled = currentIndex === 0;
        if (nextBtn) nextBtn.disabled = currentIndex === total - 1;
    };

    const goToSlide = (targetIndex, immediate = false) => {
        const clamped = Math.max(0, Math.min(total - 1, targetIndex));
        const changedSlide = clamped !== currentIndex;
        currentIndex = clamped;
        const targetX = -currentIndex * getWidth();

        updateUI();

        if (immediate) {
            gsap.set(track, { x: targetX });
            if (slideBg) {
                gsap.set(slideBg, { scale: currentIndex === 1 ? 1 : 1.1, xPercent: currentIndex === 1 ? 0 : -6 });
            }
            return;
        }

        gsap.to(track, {
            x: targetX,
            duration: 0.72,
            ease: 'power3.out',
            overwrite: 'auto',
        });

        if (slideBg) {
            gsap.to(slideBg, {
                scale: currentIndex === 1 ? 1 : 1.1,
                xPercent: currentIndex === 1 ? 0 : -6,
                duration: 0.9,
                ease: 'power3.out',
                overwrite: 'auto',
            });
        }

        if (changedSlide) {
            if (currentIndex === 0 && typeof replaySlide1 === 'function') replaySlide1();
            if (currentIndex === 1 && typeof replaySlide2 === 'function') replaySlide2();
        }
    };

    // Initial state
    goToSlide(0, true);

    if (prevBtn) {
        prevBtn.addEventListener('click', () => goToSlide(currentIndex - 1));
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => goToSlide(currentIndex + 1));
    }

    // GSAP Observer for tactile touch & mouse horizontal swipe
    Observer.create({
        target: viewport,
        type: 'touch,pointer',
        lockAxis: true,
        tolerance: 8,
        onPress: () => {
            isDragging = true;
            dragDeltaX = 0;
            viewport.classList.add('is-dragging');
            gsap.killTweensOf(track);
        },
        onDrag: (self) => {
            if (!isDragging) return;
            if (Math.abs(self.deltaY) > Math.abs(self.deltaX) && Math.abs(dragDeltaX) < 10) {
                return;
            }

            dragDeltaX += self.deltaX;
            const width = getWidth();
            const base = -currentIndex * width;

            const atStartEdge = currentIndex === 0 && dragDeltaX > 0;
            const atEndEdge = currentIndex === total - 1 && dragDeltaX < 0;
            const effectiveDelta = atStartEdge || atEndEdge ? dragDeltaX * 0.22 : dragDeltaX;

            gsap.set(track, { x: base + effectiveDelta });

            if (slideBg) {
                const progress = Math.max(0, Math.min(1, (-base - effectiveDelta) / width));
                gsap.set(slideBg, {
                    scale: 1.1 - progress * 0.1,
                    xPercent: -6 + progress * 6,
                });
            }
        },
        onRelease: () => {
            if (!isDragging) return;
            isDragging = false;
            viewport.classList.remove('is-dragging');

            const threshold = Math.min(110, getWidth() * 0.16);
            if (dragDeltaX < -threshold && currentIndex < total - 1) {
                goToSlide(currentIndex + 1);
            } else if (dragDeltaX > threshold && currentIndex > 0) {
                goToSlide(currentIndex - 1);
            } else {
                goToSlide(currentIndex);
            }
            dragDeltaX = 0;
        },
    });

    // Keep slide alignment crisp on window resize
    window.addEventListener('resize', () => goToSlide(currentIndex, true));
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. Hero entrance choreography (clean Swiss motion)
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    heroTl
        .from('.js-hero-reveal', {
            y: 28,
            opacity: 0,
            duration: 0.78,
            stagger: 0.1,
        })
        .from(
            '.js-hero-visual',
            {
                opacity: 0,
                scale: 0.96,
                duration: 0.85,
            },
            '-=0.55'
        )
        .from(
            '.js-arc',
            {
                scale: 0.72,
                transformOrigin: '0% 100%',
                duration: 0.95,
                stagger: 0.07,
                ease: 'power2.out',
            },
            '-=0.72'
        );

    // 2. Scroll reveals for standard bands
    gsap.utils.toArray('.js-scroll-reveal').forEach((el) => {
        gsap.from(el, {
            y: 24,
            opacity: 0,
            duration: 0.75,
            ease: 'power2.out',
            scrollTrigger: {
                trigger: el,
                start: 'top 84%',
                once: true,
            },
        });
    });

    // 3. Smooth anchor navigation for CTA buttons
    document.querySelectorAll('[data-scroll-to]').forEach((trigger) => {
        trigger.addEventListener('click', (event) => {
            const targetSelector = trigger.getAttribute('data-scroll-to');
            const target = targetSelector ? document.querySelector(targetSelector) : null;
            if (!target) return;
            event.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    // 4. Initialize Responsive SplitText Line Splits (instant reveal like Slide 2)
    const splitControls = initEventLineSplits();

    // 5. Initialize About Event GSAP Swipe Slider
    initEventSwipeSlider(splitControls);

    // 6. Initialize MapLibre GL 3D Trail Map + Scroll Dynamic Morphing
    initMerapiMap();
});
