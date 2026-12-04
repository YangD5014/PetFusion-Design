/* PETA · Color Bento — shared icon + interaction layer */
(function () {
  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
    home: '<path d="M3 10.8 12 3l9 7.8V21H14v-7h-4v7H3z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 9.5h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
    paw: '<circle cx="6.6" cy="8.4" r="2.1"/><circle cx="12" cy="6.4" r="2.1"/><circle cx="17.4" cy="8.4" r="2.1"/><path d="M12 10.8c-3.1 0-5.6 2-5.6 4.5 0 1.7 1.3 2.8 2.9 2.8 1 0 1.9-.5 2.7-.5s1.7.5 2.7.5c1.6 0 2.9-1.1 2.9-2.8 0-2.5-2.5-4.5-5.6-4.5z"/>',
    heart: '<path d="M12 20.4S4.6 15.8 4.6 10.4A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.4 2.8c0 5.4-7.4 10-7.4 10z"/>',
    activity: '<path d="M3 12h3l2.4-6 4.2 12 2.4-6H21"/>',
    footprint: '<path d="M8.5 13.4c-1.6.9-2.3 2.4-1.8 3.8.5 1.4 2 2 3.5 1.4 1.3-.5 1.9-1.9 1.5-3.2-.4-1.2-1.6-2-3.2-2z"/><circle cx="13.4" cy="9.2" r="1.5"/><circle cx="16.2" cy="12.2" r="1.3"/><circle cx="10.6" cy="6.6" r="1.4"/>',
    moon: '<path d="M21 13A8.5 8.5 0 1 1 11 3a6.6 6.6 0 0 0 10 10z"/>',
    play: '<path d="M7 4.6v14.8L20 12z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
    map: '<path d="M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6z"/><path d="M9 3v15M15 6v15"/>',
    badge: '<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><circle cx="8" cy="11" r="2.2"/><path d="M5.3 16a3.2 3.2 0 0 1 5.4 0M13.6 9.4h5M13.6 13h5"/>',
    camera: '<path d="M4 7.5h3l1.5-2h7L17 7.5h3A1.5 1.5 0 0 1 21.5 9v9A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5z"/><circle cx="12" cy="13" r="3.2"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
    battery: '<rect x="2.5" y="7.5" width="16" height="9" rx="2.4"/><path d="M21.5 10.5v3"/><rect x="5" y="10" width="8" height="4" rx="1" fill="currentColor" stroke="none"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    share: '<circle cx="6" cy="12" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="18" r="2.4"/><path d="m8.2 10.9 7.6-3.8M8.2 13.1l7.6 3.8"/>',
    bookmark: '<path d="M6 3.5h12v17l-6-4-6 4z"/>',
    comment: '<path d="M21 11.5a8 8 0 0 1-11.6 7.1L4 20l1.4-4.5A8 8 0 1 1 21 11.5z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.4 4.4l2.1 2.1M17.5 17.5l2.1 2.1M2.5 12h3M18.5 12h3M4.4 19.6l2.1-2.1M17.5 6.5l2.1-2.1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    sparkles: '<path d="M12 3.5 13.6 9 19 10.6 13.6 12.2 12 17.7 10.4 12.2 5 10.6 10.4 9z"/><path d="M18.6 15.4 19.2 17.2 21 17.8 19.2 18.4 18.6 20.2 18 18.4 16.2 17.8 18 17.2z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    location: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    send: '<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>',
    more: '<circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    video: '<rect x="2.5" y="6" width="13" height="12" rx="2.5"/><path d="m15.5 10 6-3.2v10.4l-6-3.2z"/>',
    thermometer: '<path d="M10 13.5V6a2 2 0 0 1 4 0v7.5a4 4 0 1 1-4 0z"/><circle cx="12" cy="17" r="1.4" fill="currentColor" stroke="none"/>',
    flame: '<path d="M12 3s5 4.2 5 9a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5s.5 2 2 2c0-3 2-4.5 2-7.5z"/>',
    trophy: '<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4.5v1.5A3.5 3.5 0 0 0 8 11M17 6h2.5v1.5A3.5 3.5 0 0 1 16 11M12 13v3M10 20h4v-4h-4z"/>',
    shield: '<path d="M12 3 5 6v5.5c0 4.5 3 7.6 7 9.5 4-1.9 7-5 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
    walk: '<circle cx="13" cy="4.6" r="1.9"/><path d="M11.5 21l1.4-5.2 2-1.9-1-3.9-2.8 1.7-2 3.2M15.6 21l-1.3-5 2-3.2"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="m14 6 4 4"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-1.6 5M20 5v6h-6"/>',
    volume: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.5 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
    wifi: '<path d="M2.5 8.5a15 15 0 0 1 19 0M6 12a10 10 0 0 1 12 0M9.5 15.5a5 5 0 0 1 5 0"/><circle cx="12" cy="19" r="1.1" fill="currentColor" stroke="none"/>',
    signal: '<path d="M4 18v-3M9 18v-6M14 18v-9M19 18V6"/>',
    people: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 5.2a3.4 3.4 0 0 1 0 6.6M18 20a6 6 0 0 0-3-5.2"/>',
    phone: '<path d="M6.5 3.5h3l1.6 4.2-2.1 1.6a12.5 12.5 0 0 0 5.7 5.7l1.6-2.1 4.2 1.6v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    vibrate: '<rect x="8.5" y="4.5" width="7" height="15" rx="2"/><path d="M4.8 8.5v7M2 10.5v3M19.2 8.5v7M22 10.5v3"/>'
  };

  function injectIcons(root) {
    (root || document).querySelectorAll('i[data-icon]').forEach((el) => {
      if (el.dataset.done) return;
      const name = el.getAttribute('data-icon');
      const body = ICONS[name];
      if (!body) return;
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
      el.dataset.done = '1';
    });
  }

  function initTabs() {
    document.querySelectorAll('.tabbar').forEach((bar) => {
      bar.addEventListener('click', (e) => {
        const tab = e.target.closest('.tab');
        if (!tab) return;
        const href = tab.getAttribute('href');
        if (!href || href === '#') {
          e.preventDefault();
          bar.querySelectorAll('.tab').forEach((t) => t.classList.remove('is-active'));
          tab.classList.add('is-active');
        }
      });
    });
  }

  function initLikeButtons() {
    document.querySelectorAll('[data-like]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const on = btn.classList.toggle('is-liked');
        btn.style.color = on ? '#e5484d' : '';
        const icon = btn.querySelector('i[data-icon]');
        if (icon) icon.classList.toggle('is-fill', on);
        const count = btn.querySelector('[data-like-count]');
        if (count) {
          const n = parseInt(count.dataset.likeCount, 10) || 0;
          count.textContent = on ? (n + 1).toLocaleString() : n.toLocaleString();
        }
      });
    });
  }

  function initToggleGroup() {
    document.querySelectorAll('.segmented').forEach((group) => {
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        group.querySelectorAll('button').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
      });
    });
  }

  function initSwitch() {
    document.querySelectorAll('.switch').forEach((sw) => {
      sw.addEventListener('click', () => sw.classList.toggle('is-on'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectIcons();
    initTabs();
    initLikeButtons();
    initToggleGroup();
    initSwitch();
  });

  window.Bento = { injectIcons };
})();
