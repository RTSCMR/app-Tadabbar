import { rpc, sendCode, session, signOut, verifyCode } from './api.js';
import { addDays, ask, button, count, date, errorText, field, h, num, readers, sheet, spine, stamp, stations, toast, today, toggle } from './ui.js';

const PAGES = [
  ['home', 'الرئيسية', home], ['circles', 'الحلقات', circles], ['news', 'الإعلانات', news], ['readers', 'القرّاء', people], ['talk', 'النقاش', talk],
];
let main;
let turn = 0;

// ------------------------------------------------------------------ frame

function start() {
  if (!session()) return signIn();
  const link = ([id, label]) => h('a', { href: `#${id}`, 'data-id': id }, label, id === 'talk' && h('b', { class: 'badge', hidden: true }));
  main = h('main', { id: 'main' });
  document.body.replaceChildren(
    h('div', { class: 'frame' },
      h('header', { class: 'top' }, logo(), h('nav', { 'aria-label': 'أقسام اللوحة' }, PAGES.map(link)),
        h('button', { type: 'button', class: 'link out', onclick: () => { signOut(); signIn(); } }, 'تسجيل الخروج')),
      main));
  route();
}

const logo = () => h('picture', { class: 'logo' }, h('source', { srcset: '/logo-dark.png', media: '(prefers-color-scheme: light)' }), h('img', { src: '/logo-light.png', alt: 'تدبّر' }));

function badge(n) {
  const b = document.querySelector('.badge');
  if (!b) return;
  b.hidden = !n;
  b.textContent = n ? num(n) : '';
}

async function route() {
  if (!session() || !main) return;
  const [id] = location.hash.slice(1).split('/');
  const page = PAGES.find((p) => p[0] === id) ?? PAGES[0];
  document.querySelectorAll('nav a').forEach((a) => (a.dataset.id === page[0] ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.title = `${page[1]} · لوحة تدبّر`;
  const mine = ++turn;
  main.setAttribute('aria-busy', 'true');
  let content;
  try {
    content = await page[2]();
  } catch (e) {
    if (e.message === 'signed_out') return signIn('انتهت جلستك. ادخل مرة ثانية.');
    if (e.message === 'not_admin') return denied();
    content = [h('h1', {}, page[1]), h('p', { role: 'alert' }, errorText(e)), button('جرّب مرة ثانية', route)];
  }
  // A slower page must not land on top of the one opened after it.
  if (mine !== turn) return;
  main.removeAttribute('aria-busy');
  main.replaceChildren(...content.filter(Boolean));
}
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); void route(); });

// ------------------------------------------------------------------ sign in

function signIn(note = '') {
  turn++;
  document.title = 'لوحة تدبّر';
  const form = h('form', { class: 'gate', novalidate: true });
  const say = h('p', { class: 'say', role: 'alert' }, note);
  document.body.replaceChildren(form);
  const run = (work) => async (e) => {
    e.preventDefault();
    const b = form.querySelector('.main');
    if (b.disabled) return;
    b.disabled = true;
    say.textContent = '';
    try { await work(); } catch (x) { say.textContent = errorText(x); } finally { b.disabled = false; }
  };

  const askEmail = () => {
    const email = h('input', { type: 'email', autocomplete: 'email', dir: 'ltr', required: true, autofocus: true });
    form.replaceChildren(logo(), h('h1', {}, 'لوحة التحكم'), field('إيميلك', email), h('button', { class: 'btn main' }, 'أرسل الرمز'), say);
    form.onsubmit = run(async () => {
      const to = email.value.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(to)) { say.textContent = 'اكتب إيميل صحيح.'; return; }
      await sendCode(to);
      askCode(to);
    });
    email.focus();
  };
  const askCode = (to) => {
    const code = h('input', { inputmode: 'numeric', autocomplete: 'one-time-code', dir: 'ltr', maxlength: 10, required: true });
    form.replaceChildren(logo(), h('h1', {}, 'اكتب الرمز'), h('p', { class: 'mu' }, 'أرسلناه إلى ', h('bdi', {}, to), '. لو ما لقيته شوف الرسائل غير المرغوبة.'),
      field('الرمز', code), h('button', { class: 'btn main' }, 'ادخل'), say, h('button', { type: 'button', class: 'link', onclick: () => { say.textContent = ''; askEmail(); } }, 'إيميل ثاني أو رمز جديد'));
    form.onsubmit = run(async () => {
      const digits = code.value.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
      if (digits.length < 6) { say.textContent = 'الرمز ناقص.'; return; }
      await verifyCode(to, digits);
      if (await rpc('admin_check')) start(); else denied();
    });
    code.focus();
  };
  askEmail();
}

