import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const account = await readFile(new URL('../www/account.js', import.meta.url), 'utf8');
const styles = await readFile(new URL('../www/account.css', import.meta.url), 'utf8');

test('OTP login screen exposes a prominent create-account action without changing server enumeration behavior', () => {
  assert.match(account, /if\(mode==='login'\)\{\s*content\.append\(make\('p','account-provider-note account-otp-guidance',t\('checkEmail'\)\)\);\s*content\.append\(button\(t\('register'\),'account-action account-create-new-cta'/);
  assert.match(account, /mode='register';otpStage=false;otpInputs=\[\];passwordMode=false;accountKind='buyer';/);
  assert.match(account, /otpContext=\{email:rememberedEmail,purpose:'register',role:'buyer',displayName:''\}/);
  assert.match(account, /if\(mode==='register'&&otpContext\?\.email\)email\.input\.value=otpContext\.email/);
  assert.match(styles, /\.account-create-new-cta\{border-width:2px/);
  assert.match(styles, /\.account-create-new-cta:focus-visible/);
  assert.match(account, /checkEmail:'إن لم يصلك الرمز خلال دقيقة فافحص الرسائل غير المرغوب فيها أو اختر إنشاء حساب جديد\.'/);
});

test('Google Sign-In provides Arabic cancellation, timeout and no-credential feedback with PII-free log fields', () => {
  assert.match(account, /googleCanceled:'ألغيت تسجيل الدخول بحساب Google\.'/);
  assert.match(account, /googleTimeout:'انتهت مهلة اختيار حساب Google/);
  assert.match(account, /googleNoCredential:'لم تتم إضافة حساب Google إلى هذا الجهاز/);
  assert.match(account, /googleAuthFailed:'تعذر فتح اختيار حساب Google/);
  assert.match(account, /console\.warn\('\[HubaishGoogleSignIn\] failed',\{errorCode:safeCode,statusCode:Number\(error\?\.status\)\|\|0\}\)/);
  assert.doesNotMatch(account, /console\.warn\([^\n]*(?:email|stack|message|idToken)/i);
});
