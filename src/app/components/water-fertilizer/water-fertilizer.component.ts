import { Component, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WaterFertilizerService } from '../../services/water-fertilizer.service';
import { SensorSimulationService } from '../../services/sensor-simulation.service';
import { FarmService } from '../../services/farm.service';
import { WateringRecord, FertilizerRecord } from '../../models/water-fertilizer.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-water-fertilizer',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './water-fertilizer.component.html',
  styleUrls: ['./water-fertilizer.component.scss']
})
export class WaterFertilizerComponent {
  public wfService = inject(WaterFertilizerService);
  public sensorSim = inject(SensorSimulationService);
  public farmService = inject(FarmService);
  public toastService = inject(ToastService);

  public activeTab = signal<'watering' | 'fertilizer'>('watering');

  // Modals state
  public showWaterModal = signal(false);
  public editingWaterRecord: WateringRecord | null = null;
  public waterForm: {
    date: string;
    time: string;
    plotId: string;
    durationMinutes: number;
    waterVolumeLiters: number;
    method: WateringRecord['method'];
    beforeMoisturePercent: number;
    operator: string;
    notes: string;
  } = {
    date: new Date().toISOString().substring(0, 10),
    time: '06:30',
    plotId: 'plot-001',
    durationMinutes: 45,
    waterVolumeLiters: 12000,
    method: 'สปริงเกอร์เหวี่ยงรอบโคน',
    beforeMoisturePercent: 40.0,
    operator: 'ผู้ดูแลระบบน้ำ',
    notes: ''
  };

  public showFertModal = signal(false);
  public editingFertRecord: FertilizerRecord | null = null;
  public fertForm: {
    date: string;
    plotId: string;
    fertilizerType: string;
    amountKg: number;
    applicationMethod: FertilizerRecord['applicationMethod'];
    operator: string;
    notes: string;
  } = {
    date: new Date().toISOString().substring(0, 10),
    plotId: 'plot-001',
    fertilizerType: 'แม่ปุ๋ย 0-0-60 (MOP)',
    amountKg: 500,
    applicationMethod: 'หว่านทรงพุ่มห่างโคน 1.5 ม.',
    operator: 'สมชาย และทีมงาน',
    notes: ''
  };

  get currentMoisture() {
    return this.sensorSim.sensors().find(s => s.type === 'soil_moisture')?.value ?? 48.5;
  }

  get currentPh() {
    return this.sensorSim.sensors().find(s => s.type === 'soil_ph')?.value ?? 6.2;
  }

  get currentRain() {
    return this.sensorSim.sensors().find(s => s.type === 'rainfall')?.value ?? 0.0;
  }

  // Watering Modal Handlers
  openAddWaterModal() {
    this.editingWaterRecord = null;
    this.waterForm = {
      date: new Date().toISOString().substring(0, 10),
      time: '06:30',
      plotId: this.farmService.plots()[0]?.id || 'plot-001',
      durationMinutes: 45,
      waterVolumeLiters: 12000,
      method: 'สปริงเกอร์เหวี่ยงรอบโคน',
      beforeMoisturePercent: this.currentMoisture,
      operator: 'ประดิษฐ์ ชุ่มชื้น',
      notes: ''
    };
    this.showWaterModal.set(true);
  }

  openEditWaterModal(record: WateringRecord) {
    this.editingWaterRecord = record;
    this.waterForm = {
      date: record.date,
      time: record.time,
      plotId: record.plotId,
      durationMinutes: record.durationMinutes,
      waterVolumeLiters: record.waterVolumeLiters,
      method: record.method,
      beforeMoisturePercent: record.beforeMoisturePercent,
      operator: record.operator,
      notes: record.notes || ''
    };
    this.showWaterModal.set(true);
  }

  closeWaterModal() {
    this.showWaterModal.set(false);
    this.editingWaterRecord = null;
  }

  saveWaterRecord() {
    const plot = this.farmService.plots().find(p => p.id === this.waterForm.plotId);
    const plotName = plot ? plot.name : 'แปลงปลูก';

    if (this.editingWaterRecord) {
      this.wfService.updateWateringRecord(this.editingWaterRecord.id, {
        date: this.waterForm.date,
        time: this.waterForm.time,
        plotId: this.waterForm.plotId,
        plotName,
        durationMinutes: this.waterForm.durationMinutes,
        waterVolumeLiters: this.waterForm.waterVolumeLiters,
        method: this.waterForm.method,
        beforeMoisturePercent: this.waterForm.beforeMoisturePercent,
        operator: this.waterForm.operator,
        notes: this.waterForm.notes
      });
    } else {
      this.wfService.addWateringRecord({
        date: this.waterForm.date,
        time: this.waterForm.time,
        plotId: this.waterForm.plotId,
        plotName,
        durationMinutes: this.waterForm.durationMinutes,
        waterVolumeLiters: this.waterForm.waterVolumeLiters,
        method: this.waterForm.method,
        beforeMoisturePercent: this.waterForm.beforeMoisturePercent,
        operator: this.waterForm.operator,
        notes: this.waterForm.notes
      });
    }
    this.closeWaterModal();
  }