function denied() {
  turn++;
  const email = session()?.email;
  document.body.replaceChildren(h('div', { class: 'gate' }, logo(), h('h1', {}, 'اللوحة للمدير بس'),
    h('p', { class: 'mu' }, 'دخلت بـ ', h('bdi', {}, email || 'حساب'), '، وهذا الحساب ما له صلاحية.'),
    h('button', { type: 'button', class: 'btn main', onclick: () => { signOut(); signIn(); } }, 'ادخل بحساب ثاني')));
}

// ------------------------------------------------------------------ home

const MEASURES = [['minutes', 'دقائق القراءة', (n) => count(n, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة')], ['active', 'اللي قروا', readers], ['joined', 'المسجلين الجدد', (n) => (n ? count(n, 'مسجّل واحد', 'مسجّلين', 'مسجّلين', 'مسجّل') : 'ما فيه مسجّلين')]];

async function home() {
  const o = await rpc('admin_overview');
  badge(o.open_reports);
  const stat = (label, value, note) => h('div', { class: 'stat' }, h('dt', {}, label), h('dd', {}, num(value)), h('dd', { class: 'mu' }, note));
  const versus = (now, before) => (now === before ? 'مثل الأسبوع اللي قبله' : `الأسبوع اللي قبله ${num(before)}`);
  return [
    h('h1', {}, 'الرئيسية'),
    o.open_reports > 0 && h('a', { class: 'alert', href: '#talk' }, h('strong', {}, count(o.open_reports, 'بلاغ واحد ينتظرك', 'بلاغين ينتظرونك', 'بلاغات تنتظرك', 'بلاغ ينتظرك')), h('span', {}, 'آبل تطلب التصرف خلال 24 ساعة')),
    h('dl', { class: 'stats' },
      stat('الحسابات', o.users, o.users_7d ? `${num(o.users_7d)} جديد آخر 7 أيام` : 'ما فيه جديد آخر 7 أيام'),
      stat('قروا آخر 7 أيام', o.active_7d, versus(o.active_7d, o.active_prev)),
      stat('دقائق القراءة آخر 7 أيام', o.minutes_7d, versus(o.minutes_7d, o.minutes_prev)),
      stat('حلقات شغالة', o.circles_running, `${num(o.circles_soon)} تبدأ قريب · ${readers(o.members)}`)),
    chart(o.days),
    h('section', {}, h('h2', {}, 'أكثر الكتب عند القرّاء'),
      o.top_books.length ? h('ol', { class: 'plain' }, o.top_books.map((b) => h('li', {}, h('span', {}, b.title), h('span', { class: 'mu' }, readers(b.readers)))))
        : h('p', { class: 'mu' }, 'يظهر هنا الكتاب إذا صار عند 3 قرّاء أو أكثر، عشان ما ينعرف وش يقرأ شخص بعينه.')),
    h('p', { class: 'mu small' }, 'الأرقام للي عندهم حساب بس. اللي يستخدم التطبيق بدون حساب تبقى قراءته في جواله.'),
  ];
}

function chart(days) {
  const box = h('section', { class: 'chart' });
  const draw = (key) => {
    const [, title, label] = MEASURES.find((m) => m[0] === key);
    const top = Math.max(1, ...days.map((d) => d[key]));
    const read = h('p', { class: 'read', 'aria-live': 'polite' });
    const show = (d) => { read.textContent = d ? `${date(d.day)}: ${label(d[key])}` : `آخر 14 يوم · الأعلى ${num(Math.max(...days.map((x) => x[key])))}`; };
    show();
    box.replaceChildren(
      h('h2', {}, title),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'وش يعرض الرسم' }, MEASURES.map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(k === key), onclick: () => { draw(k); box.querySelector('[aria-pressed=true]').focus(); } }, t))),
      read,
      h('div', { class: 'bars', onpointerleave: () => show() }, days.map((d) => h('button', { type: 'button', class: 'bar', 'aria-label': `${date(d.day)}: ${label(d[key])}`, onpointerenter: () => show(d), onfocus: () => show(d), onclick: () => show(d), onblur: () => show() },
        h('i', { style: { height: `${(d[key] / top) * 100}%` } })))),
      h('div', { class: 'ends mu small' }, h('span', {}, date(days[0].day)), h('span', {}, 'اليوم')));
  };
  draw('minutes');
  return box;
}

