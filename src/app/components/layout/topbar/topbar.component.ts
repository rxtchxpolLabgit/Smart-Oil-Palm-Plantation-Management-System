import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SensorSimulationService } from '../../../services/sensor-simulation.service';
import { NotificationService } from '../../../services/notification.service';
import { WeatherService } from '../../../services/weather.service';
import { ToastService } from '../../../services/toast.service';
import { AuthService } from '../../../services/auth.service';
import { LayoutService } from '../../../services/layout.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.scss']
})
export class TopbarComponent implements OnInit, OnDestroy {
  public sensorSim = inject(SensorSimulationService);
  public notifService = inject(NotificationService);
  public weatherService = inject(WeatherService);
  public toastService = inject(ToastService);
  public authService = inject(AuthService);
  public layoutService = inject(LayoutService);

  public currentTime = signal(new Date());
  public showNotificationDrawer = signal(false);
  public showProfileModal = signal(false);
  public showEditProfileModal = signal(false);
  public showChangePasswordModal = signal(false);

  public editFullName = '';
  public editRole = '';
  public profileError = signal('');

  public currentPassword = '';
  public newPassword = '';
  public confirmNewPassword = '';
  public pwError = signal('');
  public showPasswords = signal(false);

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
    if (this.showNotificationDrawer()) {
      this.showProfileModal.set(false);
    }
  }

  closeDrawer() {
    this.showNotificationDrawer.set(false);
  }

  toggleProfile() {
    this.showProfileModal.update(v => !v);
    if (this.showProfileModal()) {
      this.showNotificationDrawer.set(false);
    }
  }

  openEditProfileModal() {
    const user = this.authService.currentUser();
    this.showProfileModal.set(false);
    this.editFullName = user?.fullName || '';
    this.editRole = user?.role || 'เจ้าของสวน • Owner';
    this.profileError.set('');
    this.showEditProfileModal.set(true);
  }

  closeEditProfileModal() {
    this.showEditProfileModal.set(false);
  }

  submitEditProfile() {
    this.profileError.set('');
    if (!this.editFullName.trim()) {
      this.profileError.set('กรุณากรอกชื่อ-นามสกุล');
      return;
    }

    const res = this.authService.updateProfile({
      fullName: this.editFullName,
      role: this.editRole
    });

    if (!res.ok) {
      this.profileError.set(res.message);
      return;
    }

    this.toastService.success('บันทึกสำเร็จ', res.message);
    this.closeEditProfileModal();
  }

  openChangePasswordModal() {
    this.showProfileModal.set(false);
    this.currentPassword = '';
    this.newPassword = '';
    this.confirmNewPassword = '';
    this.pwError.set('');
    this.showPasswords.set(false);
    this.showChangePasswordModal.set(true);
  }

  closeChangePasswordModal() {
    this.showChangePasswordModal.set(false);
  }

  submitChangePassword() {
    this.pwError.set('');
    if (!this.currentPassword || !this.newPassword || !this.confirmNewPassword) {
      this.pwError.set('กรุณากรอกข้อมูลให้ครบทุกช่อง');
      return;
    }
    if (this.newPassword.length < 6) {
      this.pwError.set('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (this.newPassword !== this.confirmNewPassword) {
      this.pwError.set('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    const res = this.authService.changePassword(this.currentPassword, this.newPassword);
    if (!res.ok) {
      this.pwError.set(res.message);
      return;
    }

    this.toastService.success('เปลี่ยนรหัสผ่านสำเร็จ', res.message);
    this.closeChangePasswordModal();
  }

  logout() {
    this.showProfileModal.set(false);
    this.toastService.info('ออกจากระบบแล้ว', 'กรุณาเข้าสู่ระบบใหม่อีกครั้งเมื่อต้องการใช้งาน');
    this.authService.logout();
  }
}
