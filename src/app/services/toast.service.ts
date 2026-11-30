import { Injectable, signal } from '@angular/core';
import { ToastMessage } from '../models/notification.model';

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toastsSignal = signal<ToastMessage[]>([]);
  public readonly toasts = this.toastsSignal.asReadonly();

  show(title: string, message: string, type: 'success' | 'warning' | 'danger' | 'info' = 'info', durationMs: number = 4000) {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    const newToast: ToastMessage = { id, title, message, type, durationMs };

    this.toastsSignal.update(list => [...list, newToast]);

    setTimeout(() => {
      this.dismiss(id);
    }, durationMs);
  }

  success(title: string, message: string) {
    this.show(title, message, 'success', 3500);
  }

  warning(title: string, message: string) {
    this.show(title, message, 'warning', 4500);
  }

  danger(title: string, message: string) {
    this.show(title, message, 'danger', 5000);
  }

  info(title: string, message: string) {
    this.show(title, message, 'info', 3500);
  }

  dismiss(id: string) {
    this.toastsSignal.update(list => list.filter(t => t.id !== id));
  }
}
