/**
 * The inline script that gives the customer header its surface state before the first paint (Owner, 2026-10-29; DESIGN.md 18.4 "Header surface"). The server cannot know where a reload, or a link
 * from a scrolled page, will leave the scroll, and the HTML is drawn before hydration: without this a page that opens scrolled would draw the flat top state for a frame or more and then switch.
 * It sets `data-scrolled` on the header by the same rule as `surfaceNext` (`packages/ui/src/header-surface-core.ts`: scrolled by 8 px or more and the header stuck at the top) and keeps doing so on every
 * scroll (the browser restores a reload's position after this ran) until `HeaderSurface` mounts and calls `window.__lsHeaderStop`. The thresholds below are those of the core; a test pins that they match.
 * No fade here: the state is set, never animated.
 */
export const HEADER_PREPAINT_ON_PX = 8;
export const HEADER_PREPAINT_STUCK_PX = 0.5;

export const HEADER_PREPAINT_CODE = `(function(){try{var h=document.querySelector('.ls-site-header');if(!h)return;var s=document.querySelector('[data-ls-scroll]');var set=function(){var c=s&&/auto|scroll/.test(getComputedStyle(s).overflowY)?s:null;var y=c?c.scrollTop:window.scrollY;var base=c?c.getBoundingClientRect().top:0;var inset=parseFloat(getComputedStyle(h).top)||0;var on=y>=${HEADER_PREPAINT_ON_PX}&&h.getBoundingClientRect().top-base-inset<=${HEADER_PREPAINT_STUCK_PX};if(on)h.setAttribute('data-scrolled','true');else h.removeAttribute('data-scrolled')};set();var o={capture:true,passive:true};window.addEventListener('scroll',set,o);window.__lsHeaderStop=function(){window.removeEventListener('scroll',set,o)}}catch(e){}})();`;
