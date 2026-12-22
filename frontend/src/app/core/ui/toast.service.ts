import { Injectable, signal } from '@angular/core';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  readonly id: number;
  readonly tone: ToastTone;
  readonly message: string;
  readonly title?: string;
}

export interface ToastOptions {
  readonly tone?: ToastTone;
  readonly message: string;
  readonly title?: string;
  readonly durationMs?: number;
}

const DEFAULT_DURATION_MS = 5000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private readonly _toasts = signal<readonly ToastItem[]>([]);

  readonly toasts = this._toasts.asReadonly();

  show(options: ToastOptions): number {
    const id = this.nextId++;
    const item: ToastItem = {
      id,
      tone: options.tone ?? 'info',
      message: options.message,
      title: options.title,
    };

    this._toasts.update((list) => [...list, item]);

    const duration = options.durationMs ?? DEFAULT_DURATION_MS;
    if (duration > 0) {
      const timer = setTimeout(() => this.dismiss(id), duration);
      this.timers.set(id, timer);
    }

    return id;
  }

  success(message: string, title?: string, durationMs?: number): number {
    return this.show({ tone: 'success', message, title, durationMs });
  }

  error(message: string, title?: string, durationMs?: number): number {
    return this.show({ tone: 'error', message, title, durationMs });
  }

  warning(message: string, title?: string, durationMs?: number): number {
    return this.show({ tone: 'warning', message, title, durationMs });
  }

  info(message: string, title?: string, durationMs?: number): number {
    return this.show({ tone: 'info', message, title, durationMs });
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this._toasts.update((list) => list.filter((item) => item.id !== id));
  }

  clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this._toasts.set([]);
  }
}
