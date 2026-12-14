import { animate, createTimeline, stagger, cubicBezier } from 'animejs';

export const EASE = {
  enter: cubicBezier(0.23, 1, 0.32, 1),
  exit: cubicBezier(0.7, 0, 0.84, 0),
  move: cubicBezier(0.77, 0, 0.175, 1),
  overshoot: cubicBezier(0.34, 1.56, 0.64, 1),
};

export const DURATION = {
  fast: 150,
  normal: 220,
  slow: 280,
};

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Stagger-animate a grid/list of cards on the compositor (transform + opacity only).
 * Caps animated nodes to 24 so large 200+ skill lists never drop frames.
 * Under prefers-reduced-motion, uses a gentle opacity-only fade with no movement.
 */
export function animateStaggerCards(container, selector, options = {}) {
  if (!container) return () => {};
  const all = Array.from(container.querySelectorAll(selector));
  if (all.length === 0) return () => {};

  const {
    maxAnimated = 24,
    translateY = [10, 0],
    scale = [0.98, 1],
    staggerMs = 16,
    startDelay = 15,
    duration = DURATION.normal,
  } = options;

  if (prefersReducedMotion()) {
    const anim = animate(all.slice(0, maxAnimated), {
      opacity: [0, 1],
      ease: 'outQuad',
      duration: 140,
    });
    for (const el of all.slice(maxAnimated)) {
      el.style.opacity = '1';
    }
    return () => {
      if (anim && typeof anim.pause === 'function') anim.pause();
    };
  }

  const animated = all.slice(0, maxAnimated);
  const rest = all.slice(maxAnimated);

  for (const el of rest) {
    el.style.opacity = '1';
    el.style.transform = 'none';
  }

  const anim = animate(animated, {
    opacity: [0, 1],
    translateY,
    scale,
    delay: stagger(staggerMs, { start: startDelay }),
    ease: EASE.enter,
    duration,
  });

  return () => {
    if (anim && typeof anim.pause === 'function') {
      anim.pause();
    }
  };
}

/**
 * Animate a single element entering (compositor-only).
 * Under prefers-reduced-motion, fades opacity gently without transform movement.
 */
export function animateEnter(el, options = {}) {
  if (!el) return () => {};
  if (prefersReducedMotion()) {
    const anim = animate(el, {
      opacity: [0, 1],
      ease: 'outQuad',
      duration: 140,
    });
    return () => {
      if (anim && typeof anim.pause === 'function') anim.pause();
    };
  }

  const {
    opacity = [0, 1],
    translateY = [8, 0],
    translateX = [0, 0],
    scale = [1, 1],
    duration = DURATION.normal,
    ease = EASE.enter,
  } = options;

  const anim = animate(el, {
    opacity,
    translateY,
    translateX,
    scale,
    ease,
    duration,
  });

  return () => {
    if (anim && typeof anim.pause === 'function') {
      anim.pause();
    }
  };
}

/**
 * Coordinate modal backdrop + dialog panel entrance with Anime.js v4 timeline.
 * Respects prefers-reduced-motion (gentle fade, no scale/translate).
 */
export function animateModalEnter(backdropEl, panelEl) {
  if (!backdropEl || !panelEl) return () => {};
  if (prefersReducedMotion()) {
    const tl = createTimeline({ defaults: { ease: 'outQuad' } });
    tl.add(backdropEl, { opacity: [0, 1], duration: 140 }).add(
      panelEl,
      { opacity: [0, 1], duration: 160 },
      '-=100'
    );
    return () => {
      if (tl && typeof tl.pause === 'function') tl.pause();
    };
  }

  const tl = createTimeline({ defaults: { ease: EASE.enter } });
  tl.add(backdropEl, {
    opacity: [0, 1],
    duration: 160,
  }).add(
    panelEl,
    {
      opacity: [0, 1],
      scale: [0.96, 1],
      translateY: [8, 0],
      duration: 220,
    },
    '-=110'
  );

  return () => {
    if (tl && typeof tl.pause === 'function') {
      tl.pause();
    }
  };
}