// ------------------------------------------------------------------ circles and books

const tabs = (current, items) => h('div', { class: 'tabs' }, items.map(([hash, label]) => h('a', { href: hash, 'aria-current': hash === current ? 'true' : null }, label)));
const head = (title, action) => h('div', { class: 'head' }, h('h1', {}, title), action);

function circleState(c) {
  if (c.status === 'draft') return ['مسودة', ''];
  if (c.status === 'cancelled') return ['مخفية', ''];
  if (c.ends_on < today()) return ['انتهت', ''];
  return c.starts_on > today() ? [`تبدأ ${date(c.starts_on)}`, 'on'] : ['شغالة الحين', 'on'];
}

async function circles() {
  if (location.hash === '#circles/books') return books();
  const [list, shelf] = await Promise.all([rpc('admin_circles'), rpc('admin_books')]);
  const open = (c) => circleSheet(c, shelf);
  return [
    head('الحلقات', button('حلقة جديدة', () => open(null), 'main')),
    tabs('#circles', [['#circles', 'الحلقات'], ['#circles/books', 'الكتب']]),
    list.length ? h('ul', { class: 'list' }, list.map((c) => {
      const [state, cls] = circleState(c);
      return h('li', {}, h('button', { type: 'button', class: 'item', onclick: () => open(c) }, spine(c),
        h('span', { class: 'grow' }, h('strong', {}, c.title), h('span', { class: 'mu' }, `${date(c.starts_on)} إلى ${date(c.ends_on)}`), h('span', { class: 'mu' }, `${num(c.members)} من ${num(c.capacity)} مقعد · ${stations(c.stations.length)}`)),
        h('span', { class: 'tags' }, h('span', { class: `tag ${cls}` }, state), c.featured && h('span', { class: 'tag' }, 'مميزة'))));
    })) : h('p', { class: 'mu' }, 'ما فيه حلقات. سوّ أول حلقة واختر كتابها.'),
  ];
}

