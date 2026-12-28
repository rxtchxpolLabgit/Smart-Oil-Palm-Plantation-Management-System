import { Component, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

type AuthMode = 'login' | 'register' | 'reset';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.scss']
})
export class AuthComponent implements OnInit {
  private authService = inject(AuthService);
  private toastService = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  public mode = signal<AuthMode>('login');
  public errorMessage = signal<string>('');
  public successMessage = signal<string>('');

  public showLoginPassword = signal(false);
  public showRegisterPassword = signal(false);
  public showResetPassword = signal(false);

  // Login form
  public loginEmail = '';
  public loginPassword = '';

  // Register form
  public regFullName = '';
  public regRole = 'เจ้าของสวน • Owner';
  public regEmail = '';
  public regPassword = '';
  public regConfirmPassword = '';

  // Reset Password form
  public resetEmail = '';
  public resetNewPassword = '';
  public resetConfirmPassword = '';

  ngOnInit() {
    const initialMode = this.route.snapshot.data['mode'] as AuthMode | undefined;
    if (initialMode) {
      this.mode.set(initialMode);
    }
  }

  switchMode(newMode: AuthMode) {
    this.mode.set(newMode);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  public demoAccounts = [
    { label: 'Admin (3 แปลง)', email: 'admin@smartpalm.th', password: 'password123' },
    { label: 'สมชาย (พังงา 1 แปลง)', email: 'somchai@smartpalm.th', password: 'password123' },
    { label: 'ณัฐพงษ์ (สงขลา 1 แปลง)', email: 'nattapong@smartpalm.th', password: 'password123' },
    { label: 'วราภรณ์ (บัญชีว่าง 0 แปลง)', email: 'waraporn@smartpalm.th', password: 'password123' }
  ];

  fillDemoAccount(email = 'admin@smartpalm.th', password = 'password123') {
    this.loginEmail = email;
    this.loginPassword = password;
    this.errorMessage.set('');
  }

  onLoginSubmit() {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!this.loginEmail.trim() || !this.loginPassword) {
      this.errorMessage.set('กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน');
      return;
    }

    const res = this.authService.login(this.loginEmail, this.loginPassword);
    if (!res.ok) {
      this.errorMessage.set(res.message);
      return;
    }

    this.toastService.success('เข้าสู่ระบบสำเร็จ', res.message);
    this.router.navigate(['/dashboard']);
  }

  onRegisterSubmit() {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!this.regFullName.trim() || !this.regEmail.trim() || !this.regPassword) {
      this.errorMessage.set('กรุณากรอกข้อมูลให้ครบทุกช่อง');
      return;
    }

    if (this.regPassword.length < 6) {
      this.errorMessage.set('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    if (this.regPassword !== this.regConfirmPassword) {
      this.errorMessage.set('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    const res = this.authService.register({
      fullName: this.regFullName,
      email: this.regEmail,
      password: this.regPassword,
      role: this.regRole
    });

    if (!res.ok) {
      this.errorMessage.set(res.message);
      return;
    }

    this.toastService.success('สมัครสมาชิกสำเร็จ', res.message);
    this.router.navigate(['/dashboard']);
  }

  onResetSubmit() {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!this.resetEmail.trim() || !this.resetNewPassword || !this.resetConfirmPassword) {
      this.errorMessage.set('กรุณากรอกอีเมลและรหัสผ่านใหม่ให้ครบถ้วน');
      return;
    }

    if (this.resetNewPassword.length < 6) {
      this.errorMessage.set('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    if (this.resetNewPassword !== this.resetConfirmPassword) {
      this.errorMessage.set('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    const res = this.authService.resetPasswordByEmail(this.resetEmail, this.resetNewPassword);
    if (!res.ok) {
      this.errorMessage.set(res.message);
      return;
    }

    this.toastService.success('รีเซ็ตรหัสผ่านสำเร็จ', res.message);
    this.loginEmail = this.resetEmail.trim().toLowerCase();
    this.loginPassword = '';
    this.resetNewPassword = '';
    this.resetConfirmPassword = '';
    this.mode.set('login');
    this.successMessage.set(res.message);
  }
}
