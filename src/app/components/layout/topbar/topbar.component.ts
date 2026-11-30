import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SensorSimulationService } from '../../../services/sensor-simulation.service';
import { NotificationService } from '../../../services/notification.service';
import { WeatherService } from '../../../services/weather.service';
import { ToastService } from '../../../services/toast.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.scss']
})
export class TopbarComponent implements OnInit, OnDestroy {
  public sensorSim = inject(SensorSimulationService);
  public notifService = inject(NotificationService);
  public weatherService = inject(WeatherService);
  public toastService = inject(ToastService);

  public currentTime = signal(new Date());
  public showNotificationDrawer = signal(false);
  public showProfileModal = signal(false);

  private clockInterval: any;

  ngOnInit() {
    this.clockInterval = setInterval(() => {
      this.currentTime.set(new Date());
    }, 1000);
  }

  ngOnDestroy() {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
    }
  }

  toggleSimulation() {
    if (this.sensorSim.config().isRunning) {
      this.sensorSim.stopSimulation();
      this.toastService.warning('หยุดการจำลองชั่วคราว', 'ข้อมูลเซนเซอร์จะหยุดอัปเดตชั่วคราว');
    } else {
      this.sensorSim.startSimulation();
      this.toastService.success('เริ่มจำลองต่อ', 'ข้อมูลเซนเซอร์กลับมาอัปเดตแบบเรียลไทม์');
    }
  }

  toggleDrawer() {
    this.showNotificationDrawer.update(v => !v);
  }

  closeDrawer() {
    this.showNotificationDrawer.set(false);
  }

  toggleProfile() {
    this.showProfileModal.update(v => !v);
  }
}
