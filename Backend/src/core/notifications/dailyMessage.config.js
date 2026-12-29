/** Everything about the subscribers' daily message that the admin can change: Subscription Plans > Daily message. */
import { Setting } from '../settings/setting.model.js';
import { isOwnAudio } from '../../modules/uploads/upload.controller.js';
import { THEMES } from './broadcast.service.js';

export const DAILY_KEY = 'astrology.dailyMessage';
/** The rings the app can play (Frontend realtime/sounds.js). 'custom' is the admin's own recording. */
export const RINGS = ['bhakti', 'bell', 'flute', 'chime', 'custom', 'none'];
export const DAILY_DEFAULTS = {
  enabled: true,
  time: '07:00', // India time
  lateHours: 3, // a server that was off at that time still sends for this long; later than that the day is left out
  greet: true, // "Namaste {name}," on top when the admin's own title and text both leave the name out
  title: '', text: '', // empty = automatic, in the person's language
  emoji: '🌞', theme: 'cosmic',
  ring: 'bhakti', ringUrl: '', speak: true, speakText: 'ॐ नमः शिवाय। राधे राधे।',
  stay: true, // on the screen until the person closes it
};

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** The stored settings with every wrong or missing value replaced, so a bad save can never stop the messages. */
export const cleanDaily = (v = {}) => {
  const d = DAILY_DEFAULTS;
  const hours = Math.round(Number(v?.lateHours));
  return {
    enabled: v?.enabled !== false,
    time: /^([01]\d|2[0-3]):[0-5]\d$/.test(v?.time) ? v.time : d.time,
    lateHours: hours >= 1 && hours <= 12 ? hours : d.lateHours,
    greet: v?.greet !== false,
    title: text(v?.title, 100), text: text(v?.text, 400),
    emoji: text(v?.emoji, 8) || d.emoji,
    theme: THEMES.includes(v?.theme) ? v.theme : d.theme,
    ring: RINGS.includes(v?.ring) ? v.ring : d.ring,
    ringUrl: isOwnAudio(v?.ringUrl) ? v.ringUrl : '',
    speak: v?.speak !== false,
    speakText: v?.speakText === undefined ? d.speakText : text(v.speakText, 120),
    stay: v?.stay !== false,
  };
};
export const dailySettings = async () => cleanDaily((await Setting.findOne({ key: DAILY_KEY }).lean())?.value);

/** The ring as it is stored on a notification: what to play, and the words the phone says with it. */
export const ringOf = (ring, cfg) => ({
  tune: ring === 'custom' ? cfg.ringUrl || DAILY_DEFAULTS.ring : ring || '',
  tuneText: ring === 'bhakti' && cfg.speak ? cfg.speakText : '',
});
