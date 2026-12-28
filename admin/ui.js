/** Builds an element. Text always goes in as text, never as HTML. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return el;
}

const fmt = new Intl.NumberFormat('en-US');
export const num = (n) => fmt.format(n ?? 0);

/** Arabic counting: 1, 2, 3 to 10, and the rest take different forms. */
export function count(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  return `${num(n)} ${r >= 3 && r <= 10 ? few : many}`;
}
export const readers = (n) => (n ? count(n, 'قارئ واحد', 'قارئين', 'قرّاء', 'قارئ') : 'ما فيه قرّاء');
export const stations = (n) => (n ? count(n, 'محطة وحدة', 'محطتين', 'محطات', 'محطة') : 'بدون محطات');

const dayFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const dayYearFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const riyadh = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' });
/** Circles run on Riyadh days, whatever the clock of this device says. */
export const today = () => riyadh.format(new Date());
export const addDays = (day, n) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
export const date = (day) => (day.slice(0, 4) === today().slice(0, 4) ? dayFmt : dayYearFmt).format(new Date(`${day.slice(0, 10)}T00:00:00Z`));
export const stamp = (iso) => date(riyadh.format(new Date(iso)));

const ERRORS = {
  offline: 'ما فيه اتصال. تأكد من النت وجرّب مرة ثانية.',
  not_admin: 'هذا الحساب ما له صلاحية على اللوحة.',
  station_past_end: 'فيه محطة صفحتها بعد آخر صفحة في الكتاب.',
  station_has_replies: 'فيه محطة حذفتها وعليها ردود. رجّعها، أو عدّل نصها بدل الحذف.',
  circle_has_members: 'فيه قرّاء في هالحلقة، فما ينحذف ولا يتغير كتابها. تقدر تخفيها.',
  book_has_circles: 'فيه حلقة على هالكتاب، فما ينحذف.',
  one_word: 'اكتب كلمة وحدة، حرفين على الأقل وبدون مسافات.',
  is_admin: 'ما تقدر تحظر حساب المدير.',
  not_found: 'ما لقيناه. يمكن انحذف، حدّث الصفحة.',
  otp_expired: 'الرمز غلط أو انتهى وقته. اطلب رمز جديد.',
  over_email_send_rate_limit: 'طلبت رموز كثيرة. انتظر شوي وجرّب.',
};
export function errorText(e) {
  if (ERRORS[e.message]) return ERRORS[e.message];
  if (/expired or is invalid/.test(e.message)) return ERRORS.otp_expired;
  if (/security purposes|rate limit/i.test(e.message)) return ERRORS.over_email_send_rate_limit;
  if (/circle_stations_circle_id_page_key/.test(e.message)) return 'فيه محطتين على نفس الصفحة.';
  return `ما ضبطت العملية (${e.message}).`;
}

let toastTimer;
export function toast(text, bad = false) {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: `toast${bad ? ' bad' : ''}`, role: bad ? 'alert' : 'status', popover: 'manual' }, text);
  document.body.append(el);
  el.showPopover?.(); // above an open dialog
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), bad ? 6000 : 3000);
}

/** A button that waits for its work, and says what went wrong. */
export function button(label, work, cls = '') {
  const el = h('button', { type: 'button', class: `btn ${cls}`, onclick: async () => {
    if (el.getAttribute('aria-disabled') === 'true') return;
    el.setAttribute('aria-disabled', 'true');
    try { await work(); } catch (e) { toast(errorText(e), true); } finally { el.removeAttribute('aria-disabled'); }
  } }, label);
  return el;
}

/** Asks before something that readers will notice or that cannot be undone. Resolves to true or false. */
export function ask(title, text, yes, danger = true) {
  return new Promise((done) => {
    const close = (v) => { d.close(); done(v); };
    const d = h('dialog', { class: 'ask', 'aria-label': title, oncancel: (e) => { e.preventDefault(); close(false); }, onclose: () => d.remove() },
      h('h2', {}, title), h('p', { class: 'mu' }, text),
      h('div', { class: 'row' }, h('button', { type: 'button', class: `btn ${danger ? 'danger' : 'main'}`, onclick: () => close(true) }, yes),
        h('button', { type: 'button', class: 'btn', autofocus: true, onclick: () => close(false) }, 'رجوع')));
    document.body.append(d);
    d.showModal();
  });
}

/** A form over the page. build(close, dirty) returns its contents. Unsaved changes are never dropped silently. */
export function sheet(title, build) {
  let dirty = false;
  const close = () => { d.close(); };
  const leave = async () => {
    if (!dirty || await ask('تطلع بدون حفظ؟', 'التعديلات اللي سويتها بتروح.', 'اطلع')) close();
  };
  const d = h('dialog', { class: 'sheet', 'aria-label': title, oncancel: (e) => { e.preventDefault(); void leave(); }, onclose: () => d.remove(), oninput: () => { dirty = true; } },
    h('header', {}, h('h2', {}, title), h('button', { type: 'button', class: 'btn', onclick: leave }, 'إغلاق')),
    build(close, () => { dirty = true; }));
  document.body.append(d);
  d.showModal();
  return d;
}

export function field(label, input, hint) {
  return h('label', { class: 'field' }, h('span', {}, label), input, hint && h('small', { class: 'mu' }, hint));
}
export function toggle(label, on, hint) {
  const input = h('input', { type: 'checkbox', role: 'switch' });
  input.checked = !!on;
  return { input, el: h('label', { class: 'toggle' }, h('span', {}, label, hint && h('small', { class: 'mu' }, hint)), input) };
}
export const spine = (b) => h('span', { class: 'spine', 'aria-hidden': 'true', style: { background: b.cover, color: b.ink } }, b.title.replace(/^ال/, '').slice(0, 1));
