import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

export interface OverlayLayerOptions {
  readonly lockScroll: boolean;
  readonly close: () => void;
  readonly restoreFocusTo?: HTMLElement | null;
}

export interface OverlayLayerHandle {
  readonly id: number;
  pop(restoreFocus?: boolean): void;
}

interface OverlayLayerEntry {
  readonly id: number;
  readonly lockScroll: boolean;
  readonly close: () => void;
  readonly restoreFocusTo: HTMLElement | null;
}

/**
 * Coordinates stacked overlay layers (Dialog, Drawer, Select) so that:
 * - Escape closes only the top-most open layer.
 * - Body scroll remains locked as long as any scroll-locking layer is open.
 * - Closing a layer restores focus to the element that was active before it opened.
 */
@Injectable({ providedIn: 'root' })
export class OverlayStackService {
  private readonly document = inject(DOCUMENT);
  private nextId = 1;
  private stack: OverlayLayerEntry[] = [];
  private keydownListener: ((event: KeyboardEvent) => void) | null = null;

  get size(): number {
    return this.stack.length;
  }

  push(options: OverlayLayerOptions): OverlayLayerHandle {
    const active = this.document.activeElement;
    const restoreFocusTo =
      options.restoreFocusTo !== undefined
        ? options.restoreFocusTo
        : active instanceof HTMLElement
          ? active
          : null;

    const entry: OverlayLayerEntry = {
      id: this.nextId++,
      lockScroll: options.lockScroll,
      close: options.close,
      restoreFocusTo,
    };

    this.stack.push(entry);
    this.syncScrollLock();
    this.ensureListener();

    let popped = false;
    return {
      id: entry.id,
      pop: (restoreFocus = true) => {
        if (popped) {
          return;
        }
        popped = true;
        this.remove(entry.id, restoreFocus);
      },
    };
  }

  private remove(id: number, restoreFocus: boolean): void {
    const idx = this.stack.findIndex((entry) => entry.id === id);
    if (idx === -1) {
      return;
    }

    const [removed] = this.stack.splice(idx, 1);
    this.syncScrollLock();
    if (this.stack.length === 0) {
      this.teardownListener();
    }

    if (restoreFocus && removed.restoreFocusTo && removed.restoreFocusTo.isConnected) {
      const target = removed.restoreFocusTo;
      queueMicrotask(() => {
        if (target.isConnected) {
          target.focus();
        }
      });
    }
  }

  private syncScrollLock(): void {
    const shouldLock = this.stack.some((entry) => entry.lockScroll);
    this.document.body.style.overflow = shouldLock ? 'hidden' : '';
  }

  private ensureListener(): void {
    if (this.keydownListener) {
      return;
    }

    this.keydownListener = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || this.stack.length === 0) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const top = this.stack[this.stack.length - 1];
      top.close();
    };

    this.document.addEventListener('keydown', this.keydownListener, true);
  }

  private teardownListener(): void {
    if (this.keydownListener) {
      this.document.removeEventListener('keydown', this.keydownListener, true);
      this.keydownListener = null;
    }
  }
}
