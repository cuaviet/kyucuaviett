/* CHẠM CỬA VIỆT · Bản gốc tiếng Việt, bản dịch tiếng Anh tải khi cần. */
(() => {
  'use strict';
  const picker = document.getElementById('language-picker');
  if (!picker) return;
  const storageKey = 'cham-cua-viet-language';
  const dictionaryURL = new URL('english.json?v=4', document.currentScript.src);
  const names = { vi: 'Tiếng Việt', en: 'English' };
  const pageURL = new URL(location.href);
  const query = pageURL.searchParams.get('lang');
  const originalTitle = document.title;
  const attributes = ['aria-label', 'aria-valuetext', 'alt', 'title', 'placeholder'];
  const originals = new WeakMap();
  // Leave contributions, private notes, form values and the project's name intact.
  // The 3D map reads the original pin labels while the 2D map is hidden.
  const ignore = [
    'script', 'style', 'noscript', 'template', 'svg', '[translate="no"]',
    '#language-picker', '#map-pins[hidden]', '[contenteditable]',
    '.community-entry > p', '.community-entry-top strong', '#community-delete-preview',
    '.creative-photo-card p', '.journal-item p'
  ].join(',');
  let dictionary;
  let loading;
  let request = 0;
  let language = 'vi';

  picker.innerHTML = `
    <button class="lang-toggle" type="button" aria-controls="lang-choices" aria-expanded="false">
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.2" ry="9.5"/><path d="M2.5 12h19"/>
      </svg>
      <span class="lang-name"></span><span class="lang-code"></span>
    </button>
    <div id="lang-choices" class="lang-choices" role="group" aria-label="Ngôn ngữ / Language" hidden>
      <button type="button" data-lang="vi" lang="vi">Tiếng Việt</button>
      <button type="button" data-lang="en" lang="en">English</button>
    </div>
    <span class="lang-status" role="status"></span>`;
  const toggle = picker.querySelector('.lang-toggle');
  const choices = picker.querySelector('.lang-choices');
  const status = picker.querySelector('.lang-status');
  const options = [...choices.querySelectorAll('button')];

  // Counts and short messages from the slideshows, passport, sea of memories, film and map tour.
  const counted = [
    [/^Chạm ([1-5]) trong 5$/, 'Stop $1 of 5'],
    [/^(\d+) trên (\d+)$/, '$1 of $2'],
    [/^Giây (\d+) trên (\d+)$/, '$1 of $2 seconds'],
    [/^(\d+) phút$/, '$1 min'],
    [/^(\d+) trang$/, '$1 slides'],
    [/^Đã mở (\d) trong 8 bước$/, '$1 of 8 steps opened'],
    [/^Hoàn thành ngày (.+)$/, 'Completed on $1'],
    [/^Dấu đã đóng vào hộ chiếu\. Bạn có (\d) trên 5 huy hiệu\.$/, 'Stamped in your passport. You have $1 of 5 badges.'],
    [/^Phiếu học tập Chạm (\d)$/, 'Worksheet for Stop $1'],
    [/^Quét mã để mở Bước 7 của Chạm (\d) trên điện thoại\.$/, 'Scan the code to open Step 7 of Stop $1 on a phone.'],
    [/^1 ký ức đang sáng\. Mở toàn màn hình để đọc\.$/, '1 memory is lit. Open full screen to read it.'],
    [/^(\d+) ký ức đang sáng\. Mở toàn màn hình để đọc\.$/, '$1 memories are lit. Open full screen to read them.'],
    [/^(\d+) ký ức mới vừa sáng lên\.$/, '$1 new memories just lit up.'],
    [/^Chưa có ký ức nào ở Chạm (\d)\.$/, 'No memories at Stop $1 yet.']
  ];
  // Composite labels, counts and progress messages created by the page.
  function english(key) {
    if (Object.hasOwn(dictionary, key)) return dictionary[key];
    let match = key.match(/^(?:(.+)\. )?(?:Mở ảnh|Mở ảnh lớn|Xem ảnh lớn): (.+)$/);
    if (match) return (match[1] ? english(match[1]) + '. ' : '') + 'Enlarge photo: ' + english(match[2]);
    match = key.match(/^Hiển thị (\d+) \/ 5 điểm chạm$/);
    if (match) return 'Showing ' + match[1] + ' of 5 stops';
    match = key.match(/^(\d+) mục ảnh$/);
    if (match) return match[1] + (match[1] === '1' ? ' photo' : ' photos');
    match = key.match(/^(?:Chưa có )?điểm chạm (?:nào )?khớp “(.*)”\.$/);
    if (match) return (key.startsWith('Chưa') ? 'No stops match “' : 'matching “') + match[1] + '”.';
    match = key.match(/^(\d+) phần trăm ảnh bên trái$/);
    if (match) return match[1] + '% of the left image';
    match = key.match(/^(Theo giờ ngoài đời|Tự động theo giờ ngoài đời) \(([0-9:]+)(?:,| ·) (.+)\)$/);
    if (match) return 'Local time (' + match[2] + ', ' + english(match[3]) + ')';
    match = key.match(/^Xem tất cả (\d+) ký ức ▼$/);
    if (match) return 'View all ' + match[1] + ' memories ▼';
    if (key.startsWith('Đã chỉnh sửa · ')) return key.replace('Đã chỉnh sửa', 'Edited');
    match = key.match(/^Bài có (\d+) chữ\./);
    if (match) return 'Word count: ' + match[1] + '. Please write 50–80 words to continue.';
    match = key.match(/^Trang (\d+) trên (\d+)$/);
    if (match) return 'Page ' + match[1] + ' of ' + match[2];
    match = key.match(/^Đang (xử lý|nhận dạng chữ) trang (\d+\/\d+)…$/);
    if (match) return (match[1] === 'xử lý' ? 'Processing page ' : 'Recognising text on page ') + match[2] + '…';
    match = key.match(/^Đã tạo Word từ (\d+) trang\. (?:Có (\d+) trang|Vui lòng)/);
    if (match) return 'Word file created from ' + match[1] + ' pages. ' +
      (match[2] ? 'Pages with uncertain text: ' + match[2] + '. ' : '') + 'Check against the original PDF.';
    match = key.match(/^(Sang |Mở )?Chạm 0?([1-5])([:,]) (.+)$/);
    if (match) return ({ 'Sang ': 'Go to ', 'Mở ': 'Open ' }[match[1]] || '') + 'Stop ' + match[2] + match[3] + ' ' + english(match[4]);
    match = key.match(/^(.+)\. Trang dành cho giáo viên$/);
    if (match) return english(match[1]) + '. For teachers';
    for (const [pattern, text] of counted) if (pattern.test(key)) return key.replace(pattern, text);
    // Slides and worksheets show quiz questions without their number, and
    // explanations without the opening "Correct!". Reuse those entries.
    for (let number = 1; number < 10; number++) {
      const question = dictionary[number + '. ' + key];
      if (question) return question.replace(/^\d+\. /, '');
    }
    const explanation = dictionary['Đúng rồi! ' + key];
    if (explanation) return explanation.replace(/^Correct! /, '');
    // Large answer labels drop the closing full stop of the quiz options.
    const sentence = dictionary[key + '.'];
    if (sentence) return sentence.replace(/\.$/, '');
    return key;
  }

  // Update only text and display attributes. Reusing the original nodes keeps
  // focus, event handlers, quiz answers and unsent form data in place.
  function update(node, attribute = '') {
    const raw = attribute ? node.getAttribute(attribute) : node.data;
    if (!raw) return;
    const saved = originals.get(node);
    const previous = saved?.get(attribute);
    const source = previous?.output === raw ? previous.source : raw;
    let output = source;
    if (language === 'en') {
      const key = source.trim().replace(/\s+/g, ' ');
      const value = english(key);
      if (value !== key) {
        output = source.replace(/\S[\s\S]*\S|\S/, () => value);
        if (!saved) originals.set(node, new Map());
        originals.get(node).set(attribute, { source, output });
      }
    }
    if (output === raw) return;
    if (attribute) node.setAttribute(attribute, output);
    else node.data = output;
  }

  function visit(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (!parent || parent.matches('textarea, [data-creative-saved] p')) return;
      if (/\S/.test(node.data)) update(node);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(ignore)) return;
    for (const attr of attributes) if (node.hasAttribute(attr)) update(node, attr);
    for (const child of node.childNodes) visit(child);
  }

  // Station steps, photo credits, the 3D controls and the community board
  // arrive asynchronously. Only inspect the changed parts in English mode.
  const observer = new MutationObserver(records => {
    for (const record of records) {
      const target = record.target;
      const parent = target.nodeType === Node.TEXT_NODE ? target.parentElement : target;
      if (!parent?.isConnected || parent.closest(ignore)) continue;
      if (record.type === 'childList') {
        for (const node of record.addedNodes) if (node.isConnected) visit(node);
      } else if (record.type === 'attributes') update(target, record.attributeName);
      else visit(target);
    }
    observer.takeRecords(); // Ignore our own translations.
  });
  document.addEventListener('cv:mapfallback', () => {
    const pins = document.getElementById('map-pins');
    if (language === 'en' && pins) visit(pins);
  });

  function showChoices(open) {
    if (open) {
      status.textContent = '';
      const mobile = document.querySelector('#mobile-menu');
      if (mobile && !mobile.hidden) document.querySelector('[data-action="menu"]')?.click();
    }
    choices.hidden = !open;
    picker.closest('.site-header')?.classList.toggle('language-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) status.textContent = '';
  }
  function showLanguage() {
    toggle.setAttribute('aria-label', (language === 'vi' ? 'Chọn ngôn ngữ, ' : 'Choose language, ') + names[language]);
    toggle.title = 'Tiếng Việt / English';
    picker.querySelector('.lang-name').textContent = names[language];
    picker.querySelector('.lang-code').textContent = language.toUpperCase();
    for (const button of options) button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  }

  async function choose(next, remember) {
    const id = ++request;
    status.textContent = '';
    toggle.setAttribute('aria-busy', String(next === 'en' && !dictionary));
    if (next === 'en' && !dictionary) {
      try {
        loading ??= fetch(dictionaryURL).then(response => {
          if (!response.ok) throw new Error(String(response.status));
          return response.json();
        });
        dictionary = await loading;
      } catch {
        loading = null;
        if (id !== request) return;
        showChoices(true);
        status.textContent = 'Không tải được bản dịch. Please try again.';
        toggle.removeAttribute('aria-busy');
        return;
      }
    }
    if (id !== request) return;
    toggle.removeAttribute('aria-busy');
    if (language !== next) {
      observer.disconnect();
      language = next;
      document.documentElement.lang = next;
      document.title = next === 'en' ? english(originalTitle) : originalTitle;
      visit(document.body);
      if (next === 'en') observer.observe(document.body, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: attributes
      });
      showLanguage();
      document.dispatchEvent(new Event('cv:navchange'));
    }
    if (remember) {
      try { localStorage.setItem(storageKey, next); } catch { /* Private browsing */ }
      const url = new URL(location.href);
      if (url.searchParams.has('lang') && url.searchParams.get('lang') !== next) {
        url.searchParams.set('lang', next);
        history.replaceState(history.state, '', url);
      }
    }
  }

  // Printed pages (worksheets, passport) live in their own document, outside the observer.
  window.dichTrang = root => { if (language === 'en') visit(root); };

  toggle.addEventListener('click', () => showChoices(choices.hidden));
  for (const button of options) button.addEventListener('click', () => {
    showChoices(false);
    toggle.focus({ preventScroll: true });
    choose(button.dataset.lang, true);
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !choices.hidden) {
      event.preventDefault();
      showChoices(false);
      toggle.focus();
    } else if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      showChoices(true);
      const i = options.indexOf(event.target);
      const down = event.key === 'ArrowDown';
      options[i < 0 ? (down ? 0 : 1) : 1 - i].focus();
    }
  });
  document.addEventListener('click', event => {
    if (!choices.hidden && !picker.contains(event.target)) showChoices(false);
  });
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) showChoices(false);
  });
  showLanguage();
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* Optional */ }
  // The other deferred scripts finish constructing the page in Vietnamese first.
  document.addEventListener('DOMContentLoaded', () => {
    if (request) return;
    if (query === 'vi' || query === 'en') choose(query, true);
    else if (saved === 'en') choose('en', false);
  }, { once: true });
})();