function circleSheet(c, shelf, copy = false) {
  const saved = c && !copy;
  const base = c ?? { status: 'draft', capacity: 50, stations: [], starts_on: addDays(today(), 7), ends_on: addDays(today(), 37) };
  if (copy) Object.assign(base, { status: 'draft', starts_on: addDays(today(), 7), ends_on: addDays(today(), 37), featured: false });
  sheet(saved ? `حلقة ${c.title}` : 'حلقة جديدة', (close, dirty) => {
    const book = h('select', { disabled: saved && c.members > 0 });
    const fill = (id) => {
      book.replaceChildren(h('option', { value: '' }, 'اختر الكتاب'), ...shelf.map((b) => h('option', { value: b.id }, `${b.title} (${num(b.pages)} صفحة)`)));
      book.value = id ?? '';
    };
    fill(base.book_id);
    const from = h('input', { type: 'date', value: base.starts_on });
    const to = h('input', { type: 'date', value: base.ends_on });
    const seats = h('input', { type: 'number', inputmode: 'numeric', min: 2, max: 1000, value: base.capacity });
    const star = toggle('حلقة مميزة', base.featured, 'تطلع قبل باقي الحلقات في التطبيق');
    const rows = h('div', { class: 'stations' });
    const addRow = (s = {}, focus = false) => {
      const page = h('input', { type: 'number', inputmode: 'numeric', min: 1, value: s.page ?? '' });
      const title = h('input', { maxlength: 120, value: s.title ?? '' });
      const question = h('textarea', { maxlength: 600, rows: 3, value: s.question ?? '' });
      const row = h('fieldset', {}, h('legend', { class: 'sr' }, 'محطة'),
        h('div', { class: 'two narrow' }, field('الصفحة', page), field('العنوان، يشوفه الكل', title)),
        field('السؤال، ينفتح لمن يوصل الصفحة', question),
        s.replies ? h('p', { class: 'mu small' }, `عليها ${count(s.replies, 'رد واحد', 'ردين', 'ردود', 'رد')}، فما تنحذف`)
          : h('button', { type: 'button', class: 'link bad', onclick: () => { row.remove(); dirty(); } }, 'احذف المحطة'));
      row.read = () => ({ id: copy ? null : s.id ?? null, page: Number(page.value), title: title.value.trim(), question: question.value.trim() });
      rows.append(row);
      if (focus) page.focus();
    };
    base.stations.forEach((s) => addRow(copy ? { ...s, replies: 0 } : s));

    const collect = (status) => {
      const b = shelf.find((x) => x.id === book.value);
      const list = [...rows.children].map((r) => r.read());
      const bad = !b ? 'اختر الكتاب.'
        : !from.value || !to.value || to.value <= from.value ? 'تاريخ النهاية لازم يكون بعد البداية.'
          : !(Number.isInteger(+seats.value) && +seats.value >= 2 && +seats.value <= 1000) ? 'عدد المقاعد من 2 إلى 1000.'
            : +seats.value < (saved ? c.members : 0) ? `فيه ${readers(c.members)} في الحلقة، فما تقل المقاعد عنهم.`
              : list.some((s) => !Number.isInteger(s.page) || s.page < 1 || !s.title || !s.question) ? 'كمّل صفحة وعنوان وسؤال كل محطة.'
                : list.some((s) => s.page > b.pages) ? `آخر صفحة في الكتاب ${num(b.pages)}، وفيه محطة بعدها.`
                  : new Set(list.map((s) => s.page)).size < list.length ? 'فيه محطتين على نفس الصفحة.'
                    : status === 'published' && !list.length ? 'أضف محطة وحدة على الأقل قبل النشر.'
                      : status === 'published' && base.status !== 'published' && to.value < today() ? 'تاريخ النهاية فات، غيّره قبل النشر.' : null;
      if (bad) { toast(bad, true); return null; }
      return { id: saved ? c.id : null, book_id: b.id, status, starts_on: from.value, ends_on: to.value, capacity: +seats.value, featured: star.input.checked, stations: list };
    };
    const save = async (status, done) => {
      const p = collect(status);
      if (!p) return;
      await rpc('admin_save_circle', { p });
      close(); toast(done); await route();
    };
    const publish = () => save('published', 'انتشرت الحلقة في التطبيق');
    const live = saved && c.status === 'published';
    const hasReplies = base.stations.some((s) => s.replies);
    return h('div', { class: 'body' },
      field('الكتاب', book, saved && c.members > 0 ? 'ما يتغير الكتاب بعد ما ينضم أحد' : null),
      !(saved && c.members > 0) && h('button', { type: 'button', class: 'link', onclick: () => bookSheet(null, async (id) => { shelf = await rpc('admin_books'); fill(id); dirty(); }) }, 'الكتاب مو موجود؟ أضفه'),
      h('div', { class: 'two' }, field('تبدأ', from), field('تنتهي', to)),
      field('عدد المقاعد', seats),
      star.el,
      h('h3', {}, 'المحطات'), h('p', { class: 'mu' }, 'صفحات يوقف عندها القرّاء ويتناقشون.'),
      rows,
      h('button', { type: 'button', class: 'btn', onclick: () => { addRow({}, true); dirty(); } }, 'أضف محطة'),
      h('footer', {},
        live ? button('احفظ', () => save('published', 'انحفظت التعديلات'), 'main') : button('انشر الحلقة', publish, 'main'),
        live ? button('أخفها من التطبيق', async () => { if (await ask('تخفي الحلقة؟', `${readers(c.members)} فيها الحين. تختفي من التطبيق، وتقدر تنشرها مرة ثانية.`, 'أخفها')) await save('cancelled', 'انخفت الحلقة'); })
          : button('احفظ بدون نشر', () => save(saved ? c.status : 'draft', 'انحفظت، وما تظهر لأحد')),
        saved && button('انسخها لحلقة جديدة', async () => { close(); circleSheet(structuredClone(c), shelf, true); }),
        saved && !c.members && !hasReplies && button('احذفها', async () => {
          if (!await ask('تحذف الحلقة؟', 'تنحذف هي ومحطاتها، وما ترجع.', 'احذف')) return;
          await rpc('admin_delete_circle', { p_id: c.id }); close(); toast('انحذفت الحلقة'); await route();
        }, 'danger')));
  });
}

