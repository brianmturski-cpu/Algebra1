/**
 * Algebra 1 lab turn-ins. Paste this whole file into Extensions > Apps Script in a new Google Sheet.
 * 1. Deploy > New deployment > type: Web app. Execute as: Me. Who has access: Anyone. Copy the web app URL.
 * 2. Paste that URL into config.js on the class site (submitUrl). Every lab's "Turn it in" button then works.
 * Each turn-in becomes one row in the "Turn-ins" tab. Nothing else in your Drive is touched.
 * Updating this script later: paste it in, then Deploy > Manage deployments > pencil icon > Version: New version > Deploy.
 * That keeps the same web app URL, so the class site doesn't need to change.
 */
const TAB = 'Turn-ins';
const HEAD = ['Received', 'Lesson', 'Lab', 'First', 'Last', 'Progress', 'First-try %', 'Needs practice',
  'Tracker tags', 'Mission detail', 'Submission ID', 'Data'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(TAB);
  if (!sh) {
    sh = ss.insertSheet(TAB);
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight('bold');
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function clip_(s, n) { return String(s == null ? '' : s).slice(0, n); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > 60000) return json_({ ok: false, error: 'too big' });
    const d = JSON.parse(raw);
    if (!d || !d.lesson || !d.first || !d.last || !d.submissionId) return json_({ ok: false, error: 'missing fields' });
    const sh = sheet_();
    const id = clip_(d.submissionId, 40);
    // The page may send the same turn-in twice if the first reply was blocked: keep one.
    const col = HEAD.indexOf('Submission ID') + 1;
    if (sh.getLastRow() > 1 && sh.getRange(2, col, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext()) {
      return json_({ ok: true, duplicate: true });
    }
    const detail = (d.missions || []).map(function (m) {
      return m.name + ': ' + (m.total ? (m.pct == null ? '' : m.pct + '% ') + '(' + m.first + '/' + m.total + ' first try)' : 'not started') +
        (m.done === false && m.total ? ', not done' : '');
    }).join('\n');
    sh.appendRow([
      new Date(), clip_(d.lesson, 10), clip_(d.module, 60), clip_(d.first, 60), clip_(d.last, 60),
      clip_(d.missionsDone, 60) + (d.team ? ' · ' + clip_(d.team, 120) : ''), clip_(d.firstTry, 10),
      clip_(d.practice, 300), clip_(d.tags, 200), clip_(detail, 2000), id, raw
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function doGet() {
  return json_({ ok: true, hello: 'Algebra 1 turn-ins' });
}
