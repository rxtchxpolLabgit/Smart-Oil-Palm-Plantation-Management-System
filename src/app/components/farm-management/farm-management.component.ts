import { Component, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FarmService } from '../../services/farm.service';
import { FarmPlot } from '../../models/farm.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-farm-management',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './farm-management.component.html',
  styleUrls: ['./farm-management.component.scss']
})
export class FarmManagementComponent {
  public farmService = inject(FarmService);
  public toastService = inject(ToastService);

  public showModal = signal(false);
  public showDetailModal = signal(false);
  public selectedPlot = signal<FarmPlot | null>(null);
  public editingPlot: FarmPlot | null = null;

  public plotForm: {
    code: string;
    name: string;
    areaRai: number;
    treesCount: number;
    palmAgeYears: number;
    palmVariety: string;
    soilType: string;
    location: string;
    status: 'optimal' | 'attention' | 'dry';
    currentSoilMoisture: number;
    currentPh: number;
    notes: string;
  } = {
    code: '',
    name: '',
    areaRai: 20,
    treesCount: 440,
    palmAgeYears: 7,
    palmVariety: 'สุราษฎร์ธานี 7',
    soilType: 'ดินร่วนปนทราย',
    location: 'จ.สุราษฎร์ธานี',
    status: 'optimal',
    currentSoilMoisture: 48.0,
    currentPh: 6.2,
    notes: ''
  };

  openAddModal() {
    this.editingPlot = null;
    const nextIndex = this.farmService.plots().length + 1;
    this.plotForm = {
      code: `P-SURAT-0${nextIndex}`,
      name: `แปลงปลูกใหม่ที่ ${nextIndex}`,
      areaRai: 20,
      treesCount: 440,
      palmAgeYears: 6,
      palmVariety: 'สุราษฎร์ธานี 7',
      soilType: 'ดินร่วนปนทราย (Sandy Loam)',
      location: 'อ.กาญจนดิษฐ์ จ.สุราษฎร์ธานี',
      status: 'optimal',
      currentSoilMoisture: 50.0,
      currentPh: 6.2,
      notes: ''
    };
    this.showModal.set(true);
  }

  openEditModal(plot: FarmPlot) {
    this.editingPlot = plot;
    this.plotForm = {
      code: plot.code,
      name: plot.name,
      areaRai: plot.areaRai,
      treesCount: plot.treesCount,
      palmAgeYears: plot.palmAgeYears,
      palmVariety: plot.palmVariety,
      soilType: plot.soilType,
      location: plot.location,
      status: plot.status,
      currentSoilMoisture: plot.currentSoilMoisture,
      currentPh: plot.currentPh,
      notes: plot.notes || ''
    };
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editingPlot = null;
  }

  openDetail(plot: FarmPlot) {
    this.selectedPlot.set(plot);
    this.showDetailModal.set(true);
  }

  closeDetail() {
    this.showDetailModal.set(false);
    this.selectedPlot.set(null);
  }

  savePlot() {
    if (!this.plotForm.name) {
      this.toastService.warning('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อแปลงปลูก');
      return;
    }

    if (this.editingPlot) {
      this.farmService.updatePlot(this.editingPlot.id, {
        code: this.plotForm.code,
        name: this.plotForm.name,
        areaRai: this.plotForm.areaRai,
        treesCount: this.plotForm.treesCount,
        palmAgeYears: this.plotForm.palmAgeYears,
        palmVariety: this.plotForm.palmVariety,
        soilType: this.plotForm.soilType,
        location: this.plotForm.location,
        status: this.plotForm.status,
        currentSoilMoisture: this.plotForm.currentSoilMoisture,
        currentPh: this.plotForm.currentPh,
        notes: this.plotForm.notes
      });
    } else {
      this.farmService.addPlot({
        code: this.plotForm.code,
        name: this.plotForm.name,
        areaRai: this.plotForm.areaRai,
        treesCount: this.plotForm.treesCount,
        palmAgeYears: this.plotForm.palmAgeYears,
        palmVariety: this.plotForm.palmVariety,
        soilType: this.plotForm.soilType,
        location: this.plotForm.location,
        status: this.plotForm.status,
        currentSoilMoisture: this.plotForm.currentSoilMoisture,
        currentPh: this.plotForm.currentPh,
        notes: this.plotForm.notes
      });
    }

    this.closeModal();
  }

  deletePlot(id: string) {
    if (confirm('คุณต้องการลบแปลงสวนนี้ใช่หรือไม่? ข้อมูลประวัติการจัดการจะถูกนำออกจากระบบ')) {
      this.farmService.deletePlot(id);
      if (this.selectedPlot()?.id === id) {
        this.closeDetail();
      }
    }
  }
}