async function books() {
  const list = await rpc('admin_books');
  return [
    head('الكتب', button('كتاب جديد', () => bookSheet(null, route), 'main')),
    tabs('#circles/books', [['#circles', 'الحلقات'], ['#circles/books', 'الكتب']]),
    h('p', { class: 'mu' }, 'الكتب اللي تختار منها لما تسوي حلقة.'),
    h('ul', { class: 'list' }, list.map((b) => h('li', {}, h('button', { type: 'button', class: 'item', onclick: () => bookSheet(b, route) }, spine(b),
      h('span', { class: 'grow' }, h('strong', {}, b.title), h('span', { class: 'mu' }, [b.author, `${num(b.pages)} صفحة`].filter(Boolean).join(' · '))),
      b.circles > 0 && h('span', { class: 'tag' }, count(b.circles, 'حلقة وحدة', 'حلقتين', 'حلقات', 'حلقة')))))),
  ];
}

const COVERS = [['#A9D3F5', '#0B1D4D'], ['#2F5FC4', '#F1F4FB'], ['#4A3FA0', '#EEEFFB'], ['#1C6B50', '#EAF8EF'], ['#2F5D62', '#EAF5F4'], ['#F2C14E', '#2B1B00'], ['#E79A3C', '#1E1405'], ['#C4431F', '#FFF6EC'], ['#8E2A54', '#FBEFF2'], ['#F4DCE4', '#5A1631'], ['#4A3B2E', '#F6EEE4']];

function bookSheet(b, done) {
  sheet(b ? b.title : 'كتاب جديد', (close) => {
    const title = h('input', { maxlength: 200, value: b?.title ?? '' });
    const author = h('input', { maxlength: 200, value: b?.author ?? '' });
    const pages = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 10000, value: b?.pages ?? '' });
    const isbn = h('input', { inputmode: 'numeric', dir: 'ltr', maxlength: 20, value: b?.isbn ?? '' });
    const colors = !b || COVERS.some(([c]) => c === b.cover) ? COVERS : [[b.cover, b.ink], ...COVERS];
    const pick = b?.cover ?? colors[0][0];
    const swatches = h('fieldset', { class: 'swatches' }, h('legend', {}, 'لون الغلاف'), colors.map(([c, ink], i) => {
      const r = h('input', { type: 'radio', name: 'cover', value: c, 'data-ink': ink, 'aria-label': `لون ${i + 1}`, style: { background: c, color: ink } });
      r.checked = c === pick;
      return r;
    }));
    return h('div', { class: 'body' }, field('العنوان', title), field('الكاتب', author),
      h('div', { class: 'two' }, field('عدد الصفحات', pages), field('ISBN، اختياري', isbn)), swatches,
      h('footer', {}, button('احفظ', async () => {
        const n = Number(pages.value);
        if (!title.value.trim()) return toast('اكتب عنوان الكتاب.', true);
        if (!Number.isInteger(n) || n < 1 || n > 10000) return toast('اكتب عدد الصفحات.', true);
        const c = swatches.querySelector(':checked');
        const id = await rpc('admin_save_book', { p: { id: b?.id ?? null, title: title.value, author: author.value, pages: n, isbn: isbn.value.replace(/[\s-]/g, ''), cover: c.value, ink: c.dataset.ink } });
        close(); toast('انحفظ الكتاب'); await done(id);
      }, 'main'),
      b && !b.circles && button('احذفه', async () => {
        if (!await ask('تحذف الكتاب؟', 'ينحذف من قائمة الحلقات بس. كتب القرّاء ما تتأثر.', 'احذف')) return;
        await rpc('admin_delete_book', { p_id: b.id }); close(); toast('انحذف الكتاب'); await done();
      }, 'danger')));
  });
}

