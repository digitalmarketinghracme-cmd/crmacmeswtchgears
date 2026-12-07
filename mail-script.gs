// Deploy from acmekinco@gmail.com
const SB_URL = 'https://nbkyfjfgpzwnabfeorkx.supabase.co';
const SB_KEY = 'sb_publishable_ilyGQd50WNvT4OgFaqlqwA_VPYjq1gm';

function sbGet(path, token) {
  const r = UrlFetchApp.fetch(SB_URL + path, {
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token },
    muteHttpExceptions: true
  });
  if (r.getResponseCode() !== 200) throw new Error('Login check failed');
  return JSON.parse(r.getContentText());
}

function doPost(ev) {
  const out = t => ContentService.createTextOutput(t);
  try {
    const d = JSON.parse(ev.postData.contents);
    const user = sbGet('/auth/v1/user', d.token);
    const rows = sbGet('/rest/v1/crm_users?select=role&id=eq.' + user.id, d.token);
    if (!rows.length || rows[0].role === 'Engineer') return out('Admins only');
    const file = Utilities.newBlob(Utilities.base64Decode(d.pdf), 'application/pdf', d.name);
    GmailApp.sendEmail(d.to, d.subject, d.body, { name: 'ACME SWITCHGEARS', attachments: [file] });
    return out('ok');
  } catch (err) {
    return out(String(err.message || err));
  }
}

// Run once from the editor to grant permissions
function authorize() {
  GmailApp.getInboxUnreadCount();
  UrlFetchApp.fetch(SB_URL, { muteHttpExceptions: true });
}
