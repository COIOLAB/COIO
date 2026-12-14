import { Injectable } from '@angular/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  ConfirmationResult,
  RecaptchaVerifier,
  getAuth,
  signInWithPhoneNumber
} from 'firebase/auth';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class PhoneOtpService {
  private confirmationResult?: ConfirmationResult;
  private verifier?: RecaptchaVerifier;

  private get auth() {
    const app = getApps().length ? getApp() : initializeApp(environment.firebase);
    return getAuth(app);
  }

  async sendOtp(phoneNumber: string, recaptchaElementId = 'phone-recaptcha'): Promise<void> {
    this.clearRecaptcha();

    const normalizedPhone = this.normalizeIndianPhone(phoneNumber);
    this.verifier = new RecaptchaVerifier(this.auth, recaptchaElementId, {
      size: 'normal',
      callback: () => undefined,
      'expired-callback': () => {
        this.confirmationResult = undefined;
      }
    });

    try {
      await this.verifier.render();
      this.confirmationResult = await signInWithPhoneNumber(
        this.auth,
        normalizedPhone,
        this.verifier
      );
    } catch (error) {
      this.clearRecaptcha();
      this.confirmationResult = undefined;
      throw error;
    }
  }

  async verifyOtp(code: string): Promise<string> {
    if (!this.confirmationResult) {
      throw new Error('Please request a new OTP first.');
    }

    if (!/^\d{6}$/.test(code.trim())) {
      throw new Error('Enter the 6-digit OTP.');
    }

    const credential = await this.confirmationResult.confirm(code.trim());
    return credential.user.uid;
  }

  normalizeIndianPhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
    if (phone.trim().startsWith('+') && digits.length >= 10 && digits.length <= 15) {
      return `+${digits}`;
    }
    throw new Error('Enter a valid Indian mobile number (10 digits) or include the country code.');
  }

  clearRecaptcha(): void {
    this.verifier?.clear();
    this.verifier = undefined;
  }
}
