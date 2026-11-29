/** The transition type every navigation link of the customer side carries (`<Link transitionTypes={NAV_TRANSITION}>`);
 * PageTransition cross-fades the page for it and for nothing else. Plain module: server and client files share it. */
export const NAV_TRANSITION: string[] = ['ls-nav'];

/** The type of a link that only changes which part of the SAME list is shown (the services list's group chips, tiles and "Xem tất cả" links; Owner, 2026-10-24: switching a group must
 * not flash). It starts no page cross-fade and no shared-photo morph: the cards of two groups can share a service, and a morph between them (or the browser's lifting of the named
 * photos out of the page while it runs) made the cards stand still and then jump. A link to a service page carries `NAV_TRANSITION` and still morphs. */
export const GROUP_TRANSITION: string[] = ['ls-group'];