// ------------------------------------------------------------------ announcements

async function news() {
  const [list, all] = await Promise.all([rpc('admin_announcements'), rpc('admin_circles')]);
  const open = (a) => newsSheet(a, all.filter((c) => c.status === 'published' && c.ends_on >= today()));
  const state = (a) => (a.live ? ['ظاهر الحين', 'on'] : a.active ? ['انتهى وقته', ''] : ['مخفي', '']);
  return [
    head('الإعلانات', button('إعلان جديد', () => open(null), 'main')),
    h('p', { class: 'mu' }, 'سطرين يطلعون في صفحة اليوم داخل التطبيق. يظهر إعلان واحد في الوقت نفسه، ويوصل للي عندهم إصدار 1.1 وفوق.'),
    list.length ? h('ul', { class: 'list' }, list.map((a) => {
      const [label, cls] = state(a);
      return h('li', {}, h('button', { type: 'button', class: 'item', onclick: () => open(a) }, h('span', { class: 'grow' }, h('strong', {}, a.title), a.body && h('span', { class: 'mu' }, a.body)), h('span', { class: `tag ${cls}` }, label)));
    })) : h('p', { class: 'mu' }, 'ما فيه إعلانات للحين.'),
  ];
}

function newsSheet(a, live) {
  sheet(a ? 'تعديل الإعلان' : 'إعلان جديد', (close) => {
    const title = h('input', { maxlength: 80, value: a?.title ?? '' });
    const body = h('textarea', { maxlength: 300, rows: 3, value: a?.body ?? '' });
    const circle = h('select', {}, h('option', { value: '' }, 'ما يفتح شي'), live.map((c) => h('option', { value: c.id }, `حلقة ${c.title}، ${circleState(c)[0]}`)));
    circle.value = live.some((c) => c.id === a?.circle_id) ? a.circle_id : '';
    const ends = h('input', { type: 'date', min: today(), value: a?.ends_on ?? '' });
    const save = async (active, done) => {
      if (!title.value.trim()) return toast('اكتب عنوان الإعلان.', true);
      if (active && ends.value && ends.value < today()) return toast('آخر يوم للإعلان فات.', true);
      await rpc('admin_save_announcement', { p: { id: a?.id ?? null, title: title.value, body: body.value, circle_id: circle.value || null, ends_on: ends.value || null, active } });
      close(); toast(done); await route();
    };
    return h('div', { class: 'body' }, field('العنوان', title), field('النص، اختياري', body), field('إذا ضغطه القارئ يفتح', circle), field('آخر يوم يظهر فيه، اختياري', ends),
      h('footer', {}, a?.live ? button('احفظ', () => save(true, 'انحفظ الإعلان'), 'main') : button('اعرضه في التطبيق', () => save(true, 'صار الإعلان ظاهر'), 'main'),
        a?.live ? button('أخفه', () => save(false, 'انخفى الإعلان')) : button('احفظ بدون عرض', () => save(false, 'انحفظ، وما يظهر لأحد')),
        a && button('احذفه', async () => {
          if (!await ask('تحذف الإعلان؟', 'ينحذف وما يرجع.', 'احذف')) return;
          await rpc('admin_delete_announcement', { p_id: a.id }); close(); toast('انحذف الإعلان'); await route();
        }, 'danger')));
  });
}

