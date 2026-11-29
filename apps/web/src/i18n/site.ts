import type { ProductPriceRange } from '../lib/public-products-core';
import type { Locale } from './locales';

// Text of the shared site chrome and the public pages (home, services): header, menu, tab bar, footer, sections.
// Brand facts (tagline, address, hotline, hours) and the catalogue come from the API, never from here.
export interface SiteText {
  nav: {
    menu: string;
    phone: string;
    home: string;
    services: string;
    /** The cosmetics catalog (Phase 6 P6-6). */
    products: string;
    book: string;
    bookings: string;
    invoices: string;
    account: string;
    /** The booking tab of the phone bar (the one booking call to action). */
    bookNow: string;
    /** The contact page (footer link). */
    contact: string;
  };
  /** The accessible name of the breadcrumb of a detail page. */
  breadcrumb: string;
  /** The account menu in the header: sign-in and registration, or the account page, rewards and sign-out. */
  member: {
    signIn: string;
    register: string;
    signOut: string;
    /** The account overview page. */
    account: string;
    /** Phase 5 P5-10: points, combos, referrals and gifts. */
    rewards: string;
  };
  /** A page that does not exist and a page that failed: the site chrome stays, the way on is clear. */
  errors: {
    notFoundTitle: string;
    notFoundBody: string;
    home: string;
    errorTitle: string;
    errorBody: string;
    retry: string;
    /** 404: the second way on (the services), and the small status code above the title. */
    viewServices: string;
    /** The error page's "what you can try" list (a phone). */
    tryTitle: string;
    tryNetwork: string;
    tryReload: string;
    tryHome: string;
    /** A pre-order ticket link that is wrong or revoked (the same words as the ticket page, here so the 404 needs no shop dictionary). */
    ticketTitle: string;
    ticketBody: string;
  };
  header: {
    brand: string;
    language: string;
    /** The two languages' own names in the phone menu's language switch (each in its own language: they do not change with the page's language). */
    languageVi: string;
    languageEn: string;
    /** The hamburger's name and the panel's, and the panel's close button. */
    menu: string;
    menuClose: string;
    switchLanguage: string;
    account: string;
    /** Signed out, the account control is one link to the sign-in page (C47), whose switch also offers registration. */
    signInOrRegister: string;
    bookNow: string;
    /** The hero's one centred call to action on the home and the services page (Owner, 2026-11-02, fifteenth message): "Đặt lịch ngay" / "Book now"; every other booking label keeps `bookNow`. */
    heroBookNow: string;
    /** The notification bell and its panel (the list's own wording is in the notifications dictionary). */
    bell: {
      /** The bell button and the panel's name. */
      label: string;
      /** With {count}: the button's name when something is unread. */
      unread: string;
      /** The link to the full notifications page. */
      viewAll: string;
    };
    /** The announcement bar above the header (Owner 2026-10-21): the messages written in the Website admin, one at a time. */
    announcement: {
      /** The bar's accessible name. */
      label: string;
      pause: string;
      play: string;
      next: string;
      previous: string;
    };
  };
  /** Information pages the Owner writes (policies, terms): the table of contents, and the page that is not there. */
  /** `updated` with {date}: the sentence under a page title when the page has no description of its own. */
  infoPage: {
    toc: string;
    notFoundTitle: string;
    newTab: string;
    updated: string;
    /** Said above a page that is written in the other language than the visitor's (Owner, 2026-10-31: an English visitor is never shown Vietnamese as if it were English); the tabs and path of that page are in that language too. */
    otherLanguage: string;
  };
  /** The contact page: the map, the address, the hours and the ways to reach the spa. */
  contactPage: {
    title: string;
    lead: string;
    mapTitle: string;
    address: string;
    hotline: string;
    hours: string;
    /** The short status over the map's foot when the frame has not loaded (Owner, 2026-11-01: no button or link comes with it). */
    mapFailed: string;
    loadError: string;
  };
  /** The floating contact button (Owner request 2026-10-06): the button, its group and the three ways to reach the spa. */
  contactFab: {
    open: string;
    close: string;
    group: string;
    zalo: string;
    messenger: string;
    call: string;
    /** The "Chat với Lucy" item (Claude integration Wave B). */
    chat: string;
  };
  /**
   * The website chat panel and its callback form (Claude integration Wave B, design 6.3). The notice at the top is PROVISIONAL wording
   * (the Owner's lawyer item, design 9.3): it says the assistant is automatic, that staff do not read the chat and not to type a phone
   * number or health details.
   */
  chat: {
    title: string;
    close: string;
    notice: string;
    greeting: string;
    messageLabel: string;
    messagePlaceholder: string;
    send: string;
    typing: string;
    you: string;
    assistant: string;
    bookSlot: string;
    leaveNumber: string;
    wait: string;
    fallbackDown: string;
    fallbackCap: string;
    form: {
      title: string;
      phone: string;
      phoneExample: string;
      phoneError: string;
      name: string;
      note: string;
      consent: string;
      consentError: string;
      submit: string;
      submitting: string;
      back: string;
      sendError: string;
      sentTitle: string;
      sentBody: string;
      sentClose: string;
      /** Closing the panel with a number typed asks first (C60, H13). */
      discardTitle: string;
      discardBody: string;
      discardConfirm: string;
      discardKeep: string;
    };
  };
  /** The banner that closes the HOME page only (Owner, 2026-11-01): a heading and two links, to the cosmetics list and to the services list. */
  exploreBanner: {
    title: string;
    cosmetics: string;
    services: string;
  };
  /** The banner that closes the cosmetics list (Owner, 2026-11-01, second message): its own picture, a heading, one line and ONE link to the contact page. Never the home banner's words or buttons. */
  cosmeticsBanner: {
    title: string;
    lead: string;
    cta: string;
  };
  footer: {
    /** The three footer groups of the PNG: the service groups, the cosmetics categories, and contact plus the policy pages. */
    services: string;
    products: string;
    info: string;
    /** The name of the policy page's list of tabs (the footer's "Chính sách" drop-down is gone, 2026-10-31). */
    policies: string;
    /** The name of the legal links' navigation on the sign-in and registration forms (the footer's own legal row is gone, 2026-10-31). */
    legal: string;
    /** The footer's two legal links name the pages by their role, so they read the same whatever the pages are titled. */
    legalTerms: string;
    legalPrivacy: string;
    contact: string;
    /** With {year}. */
    rights: string;
    /** The group name of the row of social icons. */
    social: string;
    /** With {name}: the accessible name of a link that opens another site in a new tab ("Facebook (mở trong tab mới)"). */
    newTab: string;
    /** The official wording of each store badge, for the accessible name of its link (before the new-tab note). */
    googlePlay: string;
    appStore: string;
    /** The brand names of the networks the social icons link to. */
    networks: {
      facebook: string;
      zalo: string;
      tiktok: string;
      instagram: string;
      youtube: string;
      messenger: string;
    };
  };
  home: {
    /** The account section at the foot of the page (Owner, 2026-10-30): a title and four accordion rows (what a member can do, and the support row with its link). */
    perks: {
      title: string;
      items: readonly { title: string; text: string }[];
      help: { title: string; text: string; link: string };
    };
    /** The hero heading while the shop has no tagline (C41: the brand name is not a page title). */
    fallbackTitle: string;
    /** The product, in one factual sentence under the tagline. */
    lead: string;
    bookNow: string;
    viewServices: string;
    factsLabel: string;
    brandLink: string;
    groupsTitle: string;
    groupsLead: string;
    viewAll: string;
    /** With {group}. */
    viewAllOf: string;
    hotline: string;
    closed: string;
    /** With {section}. */
    loadError: string;
    reload: string;
    sectionServices: string;
    noServices: string;
    /** The caption of a fact in the trust band (the hotline's is `hotline`). */
    factAddress: string;
    /** The link under the top services. */
    viewAllServices: string;
    /** The product row: its heading (the Owner's "Nổi bật" flag, never a sales claim), its link, and its two arrow buttons. */
    productsTitle: string;
    viewAllProducts: string;
    rowPrevious: string;
    rowNext: string;
    /** The two round buttons of a row of chips or of category tiles (it scrolls sideways). */
    scrollPrevious: string;
    scrollNext: string;
    /** The category grid: the heading, its sentence and the names of its two groups. */
    categoriesTitle: string;
    categoriesLead: string;
    categoryServices: string;
    categoryProducts: string;
    /** The address fact's link to the map (opens in a new tab). */
    directions: string;
    /** The two hero panels (DESIGN.md 18.2): each has its own heading, one line under it and its one link; the carousel inside has a region name. */
    heroServicesTitle: string;
    heroServicesLead: string;
    heroServicesRegion: string;
    heroProductsTitle: string;
    heroProductsLead: string;
    heroProductsCta: string;
    heroProductsRegion: string;
    /** The controls of a card's pictures (Owner, 2026-10-26, third round: previous and next only, no dots and no pause button; the pictures also rotate by themselves): previous, next, and the polite announcement after a change by hand ("{label}" is the group or category of that picture). */
    heroPrevious: string;
    heroNext: string;
    heroPosition: string;
    rowServicesTitle: string;
    rowProductsTitle: string;
    /** The pair's two discovery lists under the heroes (the group tiles and the category tiles). */
    discoverServicesTitle: string;
    discoverServicesTitleNarrow: string;
    discoverServicesLead: string;
    discoverProductsTitle: string;
    discoverProductsTitleNarrow: string;
    discoverProductsLead: string;
  };
  services: {
    title: string;
    lead: string;
    groupsLabel: string;
    all: string;
    book: string;
    /** Time estimate label. */
    estimate: string;
    /** The number of services of a group or of the whole list, `{count}`; `countOne` is the singular. */
    count: string;
    countOne: string;
    /** The quiet link of a menu row to the service's own page (its accessible name adds the service). */
    details: string;
    price: string;
    /** The heading of the empty list (the sentence is `empty`). */
    emptyTitle: string;
    empty: string;
    detailLead: string;
    /** The button back to the list, under the service. */
    back: string;
    /** The "← Back" button above the page title (same as on the account pages). */
    backLabel: string;
    related: string;
    /** The optional bands of a service page (the Owner writes them in the service form; an empty one is not drawn). */
    included: string;
    steps: string;
    faq: string;
    /** The search field above the list, its clear button, and the line shown when nothing matches (with {query}). */
    searchLabel: string;
    /** An example of what to type, ending with "…" (never the label repeated). */
    searchPlaceholder: string;
    /** The placeholder of the list's search box (the demo's words); the example above stays its hint. */
    searchField: string;
    searchClear: string;
    /** The heading of the empty search result (the sentence is `noMatch`). */
    noMatchTitle: string;
    noMatch: string;
    perNailNote: string;
    priceNote: string;
    notFoundTitle: string;
    notFoundBody: string;
    /** The booking band at the bottom of a service page: its heading and one sentence (the page's phone bar uses `bookBar` as its name). */
    ctaTitle: string;
    ctaLead: string;
    bookBar: string;
    /** The page's one h1 (02-services PNG); `title` stays the short name used by the page title and the metadata. */
    heading: string;
    /** The sentence under the h1 of the list (the PNG's); `lead` stays the metadata description. */
    intro: string;
    /** The small label over the h1 (built from the Owner's demo, 2026-10-23; the sentences are listed for the Owner as content, not approved). */
    eyebrow: string;
    /** The link under a FAQ answer that quotes a policy page. */
    faqPolicyLink: string;
    /** The three column heads of a group's price table (a desktop table, aria-hidden: each cell names itself for a reader). */
    colName: string;
    colTime: string;
    colPrice: string;
    /** The service page (03-service-detail PNG): the heading of the Owner's description, the two facts and the link to the group's list. */
    infoTitle: string;
    durationLabel: string;
    priceLabel: string;
    viewAll: string;
  };
  /** The public cosmetics catalog (Phase 6 P6-6). Hero and commitment words are the Owner's, from the admin, never from here. */
  products: {
    title: string;
    lead: string;
    sectionTitle: string;
    searchLabel: string;
    searchClear: string;
    sortLabel: string;
    sorts: { featured: string; newest: string; price_asc: string; price_desc: string };
    /** Opens the filter sheet (more input): ends with "…" (C39). */
    filterButton: string;
    /** The same with the number of active filters, `{count}`. */
    filterButtonCount: string;
    filterTitle: string;
    filterDone: string;
    filterReset: string;
    /** The panel of a filter: back to "nothing chosen" (the approved filter demo's "Đặt lại"). */
    pickerReset: string;
    /** The chips under the filters: the group's name and a chip's removal ("{name}", "{value}"). */
    activeFilters: string;
    removeFilter: string;
    categories: string;
    allCategories: string;
    brands: string;
    allBrands: string;
    /** The price ranges of the sidebar (and a phone's select): the title, the "no choice" word and one label per range. */
    priceTitle: string;
    allPrices: string;
    /** When the whole catalog is not there (C23): what is unavailable, the price range chosen but not applied, and the way out. */
    limitedNotice: string;
    limitedPrice: string;
    limitedPriceTitle: string;
    limitedPriceText: string;
    clearPrice: string;
    retry: string;
    priceRanges: Record<ProductPriceRange, string>;
    /** The accessible name of the second chip row (the sub-categories of the chosen category). */
    subCategories: string;
    badgeNew: string;
    /** "Tiết kiệm {amount}": the saving of a sale price, a small line under it. */
    saleSave: string;
    /** "Còn {days} ngày {time}" / "Còn {time}": the countdown of a sale that has an end date. */
    saleLeftDays: string;
    saleLeft: string;
    /** The availability line of an in-stock variant on the product page (an icon and the words; a quantity is never shown). */
    inStock: string;
    outOfStock: string;
    /** With {days}: "Đặt trước, dự kiến 3–5 ngày". */
    preOrder: string;
    /** The headings of the two empty states (nothing published; nothing matches the filters). */
    emptyTitle: string;
    noMatchTitle: string;
    empty: string;
    /** The button under the empty message: where to look meanwhile (the services). */
    emptyAction: string;
    noMatch: string;
    /** An example of what to type, ending with "…". */
    searchPlaceholder: string;
    pager: {
      nav: string;
      first: string;
      previous: string;
      next: string;
      last: string;
      pageNumber: string;
      summary: string;
      /** The accessible name of the page-size select, and its options with {size}. */
      pageSize: string;
      pageSizeOption: string;
    };
    backLabel: string;
    back: string;
    detailLead: string;
    gallery: string;
    /** With {n}: the thumbnail that shows picture n. */
    pictureN: string;
    galleryPrevious: string;
    galleryNext: string;
    /** The enlarge button over a real picture and the name of the large view's close button (v2, DESIGN.md 18.0.3). */
    galleryZoom: string;
    galleryClose: string;
    variants: string;
    descriptionTitle: string;
    /** The fixed headings of the four description sections (Claude integration); the text under each comes from the product. */
    sections: { benefits: string; ingredients: string; usage: string; suitableFor: string };
    related: string;
    /** The related row's heading on a sold-out product, where it is the next step. */
    similar: string;
    notFoundTitle: string;
    notFoundBody: string;
    /** The number of products the filters match, `{count}` (04-products PNG pair); `countOne` is the singular. */
    count: string;
    countOne: string;
    /** The sidebar's search block heading (a desktop) and the name of the whole filter column. */
    searchTitle: string;
    /** The product page's labels over the price and over the availability line, the tab list's name and the link to the whole list. */
    priceLabel: string;
    availabilityLabel: string;
    /** The product page's list of facts under the buy row: the row label of the product code (the brand and the variant reuse `brands` and `variants`). */
    productCode: string;
    infoLabel: string;
    viewAll: string;
    store: {
      title: string;
      body: string;
      address: string;
      hotline: string;
      directions: string;
      call: string;
    };
  };
}

