export const T = {
  title: 'Job Timesheet', running: 'Running since', idle: 'No timer running', site: 'Job site', start: 'Start', stop: 'Stop',
  discard: 'Discard', add: 'Add time', edit: 'Edit time', date: 'Date', from: 'Start', to: 'End', pause: 'Break (minutes)',
  note: 'Note', save: 'Save', cancel: 'Cancel', del: 'Delete', prev: 'Previous week', next: 'Next week', week: 'Week',
  print: 'Print or PDF', csv: 'CSV', total: 'Total', hours: 'Hours', empty: 'No time entered this week yet.',
  data: 'Backup', feedback: 'Send feedback', dataHint: 'All times stay on this device. Keep the backup in a second place.',
  backup: 'Save backup', restore: 'Restore backup', name: 'Your name for the printout', sign: 'Signature',
  restored: n => `${n} times restored.`, badFile: 'This file is not a valid backup. Nothing was changed.',
  full: 'Saving failed. Device storage is full or blocked.',
  broken: 'The stored data cannot be read. Nothing will be overwritten. Please restore a backup.',
  overlap: 'Note: this time overlaps another one.', shifted: 'The clocks changed during this time. The hours are right, but the start or end shown may be off by an hour.',
  short: 'Less than a minute, not saved.',
  errors: { time: 'Date, start and end are required.', site: 'Enter a job site (80 characters at most).', pause: 'The break must be shorter than the time worked.' },
  long: 'This timer has run for more than 24 hours. Please add the time by hand and discard the timer.', delAsk: 'Delete this time?', discardAsk: 'Discard the running timer?',
  restoreAsk: n => `Restore ${n} times? Matching entries are replaced by the backup.`,
};
// Texte englisch, Datum und Wochenbeginn nach Gerät.
export const lang = navigator.language || 'en';
export const firstDay = /^en-(US|CA)|^en$/.test(lang) ? 0 : 1;
