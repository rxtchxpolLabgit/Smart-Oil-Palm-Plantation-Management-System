import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SensorSimulationService } from '../../../services/sensor-simulation.service';
import { NotificationService } from '../../../services/notification.service';
import { ActivityService } from '../../../services/activity.service';
import { LayoutService } from '../../../services/layout.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent {
  public sensorSim = inject(SensorSimulationService);
  public notifService = inject(NotificationService);
  public actService = inject(ActivityService);
  public layoutService = inject(LayoutService);

  onNavItemClick() {
    if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
      this.layoutService.closeSidebar();
    }
  }

  public navItems = [
    { path: '/dashboard', label: 'ภาพรวมสวน', labelEn: 'Dashboard', icon: 'dashboard' },
    { path: '/iot-monitoring', label: 'ตรวจสอบเซนเซอร์', labelEn: 'IoT Monitoring', icon: 'sensors' },
    { path: '/ai-prediction', label: 'พยากรณ์ความชื้น AI', labelEn: 'AI Prediction', icon: 'psychology' },
    { path: '/weather', label: 'สภาพอากาศ', labelEn: 'Weather', icon: 'partly_cloudy_day' },
    { path: '/water-fertilizer', label: 'จัดการน้ำและปุ๋ย', labelEn: 'Water & Fertilizer', icon: 'water_drop' },
    { path: '/farm-management', label: 'จัดการแปลงสวน', labelEn: 'Farm Plots', icon: 'agriculture' },
    { path: '/production', label: 'ผลผลิต & เก็บเกี่ยว', labelEn: 'Production', icon: 'inventory' },
    { path: '/finance', label: 'รายรับ - รายจ่าย', labelEn: 'Finance', icon: 'account_balance_wallet' },
    { path: '/activities', label: 'กิจกรรม & แจ้งเตือน', labelEn: 'Activities', icon: 'event_available' },
    { path: '/settings', label: 'ตั้งค่า & จำลอง IoT', labelEn: 'Settings & Sim', icon: 'tune' }
  ];
}
