import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initMerapiMap } from './trail-map';

gsap.registerPlugin(ScrollTrigger);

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

    // 2. Scroll reveals for subsequent bands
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

    // 4. Initialize MapLibre GL 3D Trail Map
    initMerapiMap();
});
