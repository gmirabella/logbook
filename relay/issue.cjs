'use strict';

function prepareIssue(value) {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== 2 ||
      typeof value.title !== 'string' || typeof value.description !== 'string') return null;
  const title = value.title.trim();
  const description = value.description.trim();
  if ([...title].length > 100 || [...description].length > 1500) return null;
  const clean = text => text.normalize('NFC')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/@/g, '＠').trim();
  // Keep the body literal: no mention notifications, links, images or closing the fence.
  const safeTitle = clean(title).replace(/\s+/gu, ' ')
    .replace(/[!#$%&()*+.:;<=>?[\]\\^_`{|}~]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0xfee0));
  const literal = clean(description).replace(/\r\n?/g, '\n').replace(/`/g, 'ˋ');
  if (!safeTitle || !literal) return null;
  return { title: safeTitle, body: 'Submitted from Logbook.\n\n```text\n' + literal + '\n```' };
}

module.exports = { prepareIssue };
