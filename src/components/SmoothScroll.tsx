'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/dist/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Tell ScrollTrigger to ignore mobile address bar / viewport resize events
// so pinned sections and 3D scenes don't jump when the address bar collapses
ScrollTrigger.config({
  ignoreMobileResize: true,
});

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches);

    const lenis = new Lenis({
      duration: isMobile ? 0.9 : 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), 
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      syncTouch: isMobile,
      syncTouchLerp: 0.1,
      touchInertiaExponent: 1.6,
      touchMultiplier: isMobile ? 1.15 : 1,
    });

    if (typeof window !== 'undefined') {
      (window as any).lenis = lenis;
    }

    // Keep GSAP ScrollTrigger in sync with Lenis
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);

    gsap.ticker.lagSmoothing(500, 33);

    return () => {
      if (typeof window !== 'undefined' && (window as any).lenis === lenis) {
        delete (window as any).lenis;
      }
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      gsap.ticker.remove(tick);
    };
  }, []);

  return <>{children}</>;
}
