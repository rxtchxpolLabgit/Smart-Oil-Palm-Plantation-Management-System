export type ActivityCategory = 
  | 'watering'       // ให้น้ำ
  | 'fertilizing'    // ใส่ปุ๋ย
  | 'weeding'        // ตัดหญ้า / กำจัดวัชพืช
  | 'sensor_check'   // ตรวจสอบเซนเซอร์
  | 'harvest'        // เก็บเกี่ยวปาล์ม
  | 'pruning'        // แต่งทางใบปาล์ม
  | 'pest_control';  // ป้องกันแมลง / ด้วงแรด

export type ActivityStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';
export type ActivityPriority = 'low' | 'medium' | 'high';

export interface FarmActivity {
  id: string;
  title: string;
  category: ActivityCategory;
  categoryNameTh: string;
  scheduledDate: string; // YYYY-MM-DD
  dueDate?: string;
  status: ActivityStatus;
  priority: ActivityPriority;
  plotId: string;
  plotName: string;
  assignedTo: string;
  notes?: string;
  completedAt?: string;
  createdAt: string;
}
