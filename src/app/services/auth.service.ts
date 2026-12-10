import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';

export interface UserAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  role: string;
  initials: string;
  createdAt: string;
}

export interface AuthSession {
  id: string;
  fullName: string;
  email: string;
  role: string;
  initials: string;
}

const USERS_STORAGE_KEY = 'smart_palm_users';
const SESSION_STORAGE_KEY = 'smart_palm_session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private router = inject(Router);

  private currentUserSignal = signal<AuthSession | null>(this.loadSession());
  public currentUser = this.currentUserSignal.asReadonly();
  public isAuthenticated = computed(() => this.currentUserSignal() !== null);

  constructor() {
    this.ensureDefaultUser();
  }

  private ensureDefaultUser(): void {
    const users = this.loadUsers();
    if (users.length === 0) {
      const defaultAdmin: UserAccount = {
        id: 'usr-admin-01',
        fullName: 'ดร. กิตติภพ ปาล์มทองคำ',
        email: 'admin@smartpalm.th',
        password: 'password123',
        role: 'ผู้จัดการสวน • Admin',
        initials: 'กภ',
        createdAt: new Date().toISOString()
      };
      this.saveUsers([defaultAdmin]);
    }
  }

  private loadUsers(): UserAccount[] {
    try {
      const raw = localStorage.getItem(USERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveUsers(users: UserAccount[]): void {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  }

  private loadSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private saveSession(session: AuthSession | null): void {
    if (session) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    this.currentUserSignal.set(session);
  }

  private computeInitials(fullName: string): string {
    const cleaned = fullName.trim().replace(/^(ดร\.|นาย|นาง|นางสาว|คุณ)\s*/g, '');
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return cleaned.slice(0, 2).toUpperCase() || 'SP';
  }

  login(email: string, password: string): { ok: boolean; message: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const users = this.loadUsers();
    const found = users.find(u => u.email.toLowerCase() === normalizedEmail);

    if (!found) {
      return { ok: false, message: 'ไม่พบบัญชีผู้ใช้งานนี้ในระบบ' };
    }
    if (found.password !== password) {
      return { ok: false, message: 'รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' };
    }

    this.saveSession({
      id: found.id,
      fullName: found.fullName,
      email: found.email,
      role: found.role,
      initials: found.initials
    });

    return { ok: true, message: `ยินดีต้อนรับคุณ ${found.fullName}` };
  }

  register(payload: {
    fullName: string;
    email: string;
    password: string;
    role: string;
  }): { ok: boolean; message: string } {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const users = this.loadUsers();

    if (users.some(u => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, message: 'อีเมลนี้ถูกใช้งานแล้ว กรุณาใช้อีเมลอื่น' };
    }

    const newUser: UserAccount = {
      id: `usr-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: normalizedEmail,
      password: payload.password,
      role: payload.role.trim() || 'ผู้ดูแลสวนปาล์ม',
      initials: this.computeInitials(payload.fullName),
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);

    this.saveSession({
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      role: newUser.role,
      initials: newUser.initials
    });

    return { ok: true, message: 'สมัครสมาชิกสำเร็จ และเข้าสู่ระบบเรียบร้อยแล้ว' };
  }

  changePassword(currentPassword: string, newPassword: string): { ok: boolean; message: string } {
    const session = this.currentUserSignal();
    if (!session) {
      return { ok: false, message: 'กรุณาเข้าสู่ระบบก่อนเปลี่ยนรหัสผ่าน' };
    }

    const users = this.loadUsers();
    const idx = users.findIndex(u => u.id === session.id || u.email.toLowerCase() === session.email.toLowerCase());
    if (idx === -1) {
      return { ok: false, message: 'ไม่พบข้อมูลบัญชีผู้ใช้' };
    }

    if (users[idx].password !== currentPassword) {
      return { ok: false, message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' };
    }

    if (newPassword.length < 6) {
      return { ok: false, message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' };
    }

    if (currentPassword === newPassword) {
      return { ok: false, message: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม' };
    }

    users[idx].password = newPassword;
    this.saveUsers(users);

    return { ok: true, message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' };
  }

  resetPasswordByEmail(email: string, newPassword: string): { ok: boolean; message: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const users = this.loadUsers();
    const idx = users.findIndex(u => u.email.toLowerCase() === normalizedEmail);

    if (idx === -1) {
      return { ok: false, message: 'ไม่พบอีเมลนี้ในระบบ' };
    }

    if (newPassword.length < 6) {
      return { ok: false, message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' };
    }

    users[idx].password = newPassword;
    this.saveUsers(users);

    return { ok: true, message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว สามารถเข้าสู่ระบบได้ทันที' };
  }

  updateProfile(payload: { fullName: string; role: string }): { ok: boolean; message: string } {
    const session = this.currentUserSignal();
    if (!session) {
      return { ok: false, message: 'กรุณาเข้าสู่ระบบก่อนแก้ไขข้อมูลบัญชี' };
    }

    const trimmedName = payload.fullName.trim();
    if (!trimmedName) {
      return { ok: false, message: 'กรุณากรอกชื่อ-นามสกุล' };
    }

    const users = this.loadUsers();
    const idx = users.findIndex(u => u.id === session.id || u.email.toLowerCase() === session.email.toLowerCase());
    if (idx === -1) {
      return { ok: false, message: 'ไม่พบข้อมูลบัญชีผู้ใช้' };
    }

    const updatedRole = payload.role.trim() || users[idx].role;
    const updatedInitials = this.computeInitials(trimmedName);

    users[idx].fullName = trimmedName;
    users[idx].role = updatedRole;
    users[idx].initials = updatedInitials;
    this.saveUsers(users);

    this.saveSession({
      ...session,
      fullName: trimmedName,
      role: updatedRole,
      initials: updatedInitials
    });

    return { ok: true, message: 'อัปเดตชื่อและข้อมูลบัญชีเรียบร้อยแล้ว' };
  }

  logout(): void {
    this.saveSession(null);
    this.router.navigate(['/login']);
  }
}
