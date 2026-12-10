/**
 * PICKLEPLAN — Google Apps Script backend
 * ---------------------------------------
 * Paste this whole file into Extensions → Apps Script of your Google Sheet,
 * then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
 * Full steps are in README.md.
 *
 * The password (from Script Properties) and roster are checked HERE, on Google's side, so nobody can
 * vote without the group password even though the website itself is public.
 */

// The group password is NOT written here (this file is public on GitHub).
// Set it in Apps Script → Project Settings → Script Properties → PASSWORD.
const PASSWORD = String(PropertiesService.getScriptProperties().getProperty('PASSWORD') || '').trim().toLowerCase();
const ROSTER = ['Alex', 'Amos', 'Blake', 'Eric', 'Ned', 'Sam', 'Yusuf'];
const SHEET_NAME = 'votes';
const COMMENT_SHEET = 'comments';
const MAX_COMMENT = 500;
const VALID_VOTES = ['yes', 'maybe', 'no', ''];

function doGet() {
  return out({ ok: true, message: 'Pickleplan API is running 🥒' });
}

function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return out({ ok: false, error: 'Bad request' });
  }

  if (!PASSWORD || String(req.password || '').trim().toLowerCase() !== PASSWORD) {
    return out({ ok: false, error: 'Wrong password' });
  }

  if (req.action === 'login' || req.action === 'list') {
    return out({ ok: true, votes: readVotes(), comments: readComments() });
  }

  if (req.action === 'comment' || req.action === 'delete_comment') {
    const name = String(req.name || '');
    if (ROSTER.indexOf(name) === -1) return out({ ok: false, error: 'Unknown name' });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (req.action === 'comment') {
        const poll = String(req.poll || '');
        const option = String(req.option || '');
        const text = String(req.text || '').trim().slice(0, MAX_COMMENT);
        const idPattern = /^[A-Za-z0-9_-]{1,60}$/;
        if (!idPattern.test(poll) || !idPattern.test(option)) return out({ ok: false, error: 'Bad poll/option' });
        if (!text) return out({ ok: false, error: 'Empty comment' });
        getCommentSheet().appendRow([new Date(), poll, option, name, text, Utilities.getUuid()]);
      } else {
        deleteComment(String(req.id || ''), name); // you can only delete your own
      }
    } finally {
      lock.releaseLock();
    }
    return out({ ok: true, votes: readVotes(), comments: readComments() });
  }

  if (req.action === 'vote') {
    const name = String(req.name || '');
    const poll = String(req.poll || '');
    const option = String(req.option || '');
    const vote = String(req.vote || '');
    const idPattern = /^[A-Za-z0-9_-]{1,60}$/;

    if (ROSTER.indexOf(name) === -1) return out({ ok: false, error: 'Unknown name' });
    if (!idPattern.test(poll) || !idPattern.test(option)) return out({ ok: false, error: 'Bad poll/option' });
    if (VALID_VOTES.indexOf(vote) === -1) return out({ ok: false, error: 'Bad vote' });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      upsertVote(poll, option, name, vote);
    } finally {
      lock.releaseLock();
    }
    return out({ ok: true, votes: readVotes(), comments: readComments() });
  }

  return out({ ok: false, error: 'Unknown action' });
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['updated', 'poll', 'option', 'name', 'vote']);
    sh.setFrozenRows(1);
    sh.getRange('B:E').setNumberFormat('@'); // keep IDs as plain text (no auto-dates)
  }
  return sh;
}

function readVotes() {
  const sh = getSheet();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 5).getValues()
    .filter(function (r) { return r[4]; })
    .map(function (r) {
      return { poll: String(r[1]), option: String(r[2]), name: String(r[3]), vote: String(r[4]) };
    });
}

function upsertVote(poll, option, name, vote) {
  const sh = getSheet();
  const last = sh.getLastRow();
  if (last >= 2) {
    const rows = sh.getRange(2, 2, last - 1, 3).getValues(); // poll, option, name
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === poll && String(rows[i][1]) === option && String(rows[i][2]) === name) {
        if (vote) {
          sh.getRange(i + 2, 1, 1, 5).setValues([[new Date(), poll, option, name, vote]]);
        } else {
          sh.deleteRow(i + 2); // tapping your current choice again clears it
        }
        return;
      }
    }
  }
  if (vote) sh.appendRow([new Date(), poll, option, name, vote]);
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getCommentSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(COMMENT_SHEET);
  if (!sh) {
    sh = ss.insertSheet(COMMENT_SHEET);
    sh.appendRow(['time', 'poll', 'option', 'name', 'text', 'id']);
    sh.setFrozenRows(1);
    sh.getRange('B:F').setNumberFormat('@');
  }
  return sh;
}

function readComments() {
  const sh = getCommentSheet();
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 6).getValues()
    .filter(function (r) { return r[4] && r[5]; })
    .map(function (r) {
      return {
        time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
        poll: String(r[1]), option: String(r[2]), name: String(r[3]), text: String(r[4]), id: String(r[5])
      };
    });
}

function deleteComment(id, name) {
  const sh = getCommentSheet();
  const last = sh.getLastRow();
  if (!id || last < 2) return;
  const rows = sh.getRange(2, 4, last - 1, 3).getValues(); // name, text, id
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][2]) === id && String(rows[i][0]) === name) {
      sh.deleteRow(i + 2);
      return;
    }
  }
}