// ------------------------------------------------------------------ readers

async function people() {
  const size = 50;
  const list = h('ul', { class: 'list' });
  const total = h('p', { class: 'mu', role: 'status' });
  const more = h('div');
  let shown = 0;
  let asked = 0;
  const load = async (reset) => {
    const mine = ++asked;
    const from = reset ? 0 : shown;
    const r = await rpc('admin_users', { p_search: search.value, p_limit: size, p_offset: from });
    if (mine !== asked) return;
    if (reset) list.replaceChildren();
    list.append(...r.rows.map((u) => person(u, () => load(true))));
    shown = from + r.rows.length;
    total.textContent = search.value.trim() && !r.total ? 'ما فيه أحد بهذا الاسم أو الإيميل.' : r.total ? count(r.total, 'حساب واحد', 'حسابين', 'حسابات', 'حساب') : 'ما فيه حسابات للحين.';
    more.replaceChildren(...(shown < r.total ? [button('اعرض أكثر', () => load(false))] : []));
  };
  let timer;
  const search = h('input', { type: 'search', dir: 'auto', placeholder: 'ابحث بالاسم أو الإيميل', 'aria-label': 'ابحث في القرّاء', oninput: () => {
    clearTimeout(timer);
    timer = setTimeout(() => load(true).catch((e) => toast(errorText(e), true)), 300);
  } });
  await load(true);
  return [h('h1', {}, 'القرّاء'), search, total, list, more, h('p', { class: 'mu small' }, 'نص الفوائد وأسماء الكتب الخاصة ما تطلع هنا، لأن التطبيق يوعد القارئ إنها له وحده.')];
}

function person(u, reload) {
  const fact = (k, v) => h('div', {}, h('dt', {}, k), h('dd', {}, v));
  return h('li', {}, h('details', {},
    h('summary', { class: 'item' }, h('span', { class: 'grow' }, h('strong', {}, u.name || 'بدون اسم'), h('bdi', { class: 'mu clip' }, u.email || 'بدون إيميل')),
      u.banned ? h('span', { class: 'tag bad' }, 'محظور') : h('span', { class: 'mu small' }, u.last_read ? `قرأ ${date(u.last_read)}` : 'ما قرأ للحين')),
    h('div', { class: 'more' }, h('dl', { class: 'facts' },
      fact('سجّل', stamp(u.created_at)), fact('آخر دخول', u.last_sign_in_at ? stamp(u.last_sign_in_at) : 'ما دخل'), fact('طريقة الدخول', u.provider === 'apple' ? 'Apple' : 'إيميل'),
      fact('الكتب', u.books_done ? `${num(u.books)}، خلّص ${num(u.books_done)}` : num(u.books)), fact('الجلسات', num(u.sessions)), fact('الدقائق', num(u.minutes)), fact('الصفحات', num(u.pages)),
      fact('الفوائد', num(u.notes)), fact('الردود', num(u.replies)), fact('ردود عليها بلاغ', num(u.reported))),
    u.circles.length > 0 && h('p', {}, 'حلقاته: ', u.circles.map((c) => `${c.title} (صفحة ${num(c.page)} من ${num(c.pages)})`).join('، ')),
    banButton(u.id, u.name, u.banned, reload))));
}

const banButton = (id, name, banned, reload) => (banned
  ? button('ارفع الحظر', async () => { await rpc('admin_ban_user', { p_user: id, p_on: false }); toast('انرفع الحظر. ردوده القديمة تبقى مخفية.'); await reload(); })
  : button('احظره', async () => {
    if (!await ask(`تحظر ${name || 'هذا القارئ'}؟`, 'يطلع من حسابه خلال ساعة وما يقدر يدخل، وتختفي كل ردوده. تقدر ترفع الحظر بعدين.', 'احظره')) return;
    await rpc('admin_ban_user', { p_user: id, p_on: true }); toast('انحظر القارئ'); await reload();
  }, 'danger'));

