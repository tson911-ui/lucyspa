/* CHƯA DUYỆT. Mô phỏng tương tác cho phương án v2. Không gọi mạng, không ghi dữ liệu; mọi dữ liệu là minh họa. */
(() => {
  const IMG = '__IMG__';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const vnd = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
  const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').toLowerCase();

  const PATH = {
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    cr: '<path d="m9 18 6-6-6-6"/>',
    cl: '<path d="m15 18-6-6 6-6"/>',
    cd: '<path d="m6 9 6 6 6-6"/>',
    arr: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    spark:
      '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    doc: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8M16 13H8M16 17H8"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    pkg: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    phone:
      '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    zoom: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  };
  const ic = (n, c = '') =>
    `<svg class="ico ${c}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${PATH[n]}</svg>`;
  const pic = (n, sizes, o = {}) =>
    `<img src="${IMG}${n}-720.webp" srcset="${IMG}${n}-720.webp 720w, ${IMG}${n}-1200.webp 1200w" sizes="${sizes}" width="720" height="540" data-n="${n}" alt="${esc(o.alt || '')}" ${o.eager ? '' : 'loading="lazy"'} ${o.attrs || ''}>`;

  /* ---------- dữ liệu minh họa ---------- */
  const GROUPS = [
    {
      id: 'goi',
      name: 'Gội đầu',
      img: 'hairwash',
      tag: 'Thư giãn da đầu, thoải mái tinh thần.',
      items: [
        { n: 'Gội thường', d: '30 – 45 phút', p: 40000 },
        { n: 'Gội cặp', d: '30 – 45 phút', p: 55000 },
        {
          n: 'Gội dưỡng sinh',
          d: '60 – 80 phút',
          p: 120000,
          desc: 'Có thêm phần massage đầu và vai gáy.',
        },
      ],
    },
    {
      id: 'da',
      name: 'Chăm sóc da mặt',
      img: 'facial',
      tag: 'Làm sạch và cấp ẩm nhẹ nhàng cho da mặt.',
      items: [
        { n: 'Làm sạch da mặt', d: '45 phút', p: 250000 },
        { n: 'Chăm sóc da cơ bản', d: '60 phút', p: 350000 },
        { n: 'Chăm sóc da chuyên sâu', d: '90 phút', p: 550000 },
      ],
    },
    {
      id: 'nail',
      name: 'Nail',
      img: 'nails',
      tag: 'Móng tay, móng chân gọn gàng.',
      items: [
        { n: 'Làm móng tay', d: '60 phút', p: 120000 },
        { n: 'Sơn gel tay', d: '45 phút', p: 150000 },
        { n: 'Làm móng chân', d: '60 phút', p: 140000 },
      ],
    },
    {
      id: 'massage',
      name: 'Massage',
      img: 'massage',
      tag: 'Thả lỏng cơ thể sau một ngày dài.',
      items: [
        { n: 'Massage tay và vai', d: '30 phút', p: 150000 },
        { n: 'Massage thư giãn', d: '60 phút', p: 300000 },
      ],
    },
  ];
  const TOTAL = GROUPS.reduce((a, g) => a + g.items.length, 0);
  const VARIANTS = [
    { id: '30', lab: '30 ml', p: 280000, st: 'in', code: 'LS-KDA-030' },
    { id: '50', lab: '50 ml', p: 350000, st: 'pre', code: 'LS-KDA-050' },
    { id: '100', lab: '100 ml', p: 590000, st: 'out', code: 'LS-KDA-100' },
  ];
  const CROPS = [
    { s: 1, x: 50, y: 50, cap: 'Toàn cảnh' },
    { s: 1.9, x: 48, y: 56, cap: 'Cận cảnh hũ kem' },
    { s: 1.9, x: 76, y: 52, cap: 'Cận cảnh nắp hũ' },
  ];
  const TABS = [
    {
      k: 'Mô tả',
      html: '<p>Kem dưỡng ẩm dịu nhẹ giúp cung cấp độ ẩm cần thiết, mang lại cảm giác mềm mại và dễ chịu cho làn da. Kết cấu mỏng nhẹ, thẩm thấu nhanh, phù hợp sử dụng hằng ngày cho nhiều loại da.</p><p>Sản phẩm thuộc dòng chăm sóc da của Lucy Spa, được chọn để đồng hành cùng quy trình chăm sóc da đơn giản tại nhà.</p>',
    },
    { k: 'Thành phần', empty: 'Chưa có thông tin thành phần cho sản phẩm này.' },
    {
      k: 'Hướng dẫn sử dụng',
      html: '<p>Dùng sau bước làm sạch. Lấy một lượng vừa đủ, thoa nhẹ lên mặt và cổ, vỗ nhẹ cho kem thẩm thấu.</p>',
    },
  ];
  const NOTIFS = [
    {
      t: 'Lịch hẹn của bạn đã được xác nhận',
      s: 'Chăm sóc da cơ bản, 16/08/2025 lúc 10:00',
      d: '12/08/2025',
      read: false,
    },
    {
      t: 'Hóa đơn mới đã được thanh toán',
      s: 'Cảm ơn bạn đã dùng dịch vụ tại Lucy Spa.',
      d: '02/08/2025',
      read: false,
    },
    {
      t: 'Đơn hàng online đã được giao',
      s: 'Đơn hàng LB250728-001 đã hoàn thành.',
      d: '30/07/2025',
      read: true,
    },
    {
      t: 'Điểm thưởng đã được cộng',
      s: 'Bạn nhận thêm điểm sau hóa đơn HD250715-003.',
      d: '15/07/2025',
      read: true,
    },
  ];
  const INVOICES = [
    { n: 'Chăm sóc da cơ bản', c: 'HD250802-001', d: '02/08/2025', p: 350000 },
    { n: 'Massage thư giãn', c: 'HD250715-003', d: '15/07/2025', p: 300000 },
    { n: 'Kem dưỡng ẩm dịu nhẹ', c: 'HD250628-002', d: '28/06/2025', p: 350000 },
    { n: 'Gội dưỡng sinh', c: 'HD250512-004', d: '12/05/2025', p: 120000 },
  ];
  const ANNS = [
    'Tiệm mở cửa 09:00 – 21:00 mỗi ngày.',
    'Đặt lịch trước để chọn được giờ phù hợp với bạn.',
  ];
  const ACCT_NAV = [
    ['overview', 'Tổng quan', 'home'],
    ['bookings', 'Lịch hẹn', 'cal'],
    ['invoices', 'Hóa đơn', 'doc'],
    ['loyalty', 'Điểm thưởng và ưu đãi', 'gift'],
    ['orders', 'Đơn hàng online', 'pkg'],
    ['notifs', 'Thông báo', 'bell'],
    ['profile', 'Hồ sơ', 'user'],
  ];

  /* ---------- trạng thái ---------- */
  const S = {
    page: 'home',
    cart: 0,
    group: 'all',
    q: '',
    vi: 0,
    qty: 1,
    gal: 0,
    tab: 0,
    acc: 0,
    ann: 0,
    w: 'auto',
    fx: true,
    added: false,
    noteSeen: false,
  };
  const vw = $('#vw'),
    stage = $('#stage'),
    zoomer = $('#zoomer'),
    dev = $('#dev'),
    sh = $('#sh');
  const motionOff = () =>
    vw.classList.contains('fx-off') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = {};
  const later = (k, fn, ms) => {
    clearTimeout(T[k]);
    T[k] = setTimeout(fn, ms);
  };

  /* ---------- toast ---------- */
  const toast = (msg) => {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    later('toast', () => el.classList.remove('show'), 3600);
  };

  /* ---------- khung chung ---------- */
  const NAVS = [
    ['services', 'Dịch vụ'],
    ['product', 'Mỹ phẩm'],
  ];
  const unread = () => NOTIFS.filter((n) => !n.read).length;
  function shellHTML() {
    return `
<a class="sr skip" href="#main" data-act="skip">Bỏ qua đến nội dung</a>
<div class="ann" role="region" aria-label="Thông báo của tiệm"><div class="wrap">
  <button class="iconbtn" data-act="ann" data-d="-1" aria-label="Thông báo trước">${ic('cl')}</button>
  <p id="ann-t" aria-live="polite">${ANNS[0]}</p>
  <button class="iconbtn" data-act="ann" data-d="1" aria-label="Thông báo sau">${ic('cr')}</button>
</div></div>
<header class="hdr"><div class="wrap">
  <div class="hdr-l">
    <nav class="nav-l" aria-label="Chính">${NAVS.map(([k, l]) => `<a href="#" data-act="go" data-v="${k}" data-nav="${k}" ${k === 'product' ? 'data-list="1"' : ''}>${l}</a>`).join('')}</nav>
    <div class="lang lang-l" role="group" aria-label="Ngôn ngữ"><button data-act="lang" data-v="vi" aria-pressed="true">VI</button><i></i><button data-act="lang" data-v="en" aria-pressed="false">EN</button></div>
  </div>
  <a class="wm" href="#" data-act="go" data-v="home" aria-label="Lucy Spa, về trang chủ">LUCY SPA</a>
  <div class="hdr-r">
    <div class="lang lang-r" role="group" aria-label="Ngôn ngữ"><button data-act="lang" data-v="vi" aria-pressed="true">VI</button><i></i><button data-act="lang" data-v="en" aria-pressed="false">EN</button></div>
    <a class="btn ghost sheen hdr-cta" href="#" data-act="book" data-n="">Đặt lịch</a>
    <div class="pop">
      <button class="iconbtn" id="acct-btn" data-act="menu" aria-haspopup="true" aria-expanded="false" aria-controls="acct-menu" aria-label="Tài khoản">${ic('user', 'l')}<span class="badge-n" id="acct-n" aria-hidden="true"></span></button>
      <div class="menu" id="acct-menu" role="menu" aria-label="Tài khoản"></div>
    </div>
    <button class="iconbtn" data-act="cart" aria-label="Giỏ hàng">${ic('bag', 'l')}<span class="badge-n" id="cart-n" hidden>0</span></button>
  </div>
</div></header>
<main id="main" tabindex="-1"></main>
<footer class="foot"><div class="wrap">
  <div class="cols">
    <div class="brand"><div class="wm2">LUCY SPA</div><p class="tag">Chăm sóc tại tiệm. Nâng niu mỗi ngày.</p></div>
    <nav aria-label="Dịch vụ"><h2>Dịch vụ</h2><ul>${GROUPS.map((g) => `<li><a href="#" data-act="svc-group" data-g="${g.id}">${g.name}</a></li>`).join('')}</ul></nav>
    <nav aria-label="Mỹ phẩm"><h2>Mỹ phẩm</h2><ul>${['Kem dưỡng', 'Serum', 'Làm sạch', 'Chống nắng'].map((n) => `<li><a href="#" data-act="go" data-v="product" data-list="1">${n}</a></li>`).join('')}</ul></nav>
    <nav aria-label="Thông tin"><h2>Thông tin</h2><ul>${['Về Lucy Spa', 'Liên hệ', 'Chính sách', 'Câu hỏi thường gặp'].map((n) => `<li><a href="#" data-act="oos" data-n="${n}">${n}</a></li>`).join('')}</ul></nav>
  </div>
  <div class="base"><span>© 2025 Lucy Spa. Tất cả quyền được bảo lưu.</span><span>Bản xem thiết kế, chưa duyệt. Dữ liệu minh họa.</span></div>
</div></footer>
<nav class="tabbar" aria-label="Điều hướng nhanh">
  <a href="#" data-act="go" data-v="home" data-tab="home">${ic('home', 'l')}Trang chủ</a>
  <a href="#" data-act="go" data-v="services" data-tab="services">${ic('spark', 'l')}Dịch vụ</a>
  <a href="#" data-act="go" data-v="product" data-tab="product" data-list="1">${ic('drop', 'l')}Mỹ phẩm</a>
  <a href="#" data-act="book" data-n="">${ic('cal', 'l')}Đặt lịch</a>
</nav>`;
  }
  function menuHTML() {
    const n = unread();
    return `<button role="menuitem" data-act="go" data-v="account">${ic('home')}Tổng quan tài khoản</button>
<button role="menuitem" data-act="oos" data-n="Lịch hẹn">${ic('cal')}Lịch hẹn</button>
<button role="menuitem" data-act="go" data-v="account" data-focus="notifs">${ic('bell')}Thông báo${n ? ` <span class="pill warn" style="margin-left:auto">${n} mới</span>` : ''}</button>
<hr role="separator">
<button role="menuitem" data-act="oos" data-n="Đăng xuất">${ic('out')}Đăng xuất</button>`;
  }
  function syncShell() {
    $$('[data-nav]', sh).forEach((a) =>
      a.toggleAttribute('aria-current', a.dataset.nav === S.page),
    );
    $$('[data-nav]', sh).forEach((a) => {
      if (a.dataset.nav === S.page) a.setAttribute('aria-current', 'page');
    });
    $$('[data-tab]', sh).forEach((a) => {
      if (a.dataset.tab === S.page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    $$('[data-act="vpage"]').forEach((b) =>
      b.setAttribute('aria-current', String(b.dataset.v === S.page)),
    );
    $$('[data-act="vw"]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.v === S.w)),
    );
    const cn = $('#cart-n');
    cn.hidden = !S.cart;
    cn.textContent = S.cart;
    const an = $('#acct-n');
    const u = unread();
    an.textContent = u;
    an.style.display = u ? '' : 'none';
    $('#acct-menu').innerHTML = menuHTML();
    $('#ann-t').textContent = ANNS[S.ann];
  }

  /* ---------- thành phần dùng lại ---------- */
  function svcTile(g, it, i) {
    return `<a class="card tile" href="#" data-act="oos" data-n="Chi tiết dịch vụ ${esc(it.n)}">
  <div class="ph">${pic(g.img, '(min-width:768px) 380px, 112px', { alt: '' })}</div>
  <div class="body"><h3 class="nm">${it.n}</h3><span class="sub">${it.desc || g.name}</span>
    <div class="meta"><span class="d">${ic('clock', 's')}${it.d}</span><span class="price">${vnd(it.p)}</span></div></div></a>`;
  }
  function prodTile(img, name, price, go) {
    return `<a class="card tile" href="#" ${go ? 'data-act="go" data-v="product"' : `data-act="oos" data-n="Chi tiết ${esc(name)}"`}>
  <div class="ph">${pic(img, '(min-width:768px) 380px, 112px')}</div>
  <div class="body"><h3 class="nm">${name}</h3>
    <div class="meta"><span class="d">Lucy Spa</span><span class="price">${vnd(price)}</span></div></div></a>`;
  }
  function chipRail(id, label, items, cur, act, extra = '') {
    return `<div class="chips" id="${id}" role="group" aria-label="${label}"><span class="ind" aria-hidden="true"></span>${items
      .map(
        ([k, l, c]) =>
          `<button class="chip" data-act="${act}" data-v="${k}" aria-pressed="${k === cur}">${l}${c != null ? `<span class="cnt">${c}</span>` : ''}</button>`,
      )
      .join('')}${extra}</div>`;
  }

  /* ---------- trang ---------- */
  function homeHTML() {
    const sv = [
      [GROUPS[0], GROUPS[0].items[2]],
      [GROUPS[1], GROUPS[1].items[1]],
      [GROUPS[3], GROUPS[3].items[1]],
    ];
    return `<div class="wrap stack-sec">
  <section aria-labelledby="h-home">
    <div class="intro rise" style="--i:0"><h1 id="h-home" style="font:var(--t-display);letter-spacing:-0.02em">Chăm sóc tại tiệm. Nâng niu mỗi ngày.</h1>
      <p class="lead">Dịch vụ thư giãn và mỹ phẩm chăm sóc tại nhà.</p></div>
    <div class="dip">
      <article class="card pn rise" style="--i:1" id="pn-s">
        <div class="ph">${pic('hairwash', '(min-width:768px) 600px, 200px', { eager: 1, alt: 'Ảnh minh họa: gội đầu thư giãn' })}<img class="top" alt="" aria-hidden="true" width="720" height="540"></div>
        <div class="body">
          <h2><span class="hide-sm">Dịch vụ tại Lucy Spa</span><span class="show-sm">Dịch vụ</span></h2>
          <div class="chips hide-sm" role="group" aria-label="Nhóm dịch vụ">${GROUPS.map((g) => `<a class="chip" href="#" data-act="svc-group" data-g="${g.id}" data-img="${g.img}">${g.name}</a>`).join('')}</div>
          <a class="btn lg sheen block-sm" href="#" data-act="go" data-v="services">Xem dịch vụ ${ic('arr', 'arr')}</a>
        </div>
      </article>
      <article class="card pn rise" style="--i:2" id="pn-p">
        <div class="ph">${pic('cream', '(min-width:768px) 600px, 200px', { eager: 1, alt: 'Ảnh minh họa: kem dưỡng ẩm' })}<img class="top" alt="" aria-hidden="true" width="720" height="540"></div>
        <div class="body">
          <h2><span class="hide-sm">Mỹ phẩm dành cho bạn</span><span class="show-sm">Mỹ phẩm</span></h2>
          <div class="chips hide-sm" role="group" aria-label="Nhóm mỹ phẩm">${[
            ['Kem dưỡng', 'cream'],
            ['Serum', 'serum'],
            ['Làm sạch', 'skincare'],
            ['Chống nắng', 'skincare'],
          ]
            .map(
              ([n, i]) =>
                `<a class="chip" href="#" data-act="go" data-v="product" data-list="1" data-img="${i}">${n}</a>`,
            )
            .join('')}</div>
          <a class="btn lg sheen block-sm" href="#" data-act="go" data-v="product" data-list="1">Xem mỹ phẩm ${ic('arr', 'arr')}</a>
        </div>
      </article>
    </div>
  </section>
  <section aria-labelledby="h-fs">
    <div class="row-head"><div><h2 id="h-fs">Dịch vụ được yêu thích</h2></div><a class="link" href="#" data-act="go" data-v="services">Xem tất cả ${ic('cr', 's')}</a></div>
    <div class="grid3">${sv.map(([g, it]) => svcTile(g, it)).join('')}</div>
  </section>
  <section aria-labelledby="h-fp">
    <div class="row-head"><div><h2 id="h-fp">Mỹ phẩm nổi bật</h2></div><a class="link" href="#" data-act="go" data-v="product" data-list="1">Xem tất cả ${ic('cr', 's')}</a></div>
    <div class="grid3">${prodTile('cream', 'Kem dưỡng ẩm dịu nhẹ', 350000, true)}${prodTile('serum', 'Tinh chất cấp ẩm', 420000)}${prodTile('skincare', 'Bộ dưỡng da', 650000)}</div>
  </section>
  <section class="card brands" aria-labelledby="h-br"><h2 id="h-br" style="font:500 16px/24px var(--f);letter-spacing:0;color:var(--muted)">Thương hiệu tại Lucy Spa</h2>
    <ul><li>THE WHOO</li><li>OHUI</li><li>CNP</li><li>BELIF</li></ul>
    <p class="muted" style="font:var(--t-cap)">Tên thương hiệu minh họa. Bản thật dùng logo Chủ tiệm tải lên.</p></section>
  <section class="card shop" aria-labelledby="h-shop">
    <h2 id="h-shop">Một tiệm nhỏ, dành thời gian cho bạn.</h2>
    <ul class="info-l"><li>${ic('pin')}<span>04 Nguyễn Quang Bích, Đà Nẵng</span></li><li>${ic('clock')}<span>09:00 – 21:00, mỗi ngày</span></li></ul>
    <div class="acts"><a class="btn sheen" href="#" data-act="oos" data-n="Chỉ đường">${ic('pin', 's')}Xem đường đi</a></div>
  </section>
</div>`;
  }

  function servicesHTML() {
    const items = [['all', 'Tất cả', TOTAL], ...GROUPS.map((g) => [g.id, g.name, g.items.length])];
    return `<div class="wrap">
  <div class="pg-head rise" style="--i:0"><h1>Danh sách dịch vụ</h1><p class="lead">Những liệu trình chăm sóc toàn diện, giúp bạn thư giãn và nuôi dưỡng vẻ đẹp tự nhiên.</p></div>
  <div class="filters">
    ${chipRail('rail-s', 'Nhóm dịch vụ', items, S.group, 'svc-chip')}
    <div class="search"><label class="sr" for="q">Tìm dịch vụ</label>${ic('search')}<input class="inp" id="q" type="search" inputmode="search" autocomplete="off" placeholder="Tìm dịch vụ" value="${esc(S.q)}"></div>
  </div>
  <p class="count" id="count" aria-live="polite"></p>
  <div class="res" id="res"></div>
  <section class="faq" aria-labelledby="h-faq">
    <div><h2 id="h-faq">Câu hỏi thường gặp</h2><p class="lead" style="margin-top:8px">Ba câu mẫu về cách dùng website. Chủ tiệm tự viết nội dung thật.</p></div>
    <div class="acc" id="faq">${[
      [
        'Tôi chọn dịch vụ rồi đặt lịch ở đâu?',
        'Bấm Đặt lịch ở dịch vụ bạn chọn. Trang đặt lịch hiển thị ngày và giờ để bạn chọn tiếp.',
      ],
      ['Tôi xem lại lịch hẹn ở đâu?', 'Trong Tài khoản, mục Lịch hẹn.'],
      [
        'Tôi xem giá từng dịch vụ ở đâu?',
        'Giá nằm ngay trên mỗi dòng dịch vụ. Nút Chi tiết có thêm mô tả.',
      ],
    ]
      .map(
        ([q, a], i) =>
          `<div class="acc-item"><button class="acc-btn" id="fq${i}" data-act="faq" data-i="${i}" aria-expanded="${i === S.acc}" aria-controls="fp${i}"><span>${q}</span>${ic('cd')}</button><div class="acc-panel" id="fp${i}" role="region" aria-labelledby="fq${i}"><div><p>${a}</p></div></div></div>`,
      )
      .join('')}</div>
  </section>
</div>`;
  }
  function groupsHTML() {
    const q = fold(S.q.trim());
    let n = 0;
    const out = GROUPS.filter((g) => S.group === 'all' || g.id === S.group)
      .map((g) => {
        const its = g.items.filter(
          (it) => !q || fold(it.n).includes(q) || fold(it.desc || '').includes(q),
        );
        n += its.length;
        if (!its.length) return '';
        return `<section class="card grp" aria-labelledby="g-${g.id}">
  <div class="gh"><div class="ph">${pic(g.img, '(min-width:1024px) 360px, (min-width:768px) 280px, 100vw', { alt: '' })}</div>
    <div class="gt"><h2 id="g-${g.id}">${g.name}</h2><p class="muted" style="font:var(--t-small)">${g.tag}</p></div></div>
  <div>${its
    .map(
      (
        it,
      ) => `<div class="svc"><div class="tx"><h3 class="nm">${it.n}</h3>${it.desc ? `<p class="desc">${it.desc}</p>` : ''}</div>
    <span class="d">${ic('clock', 's')}${it.d}</span><span class="price pr">${vnd(it.p)}</span>
    <div class="acts"><a class="link" href="#" data-act="oos" data-n="Chi tiết ${esc(it.n)}">Chi tiết<span class="sr"> ${esc(it.n)}</span></a><a class="btn sheen sm" href="#" data-act="book" data-n="${esc(it.n)}" data-p="${it.p}">Đặt lịch<span class="sr"> ${esc(it.n)}</span></a></div></div>`,
    )
    .join('')}</div>
</section>`;
      })
      .join('');
    const where =
      S.group === 'all' ? '' : ` trong nhóm ${GROUPS.find((g) => g.id === S.group).name}`;
    $('#count').textContent = n ? `Hiển thị ${n} dịch vụ${where}.` : 'Không có dịch vụ nào khớp.';
    if (out) return out;
    return `<div class="empty"><h2 style="font:500 20px/28px var(--f)">Không tìm thấy dịch vụ${S.q ? ` “${esc(S.q.trim())}”` : ''}</h2>
<p class="muted">Thử từ khóa ngắn hơn, hoặc xem toàn bộ dịch vụ.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap">${S.q ? '<button class="btn ghost sheen" data-act="svc-clear">Xóa nội dung tìm</button>' : ''}${S.group !== 'all' ? '<button class="btn ghost sheen" data-act="svc-chip" data-v="all">Xem tất cả dịch vụ</button>' : ''}</div></div>`;
  }

  function galHTML() {
    return `<div class="gal">
  <div class="thumbs" role="group" aria-label="Ảnh sản phẩm">${CROPS.map((c, i) => `<button data-act="gal" data-i="${i}" aria-label="${c.cap}" aria-current="${i === S.gal}"><div class="ph"><div class="crop">${pic('cream', '72px', { attrs: `style="transform:scale(${c.s});transform-origin:${c.x}% ${c.y}%"` })}</div></div></button>`).join('')}</div>
  <button class="main" data-act="lb" aria-label="Phóng to ảnh sản phẩm"><div class="ph"><div class="crop" id="main-crop">${pic('cream', '(min-width:1024px) 560px, 100vw', { eager: 1, alt: 'Ảnh minh họa: hũ kem dưỡng ẩm', attrs: 'id="main-img"' })}</div></div><span class="zoom">${ic('zoom')}</span></button>
</div>`;
  }
  function productHTML() {
    return `<div class="wrap">
  <nav aria-label="Đường dẫn"><ol class="crumbs"><li><a href="#" data-act="go" data-v="home">Trang chủ</a>${ic('cr', 's')}</li><li><a href="#" data-act="oos" data-n="Danh sách mỹ phẩm">Mỹ phẩm</a>${ic('cr', 's')}</li><li><span aria-current="page">Kem dưỡng ẩm dịu nhẹ</span></li></ol></nav>
  <div class="pd">
    <div class="rise gal-col" style="--i:0">${galHTML()}<p class="muted" style="font:var(--t-cap);margin-top:8px">Ảnh minh họa AI. Bộ ảnh thật do tiệm chụp thay vào khi triển khai.</p></div>
    <div class="info rise" style="--i:1">
      <div><span class="brand">Lucy Spa</span><h1 style="margin-top:4px">Kem dưỡng ẩm dịu nhẹ</h1></div>
      <p class="lead">Kết cấu mỏng nhẹ, dễ thẩm thấu, phù hợp cho làn da cần cấp ẩm hằng ngày.</p>
      <div id="pv" aria-live="polite" aria-atomic="true" style="display:grid;gap:8px"></div>
      <div class="field"><span class="lab" id="lab-v">Dung tích</span><div class="opts" id="opts" role="radiogroup" aria-labelledby="lab-v"></div></div>
      <div class="field"><label class="lab" for="qty">Số lượng</label>
        <div class="buy"><div class="step"><button data-act="qty" data-d="-1" aria-label="Giảm số lượng" id="qm">${ic('minus')}</button><input id="qty" type="number" inputmode="numeric" min="1" max="10" value="${S.qty}"><button data-act="qty" data-d="1" aria-label="Tăng số lượng" id="qp">${ic('plus')}</button></div>
        <button class="btn lg sheen" id="add" data-act="add">${ic('bag', 's')}<span>Thêm vào giỏ</span></button></div></div>
      <dl class="facts" id="facts"></dl>
    </div>
  </div>
  <section class="tabs-wrap" aria-labelledby="h-desc">
    <h2 class="sr" id="h-desc">Thông tin sản phẩm</h2>
    <div class="tabs-d card" style="padding:0 24px 16px">
      <div class="tablist" role="tablist" aria-label="Thông tin sản phẩm" id="tablist">${TABS.map((t, i) => `<button class="tab" role="tab" id="tb${i}" data-act="tab" data-i="${i}" aria-selected="${i === S.tab}" aria-controls="tp" tabindex="${i === S.tab ? 0 : -1}">${t.k}</button>`).join('')}<span class="bar" aria-hidden="true"></span></div>
      <div class="tabpanel" id="tp" role="tabpanel" aria-labelledby="tb${S.tab}" tabindex="0"></div>
    </div>
    <div class="tabs-m acc card" style="padding:0 16px">${TABS.map((t, i) => `<div class="acc-item"><button class="acc-btn" id="ma${i}" data-act="macc" data-i="${i}" aria-expanded="${i === 0}" aria-controls="mp${i}"><span>${t.k}</span>${ic('cd')}</button><div class="acc-panel" id="mp${i}" role="region" aria-labelledby="ma${i}"><div>${t.empty ? `<p>${t.empty}</p>` : t.html}</div></div></div>`).join('')}</div>
  </section>
  <section style="margin-top:var(--gap-sec)" aria-labelledby="h-rel">
    <div class="row-head"><h2 id="h-rel">Sản phẩm liên quan</h2><a class="link" href="#" data-act="oos" data-n="Danh sách mỹ phẩm">Xem tất cả ${ic('cr', 's')}</a></div>
    <div class="grid3">${prodTile('serum', 'Tinh chất cấp ẩm', 420000)}${prodTile('skincare', 'Bộ dưỡng da', 650000)}${prodTile('cream', 'Kem dưỡng ẩm dịu nhẹ', 350000, true).replace('data-act="go" data-v="product"', 'data-act="oos" data-n="Kem dưỡng đêm"').replace('Kem dưỡng ẩm dịu nhẹ', 'Kem dưỡng đêm')}</div>
  </section>
</div>`;
  }
  function renderBuy() {
    const v = VARIANTS[S.vi];
    const st =
      v.st === 'in'
        ? '<span class="pill ok">' + ic('check', 's') + 'Còn hàng</span>'
        : '<span class="pill warn">' + ic('clock', 's') + 'Đặt trước</span>';
    $('#pv').innerHTML =
      `<div class="pr">${vnd(v.p)}</div><div class="status">${st}${v.st === 'pre' ? '<span class="muted" style="font-weight:400">Tiệm sẽ sớm bổ sung hàng.</span>' : ''}</div>`;
    $('#opts').innerHTML = VARIANTS.map(
      (o, i) =>
        `<button class="opt" role="radio" data-act="variant" data-i="${i}" aria-checked="${i === S.vi}" ${o.st === 'out' ? 'aria-disabled="true"' : ''} tabindex="${i === S.vi ? 0 : -1}"><b>${o.lab}</b><span>${o.st === 'out' ? 'Hết hàng' : vnd(o.p)}</span></button>`,
    ).join('');
    $('#facts').innerHTML =
      `<div><dt>Thương hiệu</dt><dd>Lucy Spa</dd></div><div><dt>Dung tích</dt><dd>${v.lab}</dd></div><div><dt>Mã sản phẩm</dt><dd>${v.code}</dd></div>`;
    $('#qty').value = S.qty;
    $('#qm').disabled = S.qty <= 1;
    $('#qp').disabled = S.qty >= 10;
  }
  function renderTab() {
    const t = TABS[S.tab];
    const tp = $('#tp');
    tp.setAttribute('aria-labelledby', 'tb' + S.tab);
    tp.innerHTML = t.empty
      ? `<div class="empty sm"><p>${t.empty}</p><p class="muted" style="font:var(--t-small)">Thông tin sẽ hiện ở đây khi tiệm cập nhật.</p></div>`
      : t.html;
    $$('.tab').forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === S.tab));
      b.tabIndex = i === S.tab ? 0 : -1;
    });
    placeBar();
  }
  function fixTabH() {
    const tp = $('#tp');
    if (!tp) return;
    tp.style.setProperty('--tp-h', '0px');
    let mx = 0;
    const keep = S.tab;
    TABS.forEach((t, i) => {
      S.tab = i;
      renderTabNoBar();
      mx = Math.max(mx, tp.offsetHeight);
    });
    S.tab = keep;
    renderTab();
    tp.style.setProperty('--tp-h', mx + 'px');
  }
  function renderTabNoBar() {
    const t = TABS[S.tab];
    const tp = $('#tp');
    tp.innerHTML = t.empty
      ? `<div class="empty sm"><p>${t.empty}</p><p class="muted" style="font:var(--t-small)">Thông tin sẽ hiện ở đây khi tiệm cập nhật.</p></div>`
      : t.html;
  }
  function placeBar() {
    const tl = $('#tablist');
    if (!tl) return;
    const a = $('.tab[aria-selected="true"]', tl),
      bar = $('.bar', tl);
    if (!a || !a.offsetWidth) return;
    bar.style.transform = `translateX(${a.offsetLeft}px)`;
    bar.style.width = a.offsetWidth + 'px';
  }

  function accountHTML() {
    const nav = (cur) =>
      ACCT_NAV.map(
        ([k, l, i]) =>
          `<a href="#" data-act="acct-nav" data-v="${k}" ${k === cur ? 'aria-current="page"' : ''}>${ic(i)}${l}</a>`,
      ).join('');
    return `<div class="wrap"><div class="acct">
  <nav class="card sbar" aria-label="Tài khoản">${nav('overview')}<hr><a href="#" class="out" data-act="oos" data-n="Đăng xuất">${ic('out')}Đăng xuất</a></nav>
  <div class="dash">
    <div class="apick"><label class="sr" for="apick">Mục tài khoản</label><select class="inp" id="apick" data-act="apick">${ACCT_NAV.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
    ${chipRail(
      'rail-a',
      'Mục tài khoản',
      ACCT_NAV.map(([k, l]) => [k, l]),
      'overview',
      'acct-nav',
    )
      .replace('class="chips"', 'class="chips atabs"')
      .replace('aria-pressed="true"', 'aria-current="page"')
      .replace(/ aria-pressed="false"/g, '')}
    <div class="dash-head rise" style="--i:0"><span class="eyebrow">Chào bạn</span><h1>Tổng quan tài khoản</h1><p class="lead">Cùng Lucy Spa chăm sóc bản thân mỗi ngày.</p></div>
    <div class="g2 rise" style="--i:1">
      <section class="card cardp" aria-labelledby="h-bk"><header><h2 id="h-bk">${ic('cal')}Lịch hẹn sắp tới</h2><a class="link" href="#" data-act="oos" data-n="Lịch hẹn">Xem tất cả</a></header>
        <div class="bk"><div class="ph">${pic('facial', '168px', { alt: '' })}</div>
          <div><h3 style="font:500 17px/24px var(--f)">Chăm sóc da cơ bản</h3>
            <ul class="info-l"><li>${ic('cal', 's')}<span>Thứ Bảy, 16/08/2025</span></li><li>${ic('clock', 's')}<span>10:00 – 11:00</span></li><li>${ic('pin', 's')}<span>Lucy Spa, Đà Nẵng</span></li></ul>
            <div class="acts"><button class="btn sm sheen" data-act="oos" data-n="Chi tiết lịch hẹn">Xem chi tiết</button><button class="btn ghost sm sheen" data-act="oos" data-n="Đổi lịch hẹn">Đổi lịch hẹn</button></div></div></div></section>
      <section class="card cardp" aria-labelledby="h-pt"><header><h2 id="h-pt">${ic('gift')}Điểm thưởng</h2><a class="link" href="#" data-act="oos" data-n="Điểm thưởng">Chi tiết</a></header>
        <div class="wallets"><div class="wallet"><span class="k">Ví Lucy Spa</span><span class="v">1.250<small>điểm</small></span></div><div class="wallet"><span class="k">Ví Lucy Beauty</span><span class="v">380<small>điểm</small></span></div></div></section>
    </div>
    <div class="g2 rise" style="--i:2">
      <section class="card cardp" aria-labelledby="h-iv"><header><h2 id="h-iv">${ic('doc')}Hóa đơn gần đây</h2><a class="link" href="#" data-act="oos" data-n="Hóa đơn">Xem tất cả</a></header>
        <div class="inv-d"><table class="tbl"><thead><tr><th scope="col">Nội dung</th><th scope="col">Ngày</th><th scope="col" class="r">Tổng tiền</th><th scope="col">Trạng thái</th></tr></thead><tbody>${INVOICES.map((v) => `<tr><td><div class="t1">${v.n}</div><div class="t2">${v.c}</div></td><td class="num">${v.d}</td><td class="r">${vnd(v.p)}</td><td><span class="pill ok">${ic('check', 's')}Đã thanh toán</span></td></tr>`).join('')}</tbody></table></div>
        <ul class="inv-m">${INVOICES.map((v) => `<li><span class="a">${v.n}</span><span class="b">${vnd(v.p)}</span><span class="c">${v.c} · ${v.d}</span><span style="justify-self:end"><span class="pill ok">${ic('check', 's')}Đã thanh toán</span></span></li>`).join('')}</ul></section>
      <section class="card cardp" aria-labelledby="h-nt" id="notifs"><header><h2 id="h-nt">${ic('bell')}Thông báo</h2><button class="link" data-act="readall" id="readall">Đánh dấu đã đọc</button></header>
        <ul class="feed" id="feed"></ul><p class="muted" id="feed-end" style="font:var(--t-small)" hidden>Bạn đã đọc hết thông báo.</p></section>
    </div>
  </div></div></div>`;
  }
  function renderFeed() {
    $('#feed').innerHTML = NOTIFS.slice(0, 3)
      .map(
        (n, i) =>
          `<li class="${n.read ? 'read' : ''}"><button data-act="notif" data-i="${i}"><span class="dot" aria-hidden="true"></span><span class="t">${n.read ? '' : '<span class="sr">Chưa đọc: </span>'}${n.t}</span><span class="s">${n.s}</span><time>${n.d}</time></button></li>`,
      )
      .join('');
    const u = unread();
    $('#readall').disabled = !u;
    $('#readall').style.opacity = u ? '' : '.45';
    $('#feed-end').hidden = !!u;
  }

  /* ---------- chip: vạch trượt ---------- */
  function placeRail(rail) {
    if (!rail || !rail.offsetWidth) return;
    const ind = $('.ind', rail),
      a = $('[aria-pressed="true"],[aria-current="page"],[aria-current="true"]', rail);
    if (!ind || !a) return;
    const first = !rail.classList.contains('ready');
    if (first) ind.style.transition = 'none';
    ind.style.transform = `translate(${a.offsetLeft}px, ${a.offsetTop}px)`;
    ind.style.width = a.offsetWidth + 'px';
    ind.style.height = a.offsetHeight + 'px';
    if (first) {
      void ind.offsetWidth;
      rail.classList.add('ready');
      requestAnimationFrame(() => {
        ind.style.transition = '';
      });
    }
  }
  const placeAll = () => {
    $$('.chips[id]', sh).forEach(placeRail);
    placeBar();
  };

  /* ---------- điều hướng, kết xuất ---------- */
  function render(initial) {
    const m = $('#main');
    const html = {
      home: homeHTML,
      services: servicesHTML,
      product: productHTML,
      account: accountHTML,
    }[S.page]();
    m.innerHTML = html;
    m.classList.remove('pgin');
    void m.offsetWidth;
    if (!initial) m.classList.add('pgin');
    if (S.page === 'services') {
      $('#res').innerHTML = groupsHTML();
    }
    if (S.page === 'product') {
      renderBuy();
      renderTab();
    }
    if (S.page === 'account') {
      renderFeed();
    }
    syncShell();
    requestAnimationFrame(() => {
      placeAll();
      if (S.page === 'product') fixTabH();
    });
    ((document.fonts && document.fonts.ready) || Promise.resolve()).then(() => {
      placeAll();
      if (S.page === 'product') fixTabH();
    });
  }
  function go(p, o = {}) {
    S.page = p;
    closeMenu();
    render(o.initial);
    stage.scrollTop = 0;
    if (!o.initial && !o.keepFocus) $('#main').focus({ preventScroll: true });
    if (p === 'product' && !S.noteSeen && o.from) {
      S.noteSeen = true;
      toast('Bản xem chỉ có trang chi tiết mỹ phẩm. Danh sách mỹ phẩm nằm ngoài bốn trang.');
    }
  }

  function updateGroups() {
    const res = $('#res');
    if (!res) return;
    const apply = () => {
      res.innerHTML = groupsHTML();
      requestAnimationFrame(() => {
        res.style.minHeight = '0px';
      });
    };
    if (motionOff()) {
      apply();
      return;
    }
    res.style.minHeight = res.offsetHeight + 'px';
    res.classList.add('fade');
    later(
      'res',
      () => {
        apply();
        res.classList.remove('fade');
      },
      130,
    );
  }
  function setGal(i) {
    S.gal = (i + CROPS.length) % CROPS.length;
    const c = CROPS[S.gal],
      im = $('#main-img');
    im.style.transform = `scale(${c.s})`;
    im.style.transformOrigin = `${c.x}% ${c.y}%`;
    $$('.thumbs [data-act="gal"]').forEach((b, k) =>
      b.setAttribute('aria-current', String(k === S.gal)),
    );
    const lb = $('#lb-ph .crop img');
    if (lb) {
      lb.style.transform = im.style.transform;
      lb.style.transformOrigin = im.style.transformOrigin;
      $('#lb-cap').textContent = `${c.cap}, ảnh ${S.gal + 1}/${CROPS.length}`;
    }
  }
  function openBook(name, p) {
    $('#dlg-book-p').textContent =
      (name ? `Bạn chọn: ${name}${p ? ` (${vnd(+p)})` : ''}. ` : '') +
      'Đây là bản xem thiết kế. Bước chọn ngày và giờ nằm ngoài bốn trang của phương án này, và bản xem không tạo lịch thật.';
    const d = $('#dlg-book');
    if (!d.open) d.showModal();
  }
  function openLb() {
    const c = CROPS[S.gal];
    $('#lb-ph').innerHTML =
      `<div class="crop">${pic('cream', '960px', { eager: 1, alt: 'Ảnh minh họa phóng to: hũ kem dưỡng ẩm', attrs: `style="transform:scale(${c.s});transform-origin:${c.x}% ${c.y}%"` })}</div>`;
    $('#lb-cap').textContent = `${c.cap}, ảnh ${S.gal + 1}/${CROPS.length}`;
    const d = $('#dlg-lb');
    if (!d.open) d.showModal();
  }
  function closeMenu(focus) {
    const m = $('#acct-menu'),
      b = $('#acct-btn');
    if (!m || !m.classList.contains('open')) return;
    m.classList.remove('open');
    b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus();
  }
  function swapImg(ph, name) {
    const base = $('img:not(.top)', ph),
      top = $('img.top', ph);
    if (!base || !top) return;
    const setSrc = (im, n) => {
      im.dataset.n = n;
      im.src = `${IMG}${n}-1200.webp`;
      im.removeAttribute('srcset');
    };
    const on = top.classList.contains('on');
    const cur = on ? top.dataset.n : base.dataset.n;
    if (cur === name) return;
    const reset = () => {
      top.classList.add('nt');
      top.classList.remove('on');
      void top.offsetWidth;
      top.classList.remove('nt');
    };
    if (motionOff()) {
      setSrc(base, name);
      reset();
      return;
    }
    if (on) {
      setSrc(base, top.dataset.n);
      reset();
    }
    setSrc(top, name);
    const show = () => top.classList.add('on');
    (top.decode ? top.decode().catch(() => {}) : Promise.resolve()).then(show);
    later(
      'sw' + ph.parentElement.id,
      () => {
        setSrc(base, name);
        reset();
      },
      420,
    );
  }

  /* ---------- sự kiện ---------- */
  const A = {
    skip: () => $('#main').focus(),
    go: (el) => {
      const v = el.dataset.v;
      go(v, { from: el.dataset.list !== undefined });
      if (el.dataset.focus) {
        const t = $('#' + el.dataset.focus);
        if (t) t.scrollIntoView({ block: 'center' });
      }
    },
    oos: (el) => toast(`${el.dataset.n}: nằm ngoài bốn trang của bản xem.`),
    vpage: (el) => go(el.dataset.v, { keepFocus: true }),
    vw: (el) => setW(el.dataset.v),
    vfx: (el) => {
      const off = !vw.classList.contains('fx-off');
      vw.classList.toggle('fx-off', off);
      el.setAttribute('aria-pressed', String(off));
    },
    lang: (el) => {
      if (el.dataset.v === 'en') toast('Bản xem chỉ có tiếng Việt.');
    },
    cart: () =>
      toast(
        S.cart
          ? `Giỏ có ${S.cart} sản phẩm. Trang giỏ hàng nằm ngoài bốn trang của bản xem.`
          : 'Giỏ hàng đang trống.',
      ),
    ann: (el) => {
      S.ann = (S.ann + +el.dataset.d + ANNS.length) % ANNS.length;
      $('#ann-t').textContent = ANNS[S.ann];
    },
    book: (el) => openBook(el.dataset.n, el.dataset.p),
    'dlg-close': (el) => el.closest('dialog').close(),
    menu: (el) => {
      const m = $('#acct-menu');
      const open = !m.classList.contains('open');
      m.classList.toggle('open', open);
      el.setAttribute('aria-expanded', String(open));
      if (open) {
        void m.offsetWidth;
        requestAnimationFrame(() => $('[role=menuitem]', m).focus());
      }
    },
    'svc-group': (el) => {
      S.group = el.dataset.g;
      S.q = '';
      go('services');
    },
    'svc-chip': (el) => {
      S.group = el.dataset.v;
      $$('#rail-s .chip').forEach((b) =>
        b.setAttribute('aria-pressed', String(b.dataset.v === S.group)),
      );
      placeRail($('#rail-s'));
      updateGroups();
    },
    'svc-clear': () => {
      S.q = '';
      $('#q').value = '';
      updateGroups();
      $('#q').focus();
    },
    faq: (el) => {
      const i = +el.dataset.i;
      S.acc = S.acc === i ? -1 : i;
      $$('#faq .acc-btn').forEach((b, k) => b.setAttribute('aria-expanded', String(k === S.acc)));
    },
    macc: (el) => {
      const i = +el.dataset.i,
        open = el.getAttribute('aria-expanded') === 'true';
      $$('.tabs-m .acc-btn').forEach((b, k) =>
        b.setAttribute('aria-expanded', String(k === i && !open)),
      );
    },
    gal: (el) => setGal(+el.dataset.i),
    lb: () => openLb(),
    'lb-prev': () => setGal(S.gal - 1),
    'lb-next': () => setGal(S.gal + 1),
    variant: (el) => {
      const i = +el.dataset.i;
      if (VARIANTS[i].st === 'out') {
        toast('Dung tích 100 ml đã hết hàng.');
        return;
      }
      S.vi = i;
      S.added = false;
      renderBuy();
      resetAdd();
    },
    qty: (el) => setQty(S.qty + +el.dataset.d),
    add: () => addToCart(),
    tab: (el) => {
      S.tab = +el.dataset.i;
      renderTab();
    },
    'acct-nav': (el) => {
      if (el.dataset.v !== 'overview')
        toast(`${el.textContent.trim()}: nằm ngoài bốn trang của bản xem.`);
    },
    readall: () => {
      NOTIFS.forEach((n) => (n.read = true));
      renderFeed();
      syncShell();
      toast('Đã đánh dấu tất cả thông báo là đã đọc.');
    },
    notif: (el) => {
      const n = NOTIFS[+el.dataset.i];
      n.read = true;
      renderFeed();
      syncShell();
    },
  };
  function setQty(v) {
    S.qty = Math.min(10, Math.max(1, Math.round(+v) || 1));
    $('#qty').value = S.qty;
    $('#qm').disabled = S.qty <= 1;
    $('#qp').disabled = S.qty >= 10;
  }
  function resetAdd() {
    const b = $('#add');
    if (!b) return;
    clearTimeout(T.add);
    b.innerHTML = `${ic('bag', 's')}<span>Thêm vào giỏ</span>`;
  }
  function addToCart() {
    const v = VARIANTS[S.vi];
    S.cart += S.qty;
    syncShell();
    const b = $('#add');
    b.innerHTML = `${ic('check', 's')}<span>Đã thêm vào giỏ</span>`;
    later('add', resetAdd, 1600);
    toast(
      `Đã thêm ${S.qty} × Kem dưỡng ẩm dịu nhẹ (${v.lab}) vào giỏ. Chỉ mô phỏng, chưa tạo đơn.`,
    );
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || !vw.contains(el)) {
      if (!e.target.closest('.pop')) closeMenu();
      return;
    }
    if (el.tagName === 'A') e.preventDefault();
    const fn = A[el.dataset.act];
    if (!fn) return;
    if (el.classList.contains('sheen')) {
      el.classList.remove('is-sheen');
      void el.offsetWidth;
      el.classList.add('is-sheen');
      later('sh' + (el.id || el.dataset.act), () => el.classList.remove('is-sheen'), 800);
    }
    if (!el.closest('.menu') && !el.closest('.pop')) closeMenu();
    if (el.closest('.menu')) closeMenu(false);
    fn(el);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu(true);
    const dlg = e.target.closest && e.target.closest('#dlg-lb');
    if (dlg || $('#dlg-lb').open) {
      if (e.key === 'ArrowLeft') setGal(S.gal - 1);
      if (e.key === 'ArrowRight') setGal(S.gal + 1);
    }
    const rg = e.target.closest && e.target.closest('#opts');
    if (rg && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      let i = S.vi;
      for (let k = 0; k < VARIANTS.length; k++) {
        i = (i + d + VARIANTS.length) % VARIANTS.length;
        if (VARIANTS[i].st !== 'out') break;
      }
      S.vi = i;
      renderBuy();
      resetAdd();
      $('#opts [aria-checked="true"]').focus();
    }
    const tl = e.target.closest && e.target.closest('#tablist');
    if (tl && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      S.tab =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? TABS.length - 1
            : (S.tab + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
      renderTab();
      $('.tab[aria-selected="true"]').focus();
    }
  });
  document.addEventListener('focusout', (e) => {
    const p = e.target.closest && e.target.closest('.pop');
    if (p && !p.contains(e.relatedTarget)) closeMenu();
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'q') {
      S.q = e.target.value;
      updateGroups();
    }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'qty') setQty(e.target.value);
    if (e.target.id === 'apick') {
      if (e.target.value !== 'overview')
        toast(`${e.target.selectedOptions[0].textContent}: nằm ngoài bốn trang của bản xem.`);
      e.target.value = 'overview';
    }
  });
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.sheen');
    if (b && e.pointerType !== 'mouse') {
      b.classList.remove('is-sheen');
      void b.offsetWidth;
      b.classList.add('is-sheen');
    }
  });
  const hov = (e) => {
    const c = e.target.closest && e.target.closest('.pn .chip[data-img]');
    if (c) swapImg($('.ph', c.closest('.pn')), c.dataset.img);
  };
  document.addEventListener('mouseover', hov);
  document.addEventListener('focusin', hov);

  /* ---------- độ rộng khung xem ---------- */
  function setW(v) {
    S.w = v;
    if (v === 'auto') {
      dev.style.setProperty('--w', '100%');
      zoomer.style.zoom = '';
    } else {
      dev.style.setProperty('--w', v + 'px');
      const avail = stage.clientWidth - 2;
      zoomer.style.zoom = String(Math.min(1, avail / +v));
    }
    $$('[data-act="vw"]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.v === S.w)),
    );
    requestAnimationFrame(() => {
      placeAll();
      if (S.page === 'product') fixTabH();
    });
  }
  function fitStage() {
    if (document.documentElement.classList.contains('shot')) {
      stage.style.height = '';
      return;
    }
    const h = Math.max(420, window.innerHeight - stage.getBoundingClientRect().top - 12);
    stage.style.height = h + 'px';
  }
  let rzT;
  const onResize = () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      fitStage();
      if (S.w !== 'auto') setW(S.w);
      else placeAll();
    }, 80);
  };
  window.addEventListener('resize', onResize);
  new ResizeObserver(() => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      placeAll();
    }, 60);
  }).observe(dev);

  /* ---------- khởi động ---------- */
  sh.innerHTML = shellHTML();
  $('[data-act="lb-prev"]').innerHTML = ic('cl');
  $('[data-act="lb-next"]').innerHTML = ic('cr');
  $('[data-act="dlg-close"][aria-label]').innerHTML = ic('x');
  go('home', { initial: true });
  fitStage();
  setW('auto');
  window.__lucy = { go, setW, S };
})();
