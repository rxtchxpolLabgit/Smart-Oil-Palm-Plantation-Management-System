import { Injectable, signal, computed } from '@angular/core';
import { SystemNotification } from '../models/notification.model';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSignal = signal<SystemNotification[]>([]);
  public readonly notifications = this.notificationsSignal.asReadonly();

  public readonly unreadCount = computed(() => {
    return this.notificationsSignal().filter(n => !n.read).length;
  });

  constructor(private toastService: ToastService) {
    this.loadInitialNotifications();
  }

  private loadInitialNotifications() {
    const saved = localStorage.getItem('smart_palm_notifications');
    if (saved) {
      try {
        this.notificationsSignal.set(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Error loading saved notifications', e);
      }
    }

    // Default Seed Notifications
    const initialList: SystemNotification[] = [
      {
        id: 'notif_1',
        type: 'moisture_low',
        severity: 'warning',
        title: 'แจ้งเตือนความชื้นในดินแปลงที่ 1 ต่ำกว่าเกณฑ์',
        message: 'เซนเซอร์ตรวจพบความชื้น 41.2% ซึ่งต่ำกว่าระดับแนะนำ (45%) ควรพิจารณาเปิดน้ำสปริงเกอร์',
        timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        read: false,
        linkRoute: '/water-fertilizer',
        badgeLabel: 'ดินแห้ง'
      },
      {
        id: 'notif_2',
        type: 'rain_incoming',
        severity: 'info',
        title: 'แนวโน้มกลุ่มฝนตกในพื้นที่ 6 ชม. ข้างหน้า',
        message: 'ระบบจำลองตรวจพบความน่าจะเป็นของฝน 75% ในช่วง 21:00 - 23:00 น. แนะนำชะลอการหว่านปุ๋ย',
        timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        read: false,
        linkRoute: '/weather',
        badgeLabel: 'สภาพอากาศ'
      },
      {
        id: 'notif_3',
        type: 'task_due',
        severity: 'warning',
        title: 'ถึงกำหนดกิจกรรม: บำรุงใส่ปุ๋ยแม่ปุ๋ย 0-0-60',
        message: 'แปลงที่ 2 (วังวิเศษ) มีกำหนดการใส่ปุ๋ยบำรุงทะลายตามรอบระยะ 3 เดือนในสัปดาห์นี้',
        timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
        read: true,
        linkRoute: '/activities',
        badgeLabel: 'งานสวน'
      },
      {
        id: 'notif_4',
        type: 'system',
        severity: 'info',
        title: 'ระบบทำงานใน Simulation Mode',
        message: 'กำลังจำลองข้อมูลเซนเซอร์ IoT 5 ชนิด สามารถปรับค่าตัวแปรได้ในหน้าตั้งค่า',
        timestamp: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
        read: true,
        linkRoute: '/settings',
        badgeLabel: 'ระบบ'
      }
    ];

    this.notificationsSignal.set(initialList);
    this.saveToStorage();
  }

  addNotification(notif: Omit<SystemNotification, 'id' | 'timestamp' | 'read'>) {
    // Avoid spamming duplicate titles within last 2 minutes
    const existing = this.notificationsSignal().find(
      n => n.title === notif.title && (Date.now() - new Date(n.timestamp).getTime()) < 120000
    );
    if (existing) return;

    const newNotif: SystemNotification = {
      ...notif,
      id: 'notif_' + Date.now(),
      timestamp: new Date().toISOString(),
      read: false
    };

    this.notificationsSignal.update(list => [newNotif, ...list]);
    this.saveToStorage();

    // Also trigger Toast
    if (newNotif.severity === 'danger') {
      this.toastService.danger(newNotif.title, newNotif.message);
    } else if (newNotif.severity === 'warning') {
      this.toastService.warning(newNotif.title, newNotif.message);
    } else {
      this.toastService.info(newNotif.title, newNotif.message);
    }
  }

  markAsRead(id: string) {
    this.notificationsSignal.update(list =>
      list.map(n => n.id === id ? { ...n, read: true } : n)
    );
    this.saveToStorage();
  }

  markAllAsRead() {
    this.notificationsSignal.update(list =>
      list.map(n => ({ ...n, read: true }))
    );
    this.saveToStorage();
    this.toastService.info('อ่านแล้ว', 'ทำเครื่องหมายอ่านการแจ้งเตือนทั้งหมดแล้ว');
  }

  removeNotification(id: string) {
    this.notificationsSignal.update(list => list.filter(n => n.id !== id));
    this.saveToStorage();
  }

  clearAll() {
    this.notificationsSignal.set([]);
    this.saveToStorage();
  }

  private saveToStorage() {
    try {
      localStorage.setItem('smart_palm_notifications', JSON.stringify(this.notificationsSignal()));
    } catch (e) {
      console.error(e);
    }
  }
}