// ------------------------------------------------------------------ discussion

const REASONS = { hurtful: 'مسيء', spoiler: 'يحرق الكتاب', spam: 'إزعاج' };
const TALK = [['#talk', 'البلاغات'], ['#talk/all', 'كل الردود'], ['#talk/words', 'كلمات ممنوعة']];

async function talk() {
  const at = TALK.some(([x]) => x === location.hash) ? location.hash : '#talk';
  if (at === '#talk/words') return words();
  const reported = at === '#talk';
  const list = await rpc('admin_replies', { p_reported: reported });
  if (reported) badge(list.length);
  const act = (id, action, done) => async () => { await rpc('admin_review_reply', { p_reply: id, p_action: action }); toast(done); await route(); };
  return [
    h('h1', {}, 'النقاش'), tabs(at, TALK),
    reported && h('p', { class: 'mu' }, 'الرد اللي يبلّغ عنه 3 قرّاء يختفي تلقائيًا لين تقرر. وشروط الاستخدام توعد بالتصرف خلال 24 ساعة.'),
    list.length ? h('ul', { class: 'list talk' }, list.map((r) => h('li', {},
      h('p', { class: 'mu small' }, h('strong', {}, r.name || 'قارئ'), ` · ${r.book}، ${r.station}${r.page ? ` (صفحة ${num(r.page)})` : ''} · ${stamp(r.created_at)}`),
      h('p', { class: 'quote' }, r.text),
      h('p', { class: 'tags' }, Object.entries(r.reports).map(([k, n]) => h('span', { class: 'tag bad' }, `${REASONS[k] ?? k} · ${num(n)}`)), r.hidden && h('span', { class: 'tag' }, 'مخفي عن الكل')),
      h('div', { class: 'row' },
        reported ? button('الرد سليم', act(r.id, 'keep', 'رجع الرد ظاهر')) : r.hidden && button('أظهره', act(r.id, 'keep', 'رجع الرد ظاهر')),
        (reported || !r.hidden) && button('أخفه', act(r.id, 'hide', 'انخفى الرد')),
        button('احذفه', async () => { if (await ask('تحذف الرد؟', 'ينحذف وما يرجع.', 'احذف')) await act(r.id, 'delete', 'انحذف الرد')(); }, 'danger'),
        banButton(r.user_id, r.name, false, route)))))
      : h('p', { class: 'mu' }, reported ? 'ما فيه بلاغات تنتظرك.' : 'ما فيه ردود للحين.'),
  ];
}

async function words() {
  const list = await rpc('admin_words');
  const word = h('input', { maxlength: 40, 'aria-label': 'كلمة جديدة', placeholder: 'كلمة جديدة' });
  const add = button('امنعها', async () => { await rpc('admin_set_word', { p_word: word.value, p_on: true }); toast('انضافت الكلمة'); await route(); }, 'main');
  return [
    h('h1', {}, 'النقاش'), tabs('#talk/words', TALK),
    h('p', { class: 'mu' }, 'الرد اللي فيه وحدة منها ما ينرسل. التشكيل واختلاف الهمزات ما يفرق.'),
    h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); add.click(); } }, word, add),
    h('details', {}, h('summary', { class: 'link' }, `اعرض القائمة (${num(list.length)})، فيها ألفاظ سيئة`),
      h('ul', { class: 'chips' }, list.map((w) => h('li', {}, h('bdi', {}, w), h('button', { type: 'button', class: 'link bad', 'aria-label': `اسمح بكلمة ${w}`, onclick: async () => {
        try { await rpc('admin_set_word', { p_word: w, p_on: false }); toast('صارت مسموحة'); await route(); } catch (e) { toast(errorText(e), true); }
      } }, 'اسمح بها'))))),
  ];
}

start();
