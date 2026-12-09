import { useEffect, useId, useRef } from 'react';

interface LayerEntry {
  id: string;
  onClose: () => void;
}

const layerStack: LayerEntry[] = [];
let hasHistoryEntry = false;
let ignoringPopstate = false;
let listenersAttached = false;

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || layerStack.length === 0) return;
  const top = layerStack[layerStack.length - 1];
  if (!top) return;
  e.preventDefault();
  e.stopPropagation();
  top.onClose();
}

function handleGlobalPopState() {
  if (ignoringPopstate) {
    ignoringPopstate = false;
    return;
  }

  if (layerStack.length === 0) {
    hasHistoryEntry = false;
    return;
  }

  const top = layerStack.pop();
  if (layerStack.length > 0) {
    // Keep a history entry active for the remaining underlying layer(s)
    try {
      window.history.pushState({ roundOverlay: true }, '');
      hasHistoryEntry = true;
    } catch {
      hasHistoryEntry = false;
    }
  } else {
    hasHistoryEntry = false;
  }

  top?.onClose();
}

function ensureGlobalListeners() {
  if (listenersAttached || typeof window === 'undefined') return;
  window.addEventListener('keydown', handleGlobalKeyDown, true);
  window.addEventListener('popstate', handleGlobalPopState);
  listenersAttached = true;
}

function registerLayer(entry: LayerEntry) {
  ensureGlobalListeners();
  const existingIdx = layerStack.findIndex((item) => item.id === entry.id);
  if (existingIdx !== -1) {
    layerStack.splice(existingIdx, 1);
  }
  layerStack.push(entry);

  if (!hasHistoryEntry && typeof window !== 'undefined') {
    try {
      window.history.pushState({ roundOverlay: true }, '');
      hasHistoryEntry = true;
    } catch {
      hasHistoryEntry = false;
    }
  }
}

function unregisterLayer(id: string) {
  const idx = layerStack.findIndex((item) => item.id === id);
  if (idx !== -1) {
    layerStack.splice(idx, 1);
  }

  // Defer history cleanup to a microtask so switching from one modal to another
  // in the same render commit reuses the existing history entry cleanly.
  queueMicrotask(() => {
    if (layerStack.length === 0 && hasHistoryEntry && typeof window !== 'undefined') {
      hasHistoryEntry = false;
      try {
        if (window.history.state?.roundOverlay) {
          ignoringPopstate = true;
          window.history.back();
          window.setTimeout(() => {
            ignoringPopstate = false;
          }, 150);
        }
      } catch {
        ignoringPopstate = false;
      }
    }
  });
}

/**
 * Registers a modal, bottom sheet, drawer, popover, or pop menu onto the global
 * dismissal stack so Escape, browser/mobile Back button, and optional outside clicks
 * dismiss the topmost overlay cleanly.
 */
export function useDismissableLayer(
  open: boolean,
  onClose: () => void,
  options?: {
    containerRef?: React.RefObject<HTMLElement | null>;
    closeOnOutsideClick?: boolean;
  }
) {
  const id = useId();
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    registerLayer({
      id,
      onClose: () => onCloseRef.current(),
    });
    return () => {
      unregisterLayer(id);
    };
  }, [open, id]);

  const closeOnOutsideClick = options?.closeOnOutsideClick ?? false;
  const containerRef = options?.containerRef;

  useEffect(() => {
    if (!open || !closeOnOutsideClick || !containerRef) return;

    const handlePointerDown = (e: PointerEvent) => {
      const top = layerStack[layerStack.length - 1];
      if (!top || top.id !== id) return;
      const node = containerRef.current;
      if (node && !node.contains(e.target as Node)) {
        onCloseRef.current();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [open, closeOnOutsideClick, containerRef, id]);
}