const text = {
  vi: {
    breadcrumb: 'Đường dẫn',
    nav: {
      menu: 'Menu chính',
      phone: 'Menu điện thoại',
      home: 'Trang chủ',
      services: 'Dịch vụ',
      products: 'Mỹ phẩm',
      book: 'Đặt lịch',
      bookings: 'Lịch hẹn',
      invoices: 'Hóa đơn',
      account: 'Tài khoản',
      bookNow: 'Đặt lịch',
      contact: 'Liên hệ',
    },
    member: {
      signIn: 'Đăng nhập',
      register: 'Đăng ký',
      signOut: 'Đăng xuất',
      account: 'Tài khoản của tôi',
      rewards: 'Điểm thưởng',
    },
    errors: {
      notFoundTitle: 'Không tìm thấy trang này',
      notFoundBody: 'Địa chỉ có thể đã gõ sai hoặc trang không còn nữa.',
      home: 'Về trang chủ',
      errorTitle: 'Trang chưa tải được',
      errorBody:
        'Có trục trặc khi mở trang này, bạn thử tải lại sau ít phút hoặc gọi hotline của tiệm.',
      retry: 'Tải lại',
      viewServices: 'Xem dịch vụ',
      tryTitle: 'Bạn có thể thử',
      tryNetwork: 'Kiểm tra kết nối mạng',
      tryReload: 'Thử tải lại trang',
      tryHome: 'Quay về trang chủ',
      ticketTitle: 'Không tìm thấy phiếu',
      ticketBody:
        'Liên kết này không đúng, đã bị thu hồi hoặc đã hết hạn. Hãy hỏi cửa hàng để nhận liên kết mới.',
    },
    header: {
      brand: 'Lucy Spa, về trang chủ',
      language: 'Ngôn ngữ',
      languageVi: 'Tiếng Việt',
      languageEn: 'English',
      menu: 'Menu',
      menuClose: 'Đóng menu',
      switchLanguage: 'English',
      account: 'Tài khoản của tôi',
      signInOrRegister: 'Đăng nhập hoặc đăng ký',
      bookNow: 'Đặt lịch',
      heroBookNow: 'Đặt lịch ngay',
      bell: { label: 'Thông báo', unread: '{count} chưa đọc', viewAll: 'Xem tất cả' },
      announcement: {
        label: 'Thông báo của cửa hàng',
        pause: 'Tạm dừng chuyển tin',
        play: 'Tiếp tục chuyển tin',
        next: 'Tin tiếp theo',
        previous: 'Tin trước',
      },
    },
    infoPage: {
      toc: 'Trong trang này',
      notFoundTitle: 'Không tìm thấy trang này',
      newTab: 'mở trong tab mới',
      updated: 'Cập nhật ngày {date}.',
      otherLanguage: 'Trang này chưa có bản tiếng Việt nên được hiển thị bằng tiếng Anh.',
    },
    contactPage: {
      title: 'Liên hệ',
      lead: 'Địa chỉ, giờ mở cửa và các cách liên hệ với Lucy Spa.',
      mapTitle: 'Bản đồ đường đến Lucy Spa',
      address: 'Địa chỉ',
      hotline: 'Điện thoại',
      hours: 'Giờ mở cửa',
      mapFailed: 'Bản đồ chưa tải được.',
      loadError: 'Chưa đọc được thông tin liên hệ. Vui lòng tải lại trang.',
    },
    contactFab: {
      open: 'Liên hệ',
      close: 'Đóng các cách liên hệ',
      group: 'Liên hệ Lucy Spa',
      zalo: 'Nhắn Zalo',
      messenger: 'Nhắn Messenger',
      call: 'Gọi Lucy Spa',
      chat: 'Chat với Lucy…',
    },
    chat: {
      title: 'Chat với Lucy',
      close: 'Đóng khung chat',
      notice:
        'Đây là trợ lý tự động, nhân viên không đọc cuộc trò chuyện này. Bạn đừng nhập số điện thoại hay thông tin sức khỏe vào khung chat.',
      greeting:
        'Xin chào! Mình có thể giúp bạn về giá dịch vụ, giờ mở cửa, khuyến mãi, sản phẩm và giờ còn trống.',
      messageLabel: 'Tin nhắn của bạn',
      messagePlaceholder: 'Ví dụ: giờ mở cửa hôm nay…',
      send: 'Gửi',
      typing: 'Lucy đang trả lời…',
      you: 'Bạn',
      assistant: 'Lucy',
      bookSlot: 'Đặt lịch giờ này',
      leaveNumber: 'Để lại số để tiệm gọi lại…',
      wait: 'Bạn nhắn hơi nhanh. Vui lòng chờ một chút rồi thử lại.',
      fallbackDown:
        'Lúc này trợ lý chưa trả lời được. Bạn để lại số điện thoại, tiệm sẽ gọi lại cho bạn.',
      fallbackCap:
        'Hôm nay trợ lý đã trả lời rất nhiều tin. Bạn để lại số điện thoại, tiệm sẽ gọi lại cho bạn.',
      form: {
        title: 'Để tiệm gọi lại',
        phone: 'Số điện thoại',
        phoneExample: 'Ví dụ: 0905 123 456',
        phoneError: 'Số điện thoại chưa đúng.',
        name: 'Tên (không bắt buộc)',
        note: 'Bạn muốn hỏi gì? (không bắt buộc)',
        consent: 'Tôi đồng ý để Lucy Spa gọi lại vào số này.',
        consentError: 'Hãy tích ô đồng ý để tiệm gọi lại.',
        submit: 'Gửi số điện thoại',
        submitting: 'Đang gửi…',
        back: 'Quay lại chat',
        sendError: 'Chưa gửi được. Bạn thử lại sau ít phút hoặc gọi số hotline của tiệm.',
        sentTitle: 'Tiệm đã nhận số của bạn',
        sentBody: 'Nhân viên sẽ gọi lại cho bạn trong giờ mở cửa.',
        sentClose: 'Đóng',
        discardTitle: 'Bỏ thông tin đã nhập?',
        discardBody: 'Số điện thoại và lời nhắn bạn vừa nhập sẽ mất.',
        discardConfirm: 'Bỏ và đóng',
        discardKeep: 'Tiếp tục nhập',
      },
    },
    exploreBanner: {
      title: 'Khám phá Lucy Spa tại đây',
      cosmetics: 'Mỹ phẩm',
      services: 'Dịch vụ',
    },
    cosmeticsBanner: {
      title: 'Tìm sản phẩm phù hợp với bạn',
      lead: 'Liên hệ Lucy Spa để được tư vấn lựa chọn mỹ phẩm.',
      cta: 'Tư vấn mỹ phẩm',
    },
    footer: {
      services: 'Dịch vụ',
      products: 'Mỹ phẩm',
      info: 'Thông tin',
      policies: 'Chính sách',
      legal: 'Thông tin pháp lý',
      legalTerms: 'Điều khoản sử dụng',
      legalPrivacy: 'Chính sách bảo mật',
      contact: 'Liên hệ',
      rights: '© {year} Lucy Spa. Tất cả quyền được bảo lưu.',
      social: 'Mạng xã hội',
      newTab: '{name} (mở trong tab mới)',
      googlePlay: 'Tải trên Google Play',
      appStore: 'Tải về trên App Store',
      networks: {
        facebook: 'Facebook',
        zalo: 'Zalo',
        tiktok: 'TikTok',
        instagram: 'Instagram',
        youtube: 'YouTube',
        messenger: 'Messenger',
      },
    },
    home: {
      perks: {
        title: 'Tiện ích tài khoản Lucy Spa',
        items: [
          { title: 'Quản lý lịch hẹn', text: 'Xem lịch hẹn của bạn và đặt lịch mới.' },
          { title: 'Theo dõi đơn hàng', text: 'Xem trạng thái đơn mua mỹ phẩm online.' },
          { title: 'Hóa đơn và điểm thưởng', text: 'Xem hóa đơn và điểm tích lũy của bạn.' },
        ],
        help: {
          title: 'Cần hỗ trợ?',
          text: 'Liên hệ với chúng tôi để được tư vấn.',
          link: 'Liên hệ hỗ trợ',
        },
      },
      fallbackTitle: 'Khoảnh khắc dành riêng cho bạn',
      lead: 'Chọn dịch vụ, chọn giờ còn trống và giữ chỗ trực tuyến trong vài phút.',
      bookNow: 'Đặt lịch',
      viewServices: 'Xem dịch vụ',
      factsLabel: 'Thông tin nhanh',
      brandLink: 'Xem sản phẩm {name}',
      groupsTitle: 'Bảng giá dịch vụ',
      groupsLead:
        'Giá niêm yết rõ ràng cho từng dịch vụ. Chọn một dịch vụ để xem chi tiết và đặt lịch.',
      viewAll: 'Xem tất cả',
      viewAllOf: 'Xem tất cả dịch vụ nhóm {group}',
      hotline: 'Điện thoại',
      closed: 'Đóng cửa',
      loadError: 'Không tải được {section} lúc này. Vui lòng thử lại sau ít phút.',
      reload: 'Tải lại trang',
      sectionServices: 'danh mục dịch vụ',
      noServices: 'Danh mục dịch vụ đang được cập nhật.',
      factAddress: 'Địa chỉ',
      viewAllServices: 'Xem tất cả dịch vụ',
      productsTitle: 'Sản phẩm nổi bật',
      viewAllProducts: 'Xem tất cả mỹ phẩm',
      rowPrevious: 'Sản phẩm trước',
      rowNext: 'Sản phẩm tiếp theo',
      scrollPrevious: 'Cuộn sang trái',
      scrollNext: 'Cuộn sang phải',
      categoriesTitle: 'Chọn theo nhóm',
      categoriesLead: 'Chọn nhóm dịch vụ hoặc danh mục mỹ phẩm bạn quan tâm.',
      categoryServices: 'Dịch vụ',
      categoryProducts: 'Mỹ phẩm',
      directions: 'Chỉ đường',
      heroServicesTitle: 'Dịch vụ tại Lucy Spa',
      heroServicesLead: 'Gội đầu · Chăm sóc da · Nail · Massage',
      heroServicesRegion: 'Ảnh dịch vụ tại Lucy Spa',
      heroProductsTitle: 'Mỹ phẩm dành cho bạn',
      heroProductsLead: 'Khám phá sản phẩm phù hợp với bạn',
      heroProductsCta: 'Khám phá mỹ phẩm',
      heroProductsRegion: 'Ảnh mỹ phẩm',
      heroPrevious: 'Ảnh trước',
      heroNext: 'Ảnh sau',
      heroPosition: 'Ảnh {n} trên {count}: {label}',
      rowServicesTitle: 'Một số dịch vụ',
      rowProductsTitle: 'Một số mỹ phẩm',
      discoverServicesTitle: 'Một chút thư giãn',
      discoverServicesTitleNarrow: 'Dịch vụ nổi bật',
      discoverServicesLead: 'Các nhóm dịch vụ tại Lucy Spa.',
      discoverProductsTitle: 'Chăm sóc tại nhà',
      discoverProductsTitleNarrow: 'Nhóm mỹ phẩm',
      discoverProductsLead: 'Các nhóm mỹ phẩm đang bán tại Lucy Spa.',
    },
    services: {
      title: 'Dịch vụ',
      lead: 'Giá niêm yết và thời gian dự kiến của từng dịch vụ.',
      groupsLabel: 'Nhóm dịch vụ',
      all: 'Tất cả',
      book: 'Đặt lịch',
      estimate: 'Dự kiến',
      count: '{count} dịch vụ',
      countOne: '1 dịch vụ',
      details: 'Chi tiết',
      price: 'Giá',
      emptyTitle: 'Bảng giá đang được cập nhật',
      empty: 'Chưa có dịch vụ nào để hiển thị.',
      detailLead: 'Giá và thời gian dự kiến của dịch vụ.',
      back: 'Tất cả dịch vụ',
      backLabel: 'Quay lại Dịch vụ',
      related: 'Dịch vụ liên quan',
      included: 'Dịch vụ bao gồm',
      steps: 'Các bước thực hiện',
      faq: 'Câu hỏi thường gặp',
      searchLabel: 'Tìm dịch vụ',
      searchPlaceholder: 'Ví dụ: gội đầu, sơn gel…',
      searchField: 'Tìm kiếm dịch vụ…',
      searchClear: 'Xóa nội dung tìm',
      noMatchTitle: 'Không có dịch vụ phù hợp',
      noMatch: 'Không có dịch vụ nào khớp “{query}”. Thử một tên khác hoặc bỏ nội dung tìm.',
      perNailNote: 'Tính theo số ngón; số ngón và giá cuối cùng được chốt tại tiệm.',
      priceNote: 'Thời gian là dự kiến; giá cuối cùng được chốt tại tiệm.',
      notFoundTitle: 'Không tìm thấy dịch vụ',
      notFoundBody: 'Dịch vụ này không còn hoặc đang tạm ngưng. Xem các dịch vụ khác của tiệm.',
      ctaTitle: 'Sẵn sàng đặt lịch?',
      ctaLead: 'Chọn giờ còn trống và giữ chỗ trực tuyến trong vài phút.',
      bookBar: 'Đặt lịch dịch vụ này',
      heading: 'Một khoảng nghỉ, dành riêng cho bạn.',
      intro: 'Chọn cách chăm sóc phù hợp với bạn tại Lucy Spa.',
      eyebrow: 'Dịch vụ tại Lucy',
      faqPolicyLink: 'Xem chính sách đặt lịch',
      colName: 'Tên dịch vụ',
      colTime: 'Thời gian',
      colPrice: 'Giá (VNĐ)',
      infoTitle: 'Thông tin dịch vụ',
      durationLabel: 'Thời gian thực hiện',
      priceLabel: 'Giá dịch vụ',
      viewAll: 'Xem tất cả dịch vụ',
    },
    products: {
      title: 'Mỹ phẩm',
      lead: 'Mỹ phẩm đang bán tại Lucy Spa, kèm giá niêm yết.',
      sectionTitle: 'Sản phẩm',
      searchLabel: 'Tìm mỹ phẩm',
      searchClear: 'Xóa nội dung tìm',
      sortLabel: 'Sắp xếp',
      sorts: {
        featured: 'Nổi bật',
        newest: 'Mới nhất',
        price_asc: 'Giá thấp đến cao',
        price_desc: 'Giá cao đến thấp',
      },
      filterButton: 'Lọc…',
      filterButtonCount: 'Lọc ({count})…',
      filterTitle: 'Lọc sản phẩm',
      filterDone: 'Xong',
      filterReset: 'Xóa bộ lọc',
      pickerReset: 'Đặt lại',
      activeFilters: 'Bộ lọc đang chọn',
      removeFilter: 'Bỏ lọc {name}: {value}',
      categories: 'Danh mục',
      allCategories: 'Tất cả mỹ phẩm',
      brands: 'Thương hiệu',
      allBrands: 'Tất cả thương hiệu',
      priceTitle: 'Khoảng giá',
      allPrices: 'Mọi mức giá',
      limitedNotice:
        'Chưa tải đủ danh mục nên số đếm và lọc theo khoảng giá tạm thời chưa dùng được. Tìm kiếm, danh mục, thương hiệu, sắp xếp và số sản phẩm mỗi trang vẫn dùng bình thường.',
      limitedPrice: 'Lọc theo khoảng giá tạm thời chưa dùng được.',
      limitedPriceTitle: 'Chưa lọc được theo khoảng giá',
      limitedPriceText:
        'Danh mục chưa tải đủ, nên chưa thể lọc theo khoảng giá {range} cho toàn bộ sản phẩm. Danh sách không được hiện để tránh cho bạn thấy kết quả sai. Hãy thử lại sau ít giây hoặc bỏ lọc giá.',
      clearPrice: 'Bỏ lọc giá',
      retry: 'Thử lại',
      priceRanges: {
        lt500: 'Dưới 500.000\u00a0₫',
        '500-1000': '500.000\u00a0₫ – 1.000.000\u00a0₫',
        '1000-2000': '1.000.000\u00a0₫ – 2.000.000\u00a0₫',
        gte2000: 'Từ 2.000.000\u00a0₫',
      },
      subCategories: 'Danh mục con',
      badgeNew: 'Mới',
      saleSave: 'Tiết kiệm {amount}',
      saleLeftDays: 'Còn {days}\u00a0ngày {time}',
      saleLeft: 'Còn {time}',
      inStock: 'Còn hàng',
      outOfStock: 'Hết hàng',
      preOrder: 'Đặt trước, dự kiến {days}\u00a0ngày',
      emptyTitle: 'Mỹ phẩm sắp có',
      noMatchTitle: 'Không có sản phẩm phù hợp',
      empty: 'Mỹ phẩm sắp có tại Lucy Spa. Trong lúc chờ, mời bạn xem các dịch vụ của tiệm.',
      emptyAction: 'Xem dịch vụ',
      noMatch: 'Thử đổi từ khóa hoặc bỏ bớt bộ lọc.',
      searchPlaceholder: 'Ví dụ: kem chống nắng…',
      pager: {
        nav: 'Phân trang sản phẩm',
        first: 'Trang đầu',
        previous: 'Trang trước',
        next: 'Trang sau',
        last: 'Trang cuối',
        pageNumber: 'Trang {page}',
        summary: 'Hiển thị {from}–{to} của {total} sản phẩm',
        pageSize: 'Số sản phẩm mỗi trang',
        pageSizeOption: '{size} sản phẩm/trang',
      },
      backLabel: 'Quay lại Mỹ phẩm',
      back: 'Tất cả mỹ phẩm',
      detailLead: 'Giá niêm yết và tình trạng hàng của sản phẩm.',
      gallery: 'Ảnh sản phẩm',
      pictureN: 'Xem ảnh {n}',
      galleryPrevious: 'Ảnh trước',
      galleryNext: 'Ảnh tiếp theo',
      galleryZoom: 'Xem ảnh lớn',
      galleryClose: 'Đóng ảnh lớn',
      variants: 'Loại',
      descriptionTitle: 'Mô tả sản phẩm',
      sections: {
        benefits: 'Công dụng',
        ingredients: 'Thành phần',
        usage: 'Cách dùng',
        suitableFor: 'Phù hợp với ai',
      },
      related: 'Sản phẩm cùng danh mục',
      similar: 'Sản phẩm tương tự',
      notFoundTitle: 'Không tìm thấy sản phẩm',
      notFoundBody:
        'Sản phẩm này không còn bán hoặc đang tạm ngưng. Xem các sản phẩm khác của tiệm.',
      count: '{count} sản phẩm',
      countOne: '1 sản phẩm',
      searchTitle: 'Tìm kiếm',
      priceLabel: 'Giá sản phẩm',
      availabilityLabel: 'Tình trạng',
      productCode: 'Mã sản phẩm',
      infoLabel: 'Thông tin sản phẩm',
      viewAll: 'Xem tất cả',
      store: {
        title: 'Mua trực tiếp tại cửa hàng',
        body: 'Đến Lucy Spa để xem và mua sản phẩm. Nên gọi trước để biết tình trạng hàng.',
        address: 'Địa chỉ',
        hotline: 'Điện thoại',
        directions: 'Chỉ đường',
        call: 'Gọi cửa hàng',
      },
    },
  },
  en: {
    breadcrumb: 'Breadcrumb',
    nav: {
      menu: 'Main menu',
      phone: 'Phone menu',
      home: 'Home',
      services: 'Services',
      products: 'Cosmetics',
      book: 'Book',
      bookings: 'Bookings',
      invoices: 'Invoices',
      account: 'Account',
      bookNow: 'Book now',
      contact: 'Contact',
    },
    member: {
      signIn: 'Sign in',
      register: 'Create account',
      signOut: 'Sign out',
      account: 'My account',
      rewards: 'Rewards',
    },
    errors: {
      notFoundTitle: 'This page could not be found',
      notFoundBody: 'The address may be mistyped, or the page is gone.',
      home: 'Back to home',
      errorTitle: 'This page did not load',
      errorBody:
        'Something went wrong opening this page; try again in a few minutes or call the shop hotline.',
      retry: 'Try again',
      viewServices: 'View services',
      tryTitle: 'You can try',
      tryNetwork: 'Check your connection',
      tryReload: 'Reload the page',
      tryHome: 'Back to home',
      ticketTitle: 'Ticket not found',
      ticketBody:
        'This link is not valid, has been revoked or has expired. Ask the shop for a new link.',
    },
    header: {
      brand: 'Lucy Spa, back to the home page',
      language: 'Language',
      languageVi: 'Tiếng Việt',
      languageEn: 'English',
      menu: 'Menu',
      menuClose: 'Close menu',
      switchLanguage: 'Tiếng Việt',
      account: 'My account',
      signInOrRegister: 'Sign in or create an account',
      bookNow: 'Book now',
      heroBookNow: 'Book now',
      bell: { label: 'Notifications', unread: '{count} unread', viewAll: 'View all' },
      announcement: {
        label: 'Shop announcements',
        pause: 'Pause the changing messages',
        play: 'Resume the changing messages',
        next: 'Next message',
        previous: 'Previous message',
      },
    },
    infoPage: {
      toc: 'On this page',
      notFoundTitle: 'This page could not be found',
      newTab: 'opens in a new tab',
      updated: 'Updated {date}.',
      otherLanguage: 'This page is not available in English yet, so it is shown in Vietnamese.',
    },
    contactPage: {
      title: 'Contact',
      lead: 'The address, opening hours and ways to reach Lucy Spa.',
      mapTitle: 'Map to Lucy Spa',
      address: 'Address',
      hotline: 'Phone',
      hours: 'Opening hours',
      mapFailed: 'The map could not load.',
      loadError: 'The contact details could not be loaded. Please reload the page.',
    },
    contactFab: {
      open: 'Contact',
      close: 'Close contact options',
      group: 'Contact Lucy Spa',
      zalo: 'Message on Zalo',
      messenger: 'Message on Messenger',
      call: 'Call Lucy Spa',
      chat: 'Chat with Lucy…',
    },
    chat: {
      title: 'Chat with Lucy',
      close: 'Close the chat',
      notice:
        'This is an automatic assistant; the shop’s staff do not read this chat. Please do not type a phone number or health details here.',
      greeting:
        'Hello! I can help with service prices, opening hours, promotions, products and free time slots.',
      messageLabel: 'Your message',
      messagePlaceholder: 'For example: opening hours today…',
      send: 'Send',
      typing: 'Lucy is replying…',
      you: 'You',
      assistant: 'Lucy',
      bookSlot: 'Book this time',
      leaveNumber: 'Leave your number for a call back…',
      wait: 'You are writing a little fast. Please wait a moment and try again.',
      fallbackDown:
        'The assistant cannot answer right now. Leave a phone number and the shop will call you back.',
      fallbackCap:
        'The assistant has answered a lot of messages today. Leave a phone number and the shop will call you back.',
      form: {
        title: 'Ask the shop to call you',
        phone: 'Phone number',
        phoneExample: 'Example: 0905 123 456',
        phoneError: 'This phone number does not look right.',
        name: 'Name (optional)',
        note: 'What would you like to ask? (optional)',
        consent: 'I agree that Lucy Spa may call me on this number.',
        consentError: 'Please tick the box so the shop may call you.',
        submit: 'Send my number',
        submitting: 'Sending…',
        back: 'Back to the chat',
        sendError: 'It was not sent. Please try again in a few minutes or call the shop’s hotline.',
        sentTitle: 'The shop has your number',
        sentBody: 'A staff member will call you back during opening hours.',
        sentClose: 'Close',
        discardTitle: 'Discard what you typed?',
        discardBody: 'The phone number and message you typed will be lost.',
        discardConfirm: 'Discard and close',
        discardKeep: 'Keep typing',
      },
    },
    exploreBanner: {
      title: 'Discover Lucy Spa',
      cosmetics: 'Cosmetics',
      services: 'Services',
    },
    cosmeticsBanner: {
      title: 'Find the right skincare for you',
      lead: 'Contact Lucy Spa for help choosing your skincare.',
      cta: 'Get skincare advice',
    },
    footer: {
      services: 'Services',
      products: 'Cosmetics',
      info: 'Information',
      policies: 'Policies',
      legal: 'Legal',
      legalTerms: 'Terms of use',
      legalPrivacy: 'Privacy policy',
      contact: 'Contact',
      rights: '© {year} Lucy Spa. All rights reserved.',
      social: 'Social media',
      newTab: '{name} (opens in a new tab)',
      googlePlay: 'Get it on Google Play',
      appStore: 'Download on the App Store',
      networks: {
        facebook: 'Facebook',
        zalo: 'Zalo',
        tiktok: 'TikTok',
        instagram: 'Instagram',
        youtube: 'YouTube',
        messenger: 'Messenger',
      },
    },
    home: {
      perks: {
        title: 'Lucy Spa account features',
        items: [
          { title: 'Manage appointments', text: 'See your appointments and book a new one.' },
          { title: 'Track orders', text: 'See the status of your online cosmetics orders.' },
          {
            title: 'Invoices and reward points',
            text: 'See your invoices and the points you have earned.',
          },
        ],
        help: {
          title: 'Need help?',
          text: 'Contact us for advice.',
          link: 'Contact support',
        },
      },
      fallbackTitle: 'A moment just for you',
      lead: 'Choose your services, pick a free time and book online in minutes.',
      bookNow: 'Book now',
      viewServices: 'View services',
      factsLabel: 'Quick facts',
      brandLink: 'See {name} products',
      groupsTitle: 'Service price list',
      groupsLead: 'Clear listed prices for every service. Pick one to see the details and book.',
      viewAll: 'View all',
      viewAllOf: 'View all {group} services',
      hotline: 'Phone',
      closed: 'Closed',
      loadError: 'The {section} could not be loaded right now. Please try again in a few minutes.',
      reload: 'Reload the page',
      sectionServices: 'service catalogue',
      noServices: 'The service catalogue is being updated.',
      factAddress: 'Address',
      viewAllServices: 'View all services',
      productsTitle: 'Featured products',
      viewAllProducts: 'View all cosmetics',
      rowPrevious: 'Previous products',
      rowNext: 'Next products',
      scrollPrevious: 'Scroll left',
      scrollNext: 'Scroll right',
      categoriesTitle: 'Browse by group',
      categoriesLead: 'Pick a service group or a cosmetics category you like.',
      categoryServices: 'Services',
      categoryProducts: 'Cosmetics',
      directions: 'Directions',
      heroServicesTitle: 'Services at Lucy Spa',
      heroServicesLead: 'Hair wash · Skin care · Nails · Massage',
      heroServicesRegion: 'Lucy Spa service photos',
      heroProductsTitle: 'Cosmetics for you',
      heroProductsLead: 'Discover products that suit you',
      heroProductsCta: 'Explore cosmetics',
      heroPrevious: 'Previous photo',
      heroNext: 'Next photo',
      heroPosition: 'Photo {n} of {count}: {label}',
      rowServicesTitle: 'Some of our services',
      rowProductsTitle: 'Some of our cosmetics',
      heroProductsRegion: 'Cosmetics photos',
      discoverServicesTitle: 'A little time to unwind',
      discoverServicesTitleNarrow: 'Featured services',
      discoverServicesLead: 'The service groups at Lucy Spa.',
      discoverProductsTitle: 'Care at home',
      discoverProductsTitleNarrow: 'Cosmetics groups',
      discoverProductsLead: 'The cosmetics groups on sale at Lucy Spa.',
    },
    services: {
      title: 'Services',
      lead: 'Listed prices and the estimated time of each service.',
      groupsLabel: 'Service groups',
      all: 'All',
      book: 'Book',
      estimate: 'Estimated',
      count: '{count} services',
      countOne: '1 service',
      details: 'Details',
      price: 'Price',
      emptyTitle: 'The price list is being updated',
      empty: 'There are no services to show yet.',
      detailLead: 'Price and estimated time of this service.',
      back: 'All services',
      backLabel: 'Back to Services',
      related: 'Related services',
      included: 'What is included',
      steps: 'How it goes',
      faq: 'Frequently asked questions',
      searchLabel: 'Search services',
      searchPlaceholder: 'For example: hair wash…',
      searchField: 'Search services…',
      searchClear: 'Clear the search',
      noMatchTitle: 'No matching services',
      noMatch: 'No service matches “{query}”. Try another name or clear the search.',
      perNailNote:
        'Priced per nail; the number of nails and the final price are settled at the shop.',
      priceNote: 'The time is an estimate; the final price is settled at the shop.',
      notFoundTitle: 'Service not found',
      notFoundBody:
        "This service is no longer offered or is paused. See the shop's other services.",
      ctaTitle: 'Ready to book?',
      ctaLead: 'Pick a free time and book online in minutes.',
      bookBar: 'Book this service',
      heading: 'A pause, just for you.',
      intro: 'Choose the care that suits you at Lucy Spa.',
      eyebrow: 'Services at Lucy',
      faqPolicyLink: 'See the booking policy',
      colName: 'Service',
      colTime: 'Time',
      colPrice: 'Price (VND)',
      infoTitle: 'About this service',
      durationLabel: 'Time it takes',
      priceLabel: 'Service price',
      viewAll: 'See all services',
    },
    products: {
      title: 'Cosmetics',
      lead: 'Cosmetics on sale at Lucy Spa, with listed prices.',
      sectionTitle: 'Products',
      searchLabel: 'Search cosmetics',
      searchClear: 'Clear search',
      sortLabel: 'Sort',
      sorts: {
        featured: 'Featured',
        newest: 'Newest',
        price_asc: 'Price, low to high',
        price_desc: 'Price, high to low',
      },
      filterButton: 'Filter…',
      filterButtonCount: 'Filter ({count})…',
      filterTitle: 'Filter products',
      filterDone: 'Done',
      filterReset: 'Clear filters',
      pickerReset: 'Reset',
      activeFilters: 'Filters applied',
      removeFilter: 'Remove filter {name}: {value}',
      categories: 'Category',
      allCategories: 'All cosmetics',
      brands: 'Brand',
      allBrands: 'All brands',
      priceTitle: 'Price range',
      allPrices: 'Any price',
      limitedNotice:
        'The whole catalog could not be loaded, so counts and the price range are temporarily unavailable. Search, category, brand, sort and products per page still work.',
      limitedPrice: 'The price range is temporarily unavailable.',
      limitedPriceTitle: 'Cannot filter by price yet',
      limitedPriceText:
        'The catalog is not fully loaded, so the price range {range} cannot be applied to every product. The list is not shown so you are not given a wrong result. Try again in a few seconds or clear the price filter.',
      clearPrice: 'Clear price filter',
      retry: 'Try again',
      priceRanges: {
        lt500: 'Under 500,000\u00a0₫',
        '500-1000': '500,000\u00a0₫ – 1,000,000\u00a0₫',
        '1000-2000': '1,000,000\u00a0₫ – 2,000,000\u00a0₫',
        gte2000: 'From 2,000,000\u00a0₫',
      },
      subCategories: 'Sub-categories',
      badgeNew: 'New',
      saleSave: 'You save {amount}',
      saleLeftDays: '{days}\u00a0days {time} left',
      saleLeft: '{time} left',
      inStock: 'In stock',
      outOfStock: 'Out of stock',
      preOrder: 'Pre-order, expected {days}\u00a0days',
      empty:
        'Cosmetics are coming soon to Lucy Spa. In the meantime, have a look at the shop’s services.',
      emptyTitle: 'Cosmetics are coming soon',
      noMatchTitle: 'No matching products',
      emptyAction: 'See services',
      noMatch: 'Try other words or remove a filter.',
      searchPlaceholder: 'For example: sunscreen…',
      pager: {
        nav: 'Product pages',
        first: 'First page',
        previous: 'Previous page',
        next: 'Next page',
        last: 'Last page',
        pageNumber: 'Page {page}',
        summary: 'Showing {from}–{to} of {total} products',
        pageSize: 'Products per page',
        pageSizeOption: '{size} products/page',
      },
      backLabel: 'Back to Cosmetics',
      back: 'All cosmetics',
      detailLead: 'Listed price and availability of the product.',
      gallery: 'Product pictures',
      pictureN: 'Show picture {n}',
      galleryPrevious: 'Previous picture',
      galleryNext: 'Next picture',
      galleryZoom: 'View larger picture',
      galleryClose: 'Close the large picture',
      variants: 'Option',
      descriptionTitle: 'Product description',
      sections: {
        benefits: 'Benefits',
        ingredients: 'Ingredients',
        usage: 'How to use',
        suitableFor: 'Who it suits',
      },
      related: 'More in this category',
      similar: 'Similar products',
      notFoundTitle: 'Product not found',
      notFoundBody: "This product is no longer sold or is paused. See the shop's other products.",
      count: '{count} products',
      countOne: '1 product',
      searchTitle: 'Search',
      priceLabel: 'Price',
      availabilityLabel: 'Availability',
      productCode: 'Product code',
      infoLabel: 'Product information',
      viewAll: 'See all',
      store: {
        title: 'Buy in the shop',
        body: 'Visit Lucy Spa to see and buy the product. Call first to check availability.',
        address: 'Address',
        hotline: 'Phone',
        directions: 'Directions',
        call: 'Call the shop',
      },
    },
  },
} satisfies Record<Locale, SiteText>;

export function getSiteText(locale: Locale): SiteText {
  return text[locale];
}
