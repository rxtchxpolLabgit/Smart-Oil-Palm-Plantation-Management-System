import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SensorSimulationService } from '../../services/sensor-simulation.service';
import { IoTIntegrationService } from '../../services/iot-integration.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent {
  public sensorSim = inject(SensorSimulationService);
  public iotService = inject(IoTIntegrationService);
  public toastService = inject(ToastService);

  public activeTab = signal<'simulation' | 'devices' | 'api'>('simulation');

  // Manual Override Form
  public manualValues = {
    soilMoisture: 48.5,
    soilPh: 6.2,
    rainfall: 0.0,
    temperature: 31.4,
    humidity: 68.2
  };

  // Hardware handshake attempt
  public showLiveModeNoticeModal = signal(false);

  applyManualOverrides() {
    this.sensorSim.setManualOverride({
      soilMoisture: Number(this.manualValues.soilMoisture),
      soilPh: Number(this.manualValues.soilPh),
      rainfall: Number(this.manualValues.rainfall),
      temperature: Number(this.manualValues.temperature),
      humidity: Number(this.manualValues.humidity)
    });
    this.toastService.success('ปรับค่าจำลองสำเร็จ', 'อัปเดตตัวแปรจำลองตามค่าที่กำหนดเรียบร้อยแล้ว');
  }

  clearOverrides() {
    this.sensorSim.clearManualOverride();
  }

  setSpeed(seconds: number) {
    this.sensorSim.setIntervalSpeed(seconds);
    this.toastService.info('ปรับความเร็ว', `อัปเดตข้อมูลจำลองทุก ${seconds} วินาที`);
  }

  attemptSwitchToLiveMode() {
    this.showLiveModeNoticeModal.set(true);
  }

  closeLiveNotice() {
    this.showLiveModeNoticeModal.set(false);
  }
}
