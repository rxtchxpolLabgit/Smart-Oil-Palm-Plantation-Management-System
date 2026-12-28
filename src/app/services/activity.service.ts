import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { FarmActivity, ActivityStatus, ActivityCategory } from '../models/activity.model';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ActivityService {
  private activitiesSignal = signal<FarmActivity[]>([]);
  public readonly activities = this.activitiesSignal.asReadonly();

  public readonly pendingCount = computed(() => {
    return this.activitiesSignal().filter(a => a.status === 'pending' || a.status === 'in_progress').length;
  });

  public readonly completedCount = computed(() => {
    return this.activitiesSignal().filter(a => a.status === 'completed').length;
  });

  private authService = inject(AuthService);

  constructor(private toastService: ToastService) {
    effect(() => {
      const user = this.authService.currentUser();
      this.loadInitialActivities(user?.id ?? 'guest');
    });
  }

  private getStorageKey(userId?: string): string {
    const uid = userId ?? this.authService.currentUser()?.id ?? 'guest';
    return `smart_palm_activities_${uid}`;
  }

  private loadInitialActivities(userId: string) {
    const saved = localStorage.getItem(this.getStorageKey(userId));
    if (saved) {
      try {
        this.activitiesSignal.set(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Error loading activities', e);
      }
    }

    if (userId !== 'usr-admin-01') {
      this.activitiesSignal.set([]);
      return;
    }

    // Default Seed Activities
    const initialActivities: FarmActivity[] = [
      {
        id: 'act-001',
        title: 'ใส่ปุ๋ยบำรุงทะลายแม่ปุ๋ย 0-0-60',
        category: 'fertilizing',
        categoryNameTh: 'ใส่ปุ๋ย',
        scheduledDate: '2026-12-02',
        dueDate: '2026-12-04',
        status: 'pending',
        priority: 'high',
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        assignedTo: 'สมชาย และทีมงาน 4 คน',
        notes: 'ตรวจความชื้นดินก่อนหว่าน หว่านระยะ 1.5 - 2.0 เมตรจากโคนต้น',
        createdAt: '2026-11-28T10:00:00'
      },
      {
        id: 'act-002',
        title: 'ตรวจสอบและทำความสะอาดหัวเซนเซอร์วัดความชื้น',
        category: 'sensor_check',
        categoryNameTh: 'ตรวจสอบเซนเซอร์',
        scheduledDate: '2026-11-30',
        dueDate: '2026-11-30',
        status: 'in_progress',
        priority: 'medium',
        plotId: 'plot-001',
        plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
        assignedTo: 'นายช่างอนุสรณ์',
        notes: 'เช็คระดับแบตเตอรี่โซลาร์เซลล์ของโหนด ESP32 และเช็ดคราบดินที่หัววัดโพรบ',
        createdAt: '2026-11-29T08:30:00'
      },
      {
        id: 'act-003',
        title: 'เปิดระบบน้ำสปริงเกอร์รอบโคนเช้าตรู่',
        category: 'watering',
        categoryNameTh: 'ให้น้ำ',
        scheduledDate: '2026-12-01',
        dueDate: '2026-12-01',
        status: 'pending',
        priority: 'high',
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        assignedTo: 'ประดิษฐ์ (ผู้ดูแลระบบน้ำ)',
        notes: 'เปิดน้ำรอบละ 45 นาที เนื่องจากความชื้นในดินมีแนวโน้มลดลงต่ำกว่า 42%',
        createdAt: '2026-11-30T09:00:00'
      },
      {
        id: 'act-004',
        title: 'ตัดแต่งทางใบปาล์มและตัดหญ้าร่องสวน',
        category: 'weeding',
        categoryNameTh: 'ตัดหญ้า / แต่งทางใบ',
        scheduledDate: '2026-11-24',
        dueDate: '2026-11-25',
        status: 'completed',
        priority: 'medium',
        plotId: 'plot-003',
        plotName: 'แปลงห้วยยอดอัจฉริยะ (โซน C)',
        assignedTo: 'ทีมคนงานภายนอก',
        notes: 'แต่งทางใบเหลือ 40-45 ทางต่อต้น นำทางใบปาล์มวางคลุมดินรักษาความชื้นโคนต้น',
        completedAt: '2026-11-25T16:30:00',
        createdAt: '2026-11-20T11:00:00'
      },
      {
        id: 'act-005',
        title: 'เก็บเกี่ยวผลผลิตปาล์มรอบปลายเดือน',
        category: 'harvest',
        categoryNameTh: 'เก็บเกี่ยว',
        scheduledDate: '2026-11-22',
        dueDate: '2026-11-22',
        status: 'completed',
        priority: 'high',
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        assignedTo: 'ทีมแทงปาล์มมืออาชีพ',
        notes: 'ได้ผลผลิต 8,600 กก. ขนส่งเข้าโรงงานสกัดพุนพินเรียบร้อย',
        completedAt: '2026-11-22T17:00:00',
        createdAt: '2026-11-18T14:00:00'
      }
    ];

    this.activitiesSignal.set(initialActivities);
    this.saveToStorage();
  }

  public addActivity(act: Omit<FarmActivity, 'id' | 'createdAt'>): FarmActivity {
    const newAct: FarmActivity = {
      ...act,
      id: 'act-' + Date.now(),
      createdAt: new Date().toISOString()
    };

    this.activitiesSignal.update(list => [newAct, ...list]);
    this.saveToStorage();
    this.toastService.success('เพิ่มกิจกรรมสำเร็จ', `เพิ่ม "${newAct.title}" กำหนดวันที่ ${newAct.scheduledDate} เรียบร้อยแล้ว`);
    return newAct;
  }

  public updateActivity(id: string, updates: Partial<FarmActivity>) {
    this.activitiesSignal.update(list =>
      list.map(a => {
        if (a.id === id) {
          const updated = { ...a, ...updates };
          if (updates.status === 'completed' && !a.completedAt) {
            updated.completedAt = new Date().toISOString();
          }
          return updated;
        }
        return a;
      })
    );
    this.saveToStorage();
    this.toastService.success('บันทึกสำเร็จ', 'อัปเดตสถานะกิจกรรมเรียบร้อยแล้ว');
  }

  public toggleComplete(id: string) {
    const act = this.activitiesSignal().find(a => a.id === id);
    if (!act) return;

    const newStatus: ActivityStatus = act.status === 'completed' ? 'pending' : 'completed';
    this.updateActivity(id, {
      status: newStatus,
      completedAt: newStatus === 'completed' ? new Date().toISOString() : undefined
    });
  }

  public deleteActivity(id: string) {
    this.activitiesSignal.update(list => list.filter(a => a.id !== id));
    this.saveToStorage();
    this.toastService.info('ลบกิจกรรมแล้ว', 'ลบรายการกิจกรรมเรียบร้อยแล้ว');
  }

  private saveToStorage() {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.activitiesSignal()));
    } catch (e) {
      console.error(e);
    }
  }
}