  deleteWaterRecord(id: string) {
    if (confirm('คุณต้องการลบบันทึกการให้น้ำนี้ใช่หรือไม่?')) {
      this.wfService.deleteWateringRecord(id);
    }
  }

  // Fertilizer Modal Handlers
  openAddFertModal() {
    this.editingFertRecord = null;
    this.fertForm = {
      date: new Date().toISOString().substring(0, 10),
      plotId: this.farmService.plots()[0]?.id || 'plot-001',
      fertilizerType: 'แม่ปุ๋ยโพแทสเซียมคลอไรด์ 0-0-60 (MOP)',
      amountKg: 500,
      applicationMethod: 'หว่านทรงพุ่มห่างโคน 1.5 ม.',
      operator: 'ทีมงานสวน',
      notes: ''
    };
    this.showFertModal.set(true);
  }

  openEditFertModal(record: FertilizerRecord) {
    this.editingFertRecord = record;
    this.fertForm = {
      date: record.date,
      plotId: record.plotId,
      fertilizerType: record.fertilizerType,
      amountKg: record.amountKg,
      applicationMethod: record.applicationMethod,
      operator: record.operator,
      notes: record.notes || ''
    };
    this.showFertModal.set(true);
  }

  closeFertModal() {
    this.showFertModal.set(false);
    this.editingFertRecord = null;
  }

  saveFertRecord() {
    const plot = this.farmService.plots().find(p => p.id === this.fertForm.plotId);
    const plotName = plot ? plot.name : 'แปลงปลูก';

    if (this.editingFertRecord) {
      this.wfService.updateFertilizerRecord(this.editingFertRecord.id, {
        date: this.fertForm.date,
        plotId: this.fertForm.plotId,
        plotName,
        fertilizerType: this.fertForm.fertilizerType,
        amountKg: this.fertForm.amountKg,
        applicationMethod: this.fertForm.applicationMethod,
        operator: this.fertForm.operator,
        notes: this.fertForm.notes
      });
    } else {
      this.wfService.addFertilizerRecord({
        date: this.fertForm.date,
        plotId: this.fertForm.plotId,
        plotName,
        fertilizerType: this.fertForm.fertilizerType,
        amountKg: this.fertForm.amountKg,
        applicationMethod: this.fertForm.applicationMethod,
        soilPhAtApplication: this.currentPh,
        rainfallLast24h: this.currentRain,
        rainfallForecastNext24h: 2.0,
        operator: this.fertForm.operator,
        notes: this.fertForm.notes
      });
    }
    this.closeFertModal();
  }

  deleteFertRecord(id: string) {
    if (confirm('คุณต้องการลบบันทึกการใส่ปุ๋ยนี้ใช่หรือไม่?')) {
      this.wfService.deleteFertilizerRecord(id);
    }
  }

  // --- Manual Soil Test Input (Test Kit / Low-Cost Mode) & Guide ---
  public showSoilTestModal = signal(false);
  public soilTestForm = {
    soilMoisture: 48.5,
    soilPh: 6.2,
    soilN: 42,
    soilP: 28,
    soilK: 115
  };

  openSoilTestModal() {
    const sensors = this.sensorSim.sensors();
    this.soilTestForm = {
      soilMoisture: sensors.find(s => s.type === 'soil_moisture')?.value ?? 48.5,
      soilPh: sensors.find(s => s.type === 'soil_ph')?.value ?? 6.2,
      soilN: sensors.find(s => s.type === 'soil_n')?.value ?? 42,
      soilP: sensors.find(s => s.type === 'soil_p')?.value ?? 28,
      soilK: sensors.find(s => s.type === 'soil_k')?.value ?? 115
    };
    this.showSoilTestModal.set(true);
  }

  closeSoilTestModal() {
    this.showSoilTestModal.set(false);
  }

  applyManualSoilTest() {
    this.sensorSim.setManualOverride({
      soilMoisture: Number(this.soilTestForm.soilMoisture),
      soilPh: Number(this.soilTestForm.soilPh),
      soilN: Number(this.soilTestForm.soilN),
      soilP: Number(this.soilTestForm.soilP),
      soilK: Number(this.soilTestForm.soilK)
    });
    this.toastService.success('นำค่าตรวจดินไปวิเคราะห์แล้ว', 'AI คำนวณความพร้อมใส่ปุ๋ยและจุดคุ้มทุนจากค่าที่คุณกรอกเรียบร้อย');
    this.closeSoilTestModal();
  }

  resetToAutoSimulation() {
    this.sensorSim.clearManualOverride();
    this.closeSoilTestModal();
  }
}
