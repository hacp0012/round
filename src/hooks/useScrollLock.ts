import { useEffect } from 'react';

interface SavedRootStyles {
  htmlOverflow: string;
  htmlOverscrollBehavior: string;
  bodyOverscrollBehavior: string;
  bodyPaddingRight: string;
  scrollContainers: Array<{ el: HTMLElement; paddingRight: string }>;
}

let activeLockCount = 0;
let isDocumentLocked = false;
let savedStyles: SavedRootStyles | null = null;
let lastTouchX = 0;
let lastTouchY = 0;

function isScrollableElement(el: HTMLElement, axis: 'x' | 'y'): boolean {
  const style = window.getComputedStyle(el);
  if (axis === 'x') {
    return (
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      el.scrollWidth > el.clientWidth + 1
    );
  }
  return (
    (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
    el.scrollHeight > el.clientHeight + 1
  );
}

function canScrollFurther(
  el: HTMLElement,
  axis: 'x' | 'y',
  delta: number
): boolean {
  if (axis === 'x') {
    if (delta > 0) return el.scrollLeft > 0;
    if (delta < 0) return el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    return false;
  }
  // delta > 0: finger moving down -> scrolling up toward scrollTop === 0
  if (delta > 0) return el.scrollTop > 0;
  // delta < 0: finger moving up -> scrolling down toward scrollHeight
  if (delta < 0) return el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  return false;
}

function handleTouchStart(e: TouchEvent) {
  if (e.touches.length !== 1) return;
  lastTouchX = e.touches[0].clientX;
  lastTouchY = e.touches[0].clientY;
}

function handleTouchMove(e: TouchEvent) {
  if (!isDocumentLocked || e.touches.length !== 1) return;

  const target = e.target as HTMLElement | null;
  if (!target) {
    if (e.cancelable) e.preventDefault();
    return;
  }

  // Allow native range sliders inside modals
  if (target.closest('input[type="range"]')) return;

  const currentX = e.touches[0].clientX;
  const currentY = e.touches[0].clientY;
  const deltaX = currentX - lastTouchX;
  const deltaY = currentY - lastTouchY;
  lastTouchX = currentX;
  lastTouchY = currentY;

  if (deltaX === 0 && deltaY === 0) return;

  const dialog = target.closest('[data-scroll-lock-dialog="true"]');
  if (!dialog) {
    // Touching backdrop or anything outside an active dialog: always block scroll bleed
    if (e.cancelable) e.preventDefault();
    return;
  }

  const axis: 'x' | 'y' = Math.abs(deltaX) > Math.abs(deltaY) ? 'x' : 'y';
  const delta = axis === 'x' ? deltaX : deltaY;

  // Walk from target up through descendants of the dialog to find a scrollable area
  let node: HTMLElement | null = target;
  while (node && node !== dialog) {
    if (isScrollableElement(node, axis)) {
      if (canScrollFurther(node, axis, delta)) {
        // Native inner scroll is valid and within bounds
        return;
      }
      // At the boundary of a scrollable region with overscroll containment: stop propagation
      const style = window.getComputedStyle(node);
      const overscroll =
        axis === 'x' ? style.overscrollBehaviorX : style.overscrollBehaviorY;
      if (overscroll === 'contain' || overscroll === 'none') {
        break;
      }
    }
    node = node.parentElement;
  }

  // No scrollable container inside the dialog can consume this touch gesture
  if (e.cancelable) {
    e.preventDefault();
  }
}

function applyDocumentLock() {
  if (isDocumentLocked || typeof document === 'undefined') return;

  const html = document.documentElement;
  const body = document.body;

  const scrollContainers: Array<{ el: HTMLElement; paddingRight: string }> = [];
  if (window.innerWidth < 768) {
    document
      .querySelectorAll<HTMLElement>('[data-app-scroll-container="true"]')
      .forEach((el) => {
        const containerScrollbarWidth = el.offsetWidth - el.clientWidth;
        if (containerScrollbarWidth > 0) {
          scrollContainers.push({ el, paddingRight: el.style.paddingRight });
          const computedRight =
            Number.parseFloat(window.getComputedStyle(el).paddingRight) || 0;
          el.style.paddingRight = `${computedRight + containerScrollbarWidth}px`;
        }
      });
  }

  savedStyles = {
    htmlOverflow: html.style.overflow,
    htmlOverscrollBehavior: html.style.overscrollBehavior,
    bodyOverscrollBehavior: body.style.overscrollBehavior,
    bodyPaddingRight: body.style.paddingRight,
    scrollContainers,
  };

  // Compensate desktop scrollbar width so locking doesn't shift the layout horizontally
  const scrollbarWidth = window.innerWidth - html.clientWidth;
  if (scrollbarWidth > 0) {
    const computedRight =
      Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${computedRight + scrollbarWidth}px`;
  }

  // Lock <html> (viewport) without setting overflow:hidden on <body>,
  // so position:sticky ancestors (e.g. DesktopSidebar, PublicLayout header) never jump upward.
  html.dataset.scrollLocked = 'true';
  html.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  body.style.overscrollBehavior = 'none';

  document.addEventListener('touchstart', handleTouchStart, { passive: true });
  document.addEventListener('touchmove', handleTouchMove, { passive: false });

  isDocumentLocked = true;
}

function releaseDocumentLock() {
  if (!isDocumentLocked || typeof document === 'undefined') return;

  const html = document.documentElement;
  const body = document.body;

  document.removeEventListener('touchstart', handleTouchStart);
  document.removeEventListener('touchmove', handleTouchMove);

  delete html.dataset.scrollLocked;

  if (savedStyles) {
    html.style.overflow = savedStyles.htmlOverflow;
    html.style.overscrollBehavior = savedStyles.htmlOverscrollBehavior;
    body.style.overscrollBehavior = savedStyles.bodyOverscrollBehavior;
    body.style.paddingRight = savedStyles.bodyPaddingRight;
    savedStyles.scrollContainers.forEach(({ el, paddingRight }) => {
      el.style.paddingRight = paddingRight;
    });
    savedStyles = null;
  }

  isDocumentLocked = false;
}

function acquireScrollLock() {
  activeLockCount += 1;
  if (!isDocumentLocked) {
    applyDocumentLock();
  }
}

function decrementScrollLock() {
  activeLockCount = Math.max(0, activeLockCount - 1);
  // Defer DOM restoration to a microtask so chained modal transitions
  // (e.g., GroupDetailModal -> MobileMoneySheet in one click) keep the lock without flicker.
  queueMicrotask(() => {
    if (activeLockCount === 0 && isDocumentLocked) {
      releaseDocumentLock();
    }
  });
}

/**
 * Reference-counted scroll lock for modals and bottom sheets.
 * Locks both <html> and <body> (preventing scroll bleed even when <html> uses overflow-x: clip),
 * disables overscroll chaining, compensates desktop scrollbar width, and blocks touch bleed on iOS/mobile.
 */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    acquireScrollLock();
    return () => {
      decrementScrollLock();
    };
  }, [locked]);
}
