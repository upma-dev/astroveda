/** Sends the login OTP through SMS India Hub. Every value is set in Admin > Global > Env keys, so nothing here needs a new app or a restart. */
import { config } from '../../config/env.js';

const URL_SEND = 'https://cloud.smsindiahub.in/api/mt/SendSMS';
const SLOT = /\{#[^#{}]*#\}/g; // {#var#}, the way DLT templates mark a changing part

/** True once everything a delivered OTP needs is filled in. Until then login stays in test mode. */
export const smsReady = () => {
  const { apiKey, senderId, templateId, template } = config.sms;
  return Boolean(apiKey && senderId && templateId && template.search(SLOT) >= 0);
};

/** The approved text with the code in its first {#var#}; a second one, if the template has it, is the minutes it stays valid. */
export const otpText = (code, minutes) => {
  const values = [code, minutes];
  return config.sms.template.replace(SLOT, () => String(values.shift() ?? ''));
};

/** `phone` is +91XXXXXXXXXX. Throws when the SMS was not accepted; the reason is for the server log, not for the visitor. */
export async function sendOtpSms(phone, code, minutes) {
  const { apiKey, senderId, entityId, templateId } = config.sms;
  const text = otpText(code, minutes);
  const query = new URLSearchParams({
    APIKey: apiKey, senderid: senderId, channel: 'Trans', DCS: /^[\x00-\x7F]*$/.test(text) ? '0' : '8', flashsms: '0', // eslint-disable-line no-control-regex
    number: phone.replace('+', ''), text, DLTTemplateId: templateId, route: '0', PEId: entityId,
  });
  const res = await fetch(`${URL_SEND}?${query}`, { signal: AbortSignal.timeout(10_000) });
  const answer = await res.json().catch(() => ({}));
  if (!res.ok || Number(answer.ErrorCode ?? NaN) !== 0) throw new Error(`SMS India Hub: ${res.status} code ${answer.ErrorCode ?? '-'} ${String(answer.ErrorMessage ?? '').slice(0, 200)}`);
}
