import { Component, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivityService } from '../../services/activity.service';
import { NotificationService } from '../../services/notification.service';
import { FarmService } from '../../services/farm.service';
import { FarmActivity, ActivityCategory, ActivityPriority, ActivityStatus } from '../../models/activity.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './activity.component.html',
  styleUrls: ['./activity.component.scss']
})
export class ActivityComponent {
  public actService = inject(ActivityService);
  public notifService = inject(NotificationService);
  public farmService = inject(FarmService);
  public toastService = inject(ToastService);

  public showModal = signal(false);
  public editingAct: FarmActivity | null = null;
  public filterStatus = signal<'all' | 'pending' | 'completed'>('all');
  public filterCategory = signal<string>('all');

  public actForm: {
    title: string;
    category: ActivityCategory;
    scheduledDate: string;
    dueDate: string;
    status: ActivityStatus;
    priority: ActivityPriority;
    plotId: string;
    assignedTo: string;
    notes: string;
  } = {
    title: '',
    category: 'watering',
    scheduledDate: new Date().toISOString().substring(0, 10),
    dueDate: new Date().toISOString().substring(0, 10),
    status: 'pending',
    priority: 'medium',
    plotId: 'plot-001',
    assignedTo: 'ผู้ดูแลแปลง',
    notes: ''
  };

  get filteredActivities(): FarmActivity[] {
    let list = this.actService.activities();
    const st = this.filterStatus();
    if (st === 'pending') {
      list = list.filter(a => a.status === 'pending' || a.status === 'in_progress');
    } else if (st === 'completed') {
      list = list.filter(a => a.status === 'completed');
    }

    const cat = this.filterCategory();
    if (cat !== 'all') {
      list = list.filter(a => a.category === cat);
    }
    return list;
  }

  openAddModal(category: ActivityCategory = 'watering') {
    this.editingAct = null;
    const catTitles: Record<ActivityCategory, string> = {
      watering: 'เปิดระบบน้ำสปริงเกอร์ตามรอบ',
      fertilizing: 'ใส่ปุ๋ยบำรุงทางใบและราก',
      weeding: 'ตัดแต่งหญ้าและทางใบปาล์ม',
      sensor_check: 'ตรวจเช็คโหนดเซนเซอร์และแผงโซลาร์',
      harvest: 'เก็บเกี่ยวผลผลิตปาล์ม',
      pruning: 'แต่งทางใบปาล์มทรงพุ่ม',
      pest_control: 'สำรวจและป้องกันด้วงแรด'
    };

    this.actForm = {
      title: catTitles[category] || 'กิจกรรมงานสวน',
      category,
      scheduledDate: new Date().toISOString().substring(0, 10),
      dueDate: new Date().toISOString().substring(0, 10),
      status: 'pending',
      priority: 'medium',
      plotId: this.farmService.plots()[0]?.id || 'plot-001',
      assignedTo: 'ทีมงานสวน',
      notes: ''
    };
    this.showModal.set(true);
  }

  openEditModal(act: FarmActivity) {
    this.editingAct = act;
    this.actForm = {
      title: act.title,
      category: act.category,
      scheduledDate: act.scheduledDate,
      dueDate: act.dueDate || act.scheduledDate,
      status: act.status,
      priority: act.priority,
      plotId: act.plotId,
      assignedTo: act.assignedTo,
      notes: act.notes || ''
    };
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editingAct = null;
  }

  saveActivity() {
    if (!this.actForm.title) {
      this.toastService.warning('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อกิจกรรม');
      return;
    }

    const plot = this.farmService.plots().find(p => p.id === this.actForm.plotId);
    const plotName = plot ? plot.name : 'แปลงปลูก';

    const catNames: Record<ActivityCategory, string> = {
      watering: 'ให้น้ำ',
      fertilizing: 'ใส่ปุ๋ย',
      weeding: 'ตัดหญ้า/กำจัดวัชพืช',
      sensor_check: 'ตรวจสอบเซนเซอร์',
      harvest: 'เก็บเกี่ยว',
      pruning: 'แต่งทางใบ',
      pest_control: 'ป้องกันแมลงศัตรูพืช'
    };

    if (this.editingAct) {
      this.actService.updateActivity(this.editingAct.id, {
        title: this.actForm.title,
        category: this.actForm.category,
        categoryNameTh: catNames[this.actForm.category],
        scheduledDate: this.actForm.scheduledDate,
        dueDate: this.actForm.dueDate,
        status: this.actForm.status,
        priority: this.actForm.priority,
        plotId: this.actForm.plotId,
        plotName,
        assignedTo: this.actForm.assignedTo,
        notes: this.actForm.notes
      });
    } else {
      this.actService.addActivity({
        title: this.actForm.title,
        category: this.actForm.category,
        categoryNameTh: catNames[this.actForm.category],
        scheduledDate: this.actForm.scheduledDate,
        dueDate: this.actForm.dueDate,
        status: this.actForm.status,
        priority: this.actForm.priority,
        plotId: this.actForm.plotId,
        plotName,
        assignedTo: this.actForm.assignedTo,
        notes: this.actForm.notes
      });
    }

    this.closeModal();
  }

  deleteActivity(id: string) {
    if (confirm('คุณต้องการลบกิจกรรมนี้ใช่หรือไม่?')) {
      this.actService.deleteActivity(id);
    }
  }

  toggleComplete(id: string) {
    this.actService.toggleComplete(id);
  }
}
