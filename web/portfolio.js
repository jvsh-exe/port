/* The portfolio works from a folder, a single HTML file, or the hosted Worker. */
'use strict';

const one = (selector, root=document) => root.querySelector(selector);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];

const hosted =
  document.documentElement.dataset.mode === 'hosted' &&
  /^https?:$/.test(location.protocol);

const portfolioOrigin = hosted
  ? location.origin
  : 'https://jxsh-portfolio.boxylynx16.chatgpt.site';

const make = (tag, text, className) => {
  const element = document.createElement(tag);

  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;

  return element;
};

/* Perth time */

function showTime() {
  const clock = one('#perth-clock');
  const now = new Date();

  clock.dateTime = now.toISOString();

  clock.textContent = now.toLocaleTimeString('en-AU', {
    timeZone: 'Australia/Perth',
    hour: 'numeric',
    minute: '2-digit'
  }) + ' AWST';
}

showTime();
setInterval(showTime, 30000);

one('#print-resume')?.addEventListener('click', () => window.print());

/* Stop videos when the user switches tabs or closes a project. */

one('#experience .filters')?.addEventListener('change', () => {
  all('#experience video').forEach(video => video.pause());
});

all('.case[popover] video').forEach(video => {
  video.closest('[popover]').addEventListener('toggle', event => {
    if (event.newState === 'closed') video.pause();
  });
});

/* Discord bot preview */

const examples = {
  welcome: 'Welcome to the server! Start in #rules, then introduce yourself in #lobby.',
  roles: 'Choose the updates youâ€™d like to receive. You can opt into feature news, community events or both.',
  report: 'Your report is private. Include a message link and a short description so the moderation team can review it.'
};

all('[data-cmd]').forEach(button => {
  button.onclick = () => {
    all('[data-cmd]').forEach(item => {
      item.setAttribute('aria-pressed', item === button);
    });

    one('#bot-result').textContent = examples[button.dataset.cmd];
  };
});

/* Phone system preview */

const flow = {
  start: [
    'Welcome to Techura. Which team would you like to reach?',
    ['1 Â· Support', 'support'],
    ['2 Â· Enquiries', 'enquiries']
  ],

  support: [
    'Is this about an existing request?',
    ['1 Â· Existing request', 'existing'],
    ['2 Â· New issue', 'issue']
  ],

  existing: [
    'Please have your ticket number ready. Youâ€™re joining the support queue.',
    ['Team unavailable', 'offline']
  ],

  issue: [
    'Please tell the team which device is affected and what happened. Connecting you to IT support.',
    ['Team unavailable', 'offline']
  ],

  enquiries: [
    'Please hold while we connect you with business services.',
    ['Team unavailable', 'offline']
  ],

  offline: [
    'The team is away. Leave your name, a contact number and a brief message after the tone.'
  ]
};

function menu(state) {
  const [text, ...options] = flow[state];

  one('#call-state').textContent = text;

  const choices = one('#call-choices');
  choices.replaceChildren();

  if (state !== 'start') {
    options.push(['Start again', 'start']);
  }

  for (const [label, next] of options) {
    const key = make('button', label, 'minor');

    key.onclick = () => {
      menu(next);
      one('button', choices).focus({ preventScroll: true });
    };

    choices.append(key);
  }
}

menu('start');

const bars = one('.waveform');

for (let i = 0; i < 100; i++) {
  const n = make('i');

  n.className = 'pulse-' + Math.round(
    (
      Math.abs(Math.cos(i * .19)) * .42 +
      Math.abs(Math.sin(i * 1.84)) * .3 +
      Math.abs(Math.sin(i * .27)) * .27
    ) * 10
  );

  bars.append(n);
}

/* Skills and knowledge centre search */

function searchable(input, wrapper, callback) {
  const list = all(wrapper + ' details');

  one(input).oninput = event => {
    const q = event.target.value.trim().toLowerCase();

    let matches = 0;

    for (const section of list) {
      const title = one('summary', section)
        .textContent.toLowerCase();

      section.hidden = !section.textContent
        .toLowerCase()
        .includes(q);

      section.open = Boolean(q && !section.hidden);

      if (!section.hidden) matches++;

      all('li', section).forEach(tag => {
        tag.classList.toggle(
          'matched',
          Boolean(
            q &&
            !title.includes(q) &&
            tag.textContent.toLowerCase().includes(q)
          )
        );
      });
    }

    callback(matches, q);
  };
}

const skillButton = one('#toggle-skills');

function updateSkills() {
  const entries = all('.groups details:not([hidden])');

  skillButton.hidden = entries.length === 0;

  skillButton.textContent = entries.every(item => item.open)
    ? 'Collapse all'
    : 'Expand all';
}

searchable('#skill-query', '.groups', (count, q) => {
  one('#skill-result').textContent = !q
    ? ''
    : count
      ? count + ' matching ' + (count === 1 ? 'group' : 'groups')
      : 'No matches. Try â€œDockerâ€, â€œDiscordâ€ or â€œnetworkingâ€.';

  all('.groups>div').forEach(group => {
    group.hidden = !one('details:not([hidden])', group);
  });

  updateSkills();
});

searchable('#guide-query', '.guides', count => {
  one('#guide-empty').hidden = Boolean(count);
});

all('.groups details').forEach(item => {
  item.ontoggle = updateSkills;
});

skillButton.onclick = () => {
  const visible = all('.groups details:not([hidden])');
  const expand = visible.some(item => !item.open);

  visible.forEach(item => item.open = expand);

  updateSkills();
};

/* Portfolio API */

async function request(path, data) {
  const options = {
    cache: 'no-store',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal: AbortSignal.timeout(20000)
  };

  if (data) {
    options.method = 'POST';

    if (hosted) {
      options.headers = {
        'Content-Type': 'application/json'
      };

      options.body = JSON.stringify(data);
    } else {
      path = '/api/portable/submit';
      options.body = new URLSearchParams(data);
    }
  }

  const response = await fetch(
    new URL(path, portfolioOrigin),
    options
  );

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new TypeError('Unexpected response');
  }

  const result = await response.json();

  if (!response.ok || result.error) {
    throw Error(result.error || 'Please try again.');
  }

  return result;
}

function formId() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(16)),
    v => v.toString(16).padStart(2, '0')
  ).join('');
}

function alternateSend(data) {
  const alternate = make('form');

  alternate.action = portfolioOrigin + '/forms/send';
  alternate.method = 'post';
  alternate.target = '_blank';
  alternate.rel = 'noopener noreferrer';

  for (const [name, value] of Object.entries(data)) {
    const field = make('input');

    field.type = 'hidden';
    field.name = name;
    field.value = value;

    alternate.append(field);
  }

  document.body.append(alternate);
  alternate.submit();
  alternate.remove();
}

async function photoData(file) {
  if (!file?.size) return '';

  if (
    file.size > 3 * 1024 * 1024 ||
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  ) {
    throw Error('Choose a JPEG, PNG or WebP up to 3 MB.');
  }

  const img = await createImageBitmap(file);
  const canvas = document.createElement('canvas');

  canvas.width = canvas.height = 160;

  const ctx = canvas.getContext('2d');
  const side = Math.min(img.width, img.height);

  ctx.fillStyle = '#152333';
  ctx.fillRect(0, 0, 160, 160);

  ctx.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    160,
    160
  );

  img.close();

  return canvas.toDataURL('image/jpeg', .83);
}

/* Contact and review forms */

for (const form of [one('#contact-form'), one('#review-form')]) {
  const review = form.id === 'review-form';
  const action = one('[type="submit"]', form);
  const feedback = one('.form-response', form);
  const controls = all('input,textarea,select', form);
  const original = action.textContent;

  let requestId = '';

  action.disabled = false;

  form.oninput = event => {
    event.target.setCustomValidity('');
    feedback.replaceChildren();
    requestId = '';
  };

  form.onsubmit = async event => {
    event.preventDefault();

    if (action.disabled) return;

    const fields = Object.fromEntries(new FormData(form));

    for (const key of ['name', 'body', 'topic']) {
      if (fields[key].trim().length < (key === 'body' ? 10 : 1)) {
        const input = form.elements.namedItem(key);

        input.setCustomValidity(
          key === 'body'
            ? 'Write at least ten characters.'
            : 'Please fill in this field.'
        );

        input.reportValidity();
        return;
      }
    }

    const { photo, ...data } = fields;

    data.kind = review ? 'review' : 'message';
    data.consent = fields.consent === 'on';

    action.disabled = true;
    action.textContent = review ? 'Submittingâ€¦' : 'Sendingâ€¦';

    feedback.replaceChildren();

    controls.forEach(control => control.disabled = true);

    let ready = false;

    try {
      data.avatar = await photoData(photo);
      data.requestId = requestId ||= formId();

      ready = true;

      const saved = await request('/api/submit', data);

      if (saved.ok !== true) {
        throw new TypeError('Unconfirmed submission');
      }

      form.reset();
      requestId = '';

      feedback.dataset.state = 'sent';

      feedback.textContent = review
        ? 'Review received. Iâ€™ll check it before it appears here.'
        : 'Message sent. Itâ€™s in my private inbox.';

    } catch (error) {
      feedback.dataset.state = 'error';

      if (
        ready &&
        ['TypeError', 'TimeoutError', 'AbortError', 'SyntaxError']
          .includes(error.name)
      ) {
        feedback.textContent =
          'I couldnâ€™t confirm delivery. Your text is still here. Check your connection and try again.';

        const alternate = make(
          'button',
          'Send in a new tab',
          'minor'
        );

        alternate.type = 'button';
        alternate.onclick = () => alternateSend(data);

        feedback.append(alternate);
      } else {
        feedback.textContent =
          error.message || 'Unable to send. Please try again.';
      }

    } finally {
      controls.forEach(control => control.disabled = false);

      action.disabled = false;
      action.textContent = original;
    }
  };
}

/* Reviews */

function entry(item) {
  const card = make('article', undefined, 'entry');
  const who = make('div', undefined, 'who');

  let icon = make(
    'span',
    item.name.slice(0, 1).toUpperCase(),
    'initial'
  );

  if (item.avatar?.startsWith('data:image/jpeg;base64,')) {
    icon = make('img', undefined, 'initial');
    icon.alt = '';
    icon.src = item.avatar;
  }

  const name = make('div');

  name.append(
    make('strong', item.name),
    make('small', item.topic)
  );

  who.append(icon, name);
  card.append(who);

  if (item.stars) {
    const stars = make(
      'div',
      'â˜…'.repeat(item.stars),
      'score'
    );

    stars.setAttribute(
      'aria-label',
      item.stars + ' out of 5 stars'
    );

    card.append(stars);
  }

  card.append(make('p', item.body, 'copy'));

  return card;
}

let reviewPage = 0;

const more = one('#more-reviews');

async function loadReviews(append = false) {
  more.disabled = true;

  try {
    const current = append ? reviewPage + 1 : 0;

    const result = await request(
      '/api/reviews?page=' + current
    );

    const feed = one('#review-feed');

    if (!append) feed.replaceChildren();

    result.reviews.forEach(item => {
      feed.append(entry(item));
    });

    reviewPage = current;
    more.hidden = !result.more;

    one('#review-note').hidden = Boolean(feed.children.length);

  } catch {
    const note = one('#review-note');

    note.hidden = false;
    note.textContent =
      'Reviews are temporarily unavailable. Please try again later.';

  } finally {
    more.disabled = false;
  }
}

more.onclick = () => loadReviews(true);

loadReviews();

/* Project walkthroughs */

for (const example of all('.walkthrough')) {
  const controls = all('button[aria-controls]', example);

  for (const button of controls) {
    button.addEventListener('click', () => {
      for (const control of controls) {
        const active = control === button;

        control.setAttribute('aria-pressed', String(active));

        document.getElementById(
          control.getAttribute('aria-controls')
        ).hidden = !active;
      }
    });
  }
}

/* Discord, Roblox and Spotify */

(function presence() {
  const userId = '1583537522330574879';

  const robloxEndpoint =
    location.origin === 'http://127.0.0.1:4174'
      ? new URL('/api/roblox', location.origin)
      : null;

  const hero = one('.hero-body');
  const heading = one('.hero-body h1');

  if (!heading || one('#discord-presence')) return;

  const css = `
    .presence-row,
    #discord-presence,
    .live-label,
    .live-foot {
      display: flex;
      align-items: center;
      gap: .5rem;
    }

    .presence-row {
      flex-wrap: wrap;
      gap: .45rem 1.3rem;
    }

    #discord-presence {
      font: 550 .9rem/1.6 Inter, sans-serif;
      color: #e7f1fc;
      padding-block: .22rem;
      letter-spacing: 0;
    }

    #discord-presence .icon {
      width: 1.15rem;
      height: 1.15rem;
    }

    #discord-presence:hover {
      color: #9ddaff;
    }

    .live-dot {
      width: .52rem;
      height: .52rem;
      background: currentColor;
      border-radius: 50%;
      margin-left: .22rem;
      box-shadow: 0 0 0 4px color-mix(
        in srgb,
        currentColor 14%,
        transparent
      );
    }

    .live-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: min(100%, 37rem);
      gap: .85rem;
      margin-top: 1.8rem;
    }

    .live-card {
      display: grid;
      grid-template-columns: 4.25rem minmax(0, 1fr);
      align-items: center;
      gap: .85rem;
      min-width: 0;
      min-height: 6.5rem;
      padding: .88rem 1rem;
      border: 1px solid #e3f1ff25;
      border-radius: 1rem;
      background:
        linear-gradient(
          110deg,
          var(--wash),
          transparent 76%
        ),
        #091523e6;
      box-shadow:
        inset 0 1px #ffffff08,
        0 5px 16px #030b1521;
      color: #f6f9ff;
      line-height: 1.25;
      text-align: left;
    }

    .live-card[hidden],
    .live-cards[hidden],
    .live-foot[hidden] {
      display: none;
    }

    .live-game {
      --tint: #8dcaff;
      --wash: #357dec22;
    }

    .live-music {
      --tint: #64eaa0;
      --wash: #1ca76518;
    }

    .live-music[href]:hover {
      border-color: #64eaa070;
    }

    .live-art {
      display: grid;
      place-items: center;
      overflow: hidden;
      aspect-ratio: 1;
      width: 100%;
      border-radius: .68rem;
      color: var(--tint);
      background:
        linear-gradient(
          145deg,
          var(--wash),
          #0a1726
        );
      box-shadow: inset 0 0 0 1px #ffffff15;
      font-size: 1.65rem;
    }

    .live-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .live-art[data-app] {
      background: linear-gradient(
        135deg,
        #3558ae,
        #111e3c
      );
    }

    .live-art[data-app] img {
      width: 77%;
      height: 77%;
      object-fit: contain;
    }

    .live-art i {
      width: 52%;
      height: 52%;
      transform: rotate(14deg);
      border: .76rem solid white;
    }

    .live-copy {
      min-width: 0;
    }

    .live-label {
      color: var(--tint);
      font-size: .69rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .085em;
      gap: .36rem;
    }

    .live-label svg {
      width: .96rem;
      height: .96rem;
      flex-shrink: 0;
    }

    .live-music[href] .live-label::after {
      content: '\u2197';
      margin-left: auto;
      font-size: .8rem;
    }

    .live-title,
    .live-note {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .live-title {
      font-size: 1rem;
      font-weight: 650;
      letter-spacing: -.025em;
      margin: .29rem 0 .14rem;
    }

    .live-game .live-title {
      line-height: 1.27;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    .live-note {
      font-size: .8rem;
      color: #bfcedf;
    }

    .live-foot {
      font-size: .72rem;
      color: #cbd8e8;
      gap: .4rem;
      margin-top: .36rem;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0;
    }

    .live-game .live-foot {
      color: #a4d6ff;
    }

    .live-game .live-foot::before {
      content: '';
      width: .75rem;
      height: .75rem;
      border: 1px solid currentColor;
      border-radius: 50%;
      background:
        linear-gradient(currentColor, currentColor)
          50% 28% / 1px 36% no-repeat,
        linear-gradient(currentColor, currentColor)
          69% 55% / 28% 1px no-repeat;
    }

    .live-rail {
      flex: 1;
      height: 4px;
      background: #ffffff30;
      overflow: hidden;
      border-radius: 4px;
    }

    .live-fill {
      display: block;
      background: var(--tint);
      height: 100%;
      border-radius: 4px;
    }

    @media (min-width: 46rem) {
      .hero-body:has(.live-cards:not([hidden])) {
        padding-block: 2.25rem 2.75rem;
      }
    }

    @media (max-width: 41rem) {
      .live-cards {
        grid-template-columns: minmax(0, 1fr);
        gap: .6rem;
        margin-top: 1.25rem;
        width: min(100%, 23rem);
      }

      .live-card {
        grid-template-columns: 3.6rem minmax(0, 1fr);
        padding: .7rem .86rem;
        min-height: 5.55rem;
      }

      .live-title {
        font-size: .94rem;
        margin: .16rem 0 .08rem;
      }

      .live-foot {
        margin-top: .23rem;
      }
    }

    .hero-body .live-cards { display:flex !important; flex-direction:column; width:min(100%,390px); gap:0; padding:8px 16px; border:1px solid #ffffff18; border-radius:14px; background:#080c12c9; backdrop-filter:blur(18px); }
    .hero-body .live-cards[hidden], .hero-body .live-card[hidden] { display:none !important; }
    .hero-body .live-card { display:grid !important; grid-template-columns:48px minmax(0,1fr); gap:12px; min-height:0; padding:12px 0; margin:0; border:0; border-bottom:1px solid #ffffff12; border-radius:0; background:transparent; box-shadow:none; }
    .hero-body .live-card:last-child { border-bottom:0; }
    .hero-body .live-art { width:48px; height:48px; border-radius:7px; }
    .hero-body .live-label { font-size:10px; }
    .hero-body .live-title { font-size:14px; margin:3px 0; }
    .hero-body .live-note { font-size:12px; }
    .hero-body .live-foot { font-size:10px; }
    .hero-body .live-custom { order:10; grid-template-columns:18px minmax(0,1fr); }
    .hero-body .live-custom .live-art { width:18px; height:18px; font-size:12px; background:transparent; }
    .hero-body .live-custom .live-label, .hero-body .live-custom .live-note { display:none; }
    .hero-body .live-custom .live-title { font-size:11px; font-weight:400; color:#aab6c4; }
  `;

  if (
    'adoptedStyleSheets' in document &&
    'replaceSync' in CSSStyleSheet.prototype
  ) {
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(css);

    document.adoptedStyleSheets = [
      ...document.adoptedStyleSheets,
      sheet
    ];
  } else {
    document.head.append(make('style', css));
  }

  document.head.append(make('style', `
    .hero-body .live-cards { display:flex !important; flex-direction:column; width:min(100%,390px); gap:0; padding:8px 16px; border:1px solid #ffffff18; border-radius:14px; background:#080c12c9; backdrop-filter:blur(18px); }
    .hero-body .live-cards[hidden], .hero-body .live-card[hidden] { display:none !important; }
    .hero-body .live-card { display:grid !important; grid-template-columns:48px minmax(0,1fr); gap:12px; min-height:0; padding:12px 0; margin:0; border:0; border-bottom:1px solid #ffffff12; border-radius:0; background:transparent; box-shadow:none; }
    .hero-body .live-card:last-child { border-bottom:0; }
    .hero-body .live-art { width:48px; height:48px; border-radius:7px; }
    .hero-body .live-label { font-size:10px; }
    .hero-body .live-title { font-size:14px; margin:3px 0; }
    .hero-body .live-note { font-size:12px; }
    .hero-body .live-foot { font-size:10px; }
    .hero-body .live-custom { order:10; grid-template-columns:18px minmax(0,1fr); }
    .hero-body .live-custom .live-art { width:18px; height:18px; font-size:12px; background:transparent; }
    .hero-body .live-custom .live-label, .hero-body .live-custom .live-note { display:none; }
    .hero-body .live-custom .live-title { font-size:11px; font-weight:400; color:#aab6c4; }
`));

  /* Discord status */

  const row = make('div', undefined, 'presence-row');
  const link = make('a');

  link.id = 'discord-presence';
  link.href = 'https://discord.com/users/' + userId;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  link.setAttribute('aria-live', 'polite');

  const icon = one('.socials use[href="#discord"]')
    ?.closest('svg');

  if (icon) link.append(icon.cloneNode(true));

  const dot = make('span', undefined, 'live-dot');
  const status = make('span');
  const arrow = make('span', '\u2197');

  arrow.setAttribute('aria-hidden', 'true');

  link.append('Discord', dot, status, arrow);

  const availability = one('.availability', hero);

  if (availability?.textContent.trim()) {
    row.append(availability);
  }

  row.append(link);
  heading.before(row);

  /* Activity cards */

  const cards = make('div', undefined, 'live-cards');

  cards.hidden = true;
  hero.append(cards);

  function card(kind, label, drawing) {
    const box = make(
      kind === 'music' ? 'a' : 'div',
      undefined,
      'live-card live-' + kind
    );

    const art = make('span', undefined, 'live-art');

    art.setAttribute('aria-hidden', 'true');

    const copy = make('span', undefined, 'live-copy');
    const top = make('span', undefined, 'live-label');

    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );

    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');

    svg.innerHTML = drawing;

    top.append(svg, label);

    const title = make('strong', undefined, 'live-title');
    const note = make('span', undefined, 'live-note');
    const foot = make('span', undefined, 'live-foot');

    copy.append(top, title, note, foot);
    box.append(art, copy);
    cards.append(box);

    return {
      box,
      art,
      title,
      note,
      foot
    };
  }

  const game = card(
    'game',
    'Playing',
    '<path d="M8 6h8c3 0 4 2 5 6l1 5c.5 3-2.5 4-4 2l-3-3H9l-3 3c-1.5 2-4.5 1-4-2l1-5c1-4 2-6 5-6ZM6 11h4m-2-2v4m7-1h.1m2-2h.1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  );

  const music = card(
    'music',
    'Spotify',
    '<circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M5 9q7-2.5 14 1M6 12.5q6-2 12 1M7 16q5-1.5 10 1" stroke="#0a1920" stroke-width="1.9" fill="none" stroke-linecap="round"/>'
  );

  music.box.target = '_blank';
  music.box.rel = 'noopener noreferrer';

  const position = make('span');
  const duration = make('span');
  const rail = make('span', undefined, 'live-rail');
  const fill = make('span', undefined, 'live-fill');

  rail.setAttribute('role', 'progressbar');
  rail.setAttribute('aria-label', 'Spotify playback');

  rail.append(fill);
  music.foot.append(position, rail, duration);

  /* Roblox activity detection */

  const appIcon =
    'https://cdn.discordapp.com/app-icons/363445589247131668/f2b60e350a2097289b3b0b877495e55f.png?size=128';

  const raw = value =>
    typeof value === 'string' ? value.trim() : '';

  const brand =
    /^(?:roblox(?: (?:player|app|client))?|bloxstrap|corestrap)$/i;

  const named =
    /^(?:Roblox\s*[:|â€“â€”-]\s*(.+)|(.+?)\s+(?:on|[-â€“â€”|])\s+Roblox)$/i;

  function roblox(a) {
    return (
      a?.application_id === '363445589247131668' ||
      brand.test(raw(a?.name)) ||
      named.test(raw(a?.name)) ||
      /(?:^|[/.])rbxcdn\.com\//i.test(
        raw(a?.assets?.large_image)
      ) ||
      /^roblox$/i.test(raw(a?.assets?.small_text))
    );
  }

  function safeTitle(value) {
    if (/^playing as /i.test(raw(value))) return '';

    const text = raw(value)
      .replace(
        /^(?:playing(?:\s*[:\-]\s*|\s+)|experience\s*:\s*)/i,
        ''
      )
      .replace(/\s+on Roblox$/i, '')
      .trim();

    if (!text || text.length > 160 || brand.test(text)) {
      return '';
    }

    if (
      /^(?:in (?:a |an |the )?(?:game|menu|app|experience|lobby)|main menu|home|browsing|online|playing|unknown|in-game|connecting|loading|joining|idle|away|offline|website)[.â€¦]*$/i.test(text)
    ) {
      return '';
    }

    if (
      /^(?:by |@|server(?:\s|:)|playing as |private server|public server|joining |loading |connected to |in a server|join me)/i.test(text)
    ) {
      return '';
    }

    if (
      /https?:|roblox:|discord\.gg|(?:place|instance|game|job)id[=:]|[\r\n\u0000-\u001f]|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-/i.test(text)
    ) {
      return '';
    }

    return text;
  }

  function experience(a) {
    if (!roblox(a)) return '';

    const label = raw(a.name);
    const match = named.exec(label);

    const fromName = match
      ? match[1] || match[2]
      : label;

    const hints = [
      raw(a.details),
      raw(a.state),
      raw(a.assets?.large_text)
    ];

    const explicit = hints
      .filter(s => /^(?:playing\s+|experience\s*:)/i.test(s))
      .map(safeTitle)
      .find(Boolean);

    return (
      safeTitle(fromName) ||
      explicit ||
      safeTitle(a.details) ||
      safeTitle(a.assets?.large_text)
    );
  }

  function selectGame(activities) {
    const games = (
      Array.isArray(activities) ? activities : []
    ).filter(a =>
      a?.type === 0 &&
      raw(a.name) &&
      true
    );

    const candidates = games.filter(roblox).map(activity => ({
      activity,
      title: experience(activity),
      image: gameImage(activity)
    }));

    const best =
      candidates.find(c => c.title && c.image) ||
      candidates.find(c => c.title) ||
      candidates.find(c => c.image) ||
      candidates[0];

    if (!best) {
      const activity = games[0];

      return activity && {
        title: activity.name,
        image: gameImage(activity),
        start: ms(activity.timestamps?.start)
      };
    }

    const same = candidates.filter(
      c => !c.title || c.title === best.title
    );

    const start =
      ms(best.activity.timestamps?.start) ||
      same
        .map(c => ms(c.activity.timestamps?.start))
        .find(Boolean) ||
      0;

    return {
      roblox: true,
      title: best.title,
      image:
        best.image ||
        same.find(c => c.image)?.image ||
        '',
      start
    };
  }

  /* Game artwork */

  function gameImage(a) {
    const id = a?.application_id;
    const key = a?.assets?.large_image || '';

    if (/^\d+$/.test(id) && /^\d+$/.test(key)) {
      return (
        'https://cdn.discordapp.com/app-assets/' +
        id +
        '/' +
        key +
        '.png?size=128'
      );
    }

    if (/^mp:(external|attachments|app-assets)\//.test(key)) {
      return 'https://media.discordapp.net/' + key.slice(3);
    }

    if (
      /^https:\/\/(?:[a-z0-9-]+\.rbxcdn\.com|cdn\.discordapp\.com|media\.discordapp\.net)\//i.test(key)
    ) {
      return key;
    }

    return '';
  }

  function artwork(item, url, isRoblox = false) {
    const key = JSON.stringify([
      isRoblox,
      url,
      item.title.textContent
    ]);

    if (item.art.dataset.key === key) return;

    item.art.dataset.key = key;

    function load(src) {
      if (item.art.dataset.key !== key) return;

      item.art.toggleAttribute(
        'data-app',
        isRoblox && (!src || src === appIcon)
      );

      if (!src) {
        item.art.replaceChildren(
          isRoblox
            ? make('i')
            : item === music
              ? 'â™«'
              : item.title.textContent[0] || 'â€¢'
        );

        return;
      }

      const img = make('img');

      img.alt = '';
      img.referrerPolicy = 'no-referrer';

      img.onerror = () => {
        if (item.art.firstChild === img) {
          load(
            isRoblox && src !== appIcon
              ? appIcon
              : ''
          );
        }
      };

      item.art.replaceChildren(img);
      img.src = src;
    }

    load(url || (isRoblox ? appIcon : ''));
  }

  /* Render current game */

  function renderGame(current) {
    game.box.hidden = !current;

    gameStart = current?.start || 0;

    if (gameStart > Date.now()) gameStart = 0;

    game.foot.hidden = !gameStart;

    if (!current) {
      game.title.textContent = '';
      game.note.textContent = '';
      game.foot.textContent = '';

      game.box.removeAttribute('title');
      game.art.replaceChildren();

      delete game.art.dataset.key;

      return;
    }

    const isExperience = current.roblox && current.title;
    const label = current.title || 'Roblox';

    game.title.textContent = label;

    game.box.title =
      label + (isExperience ? ' on Roblox' : '');

    const since = gameStart
      ? new Date(gameStart).toLocaleTimeString('en-AU', {
          timeZone: 'Australia/Perth',
          hour: 'numeric',
          minute: '2-digit'
        })
      : '';

    game.note.textContent = isExperience
      ? 'Roblox'
      : since
        ? 'Since ' + since + ' AWST'
        : '';

    artwork(game, current.image, current.roblox);
  }

  /* Roblox helper data */

  function extraGame(source, current) {
    const title = safeTitle(source?.name);

    if (!title) return null;

    const image =
      /^https:\/\/(?:[a-z0-9-]+\.)+rbxcdn\.com\//i.test(
        raw(source.icon)
      )
        ? source.icon
        : '';

    const start = ms(source.since);

    return {
      ...current,
      title,
      image: image || current.image,
      start:
        start && start <= Date.now()
          ? start
          : current.start
    };
  }

  function sharedGame(value, current) {
    if (typeof value !== 'string' || value.length > 2048) {
      return null;
    }

    try {
      const data = JSON.parse(value);
      const updated = ms(data?.updated);

      if (
        !updated ||
        updated < Date.now() - 65000 ||
        updated > Date.now() + 10000 ||
        (current.start && updated < current.start - 10000)
      ) {
        return null;
      }

      return extraGame(data, current);

    } catch {
      return null;
    }
  }

  let lookup;
  let previous;
  let lookupKey;

  function showGame(current, publicGame) {
    lookup?.abort();
    lookup = null;

    const shared =
      current?.roblox &&
      !current.title &&
      sharedGame(publicGame, current);

    if (
      !current?.roblox ||
      current.title ||
      shared ||
      !robloxEndpoint
    ) {
      previous = lookupKey = null;

      renderGame(shared || current);
      return;
    }

    const key = current.start || 'untimed';

    if (
      key !== lookupKey ||
      !previous ||
      Date.now() - previous.time > 30000
    ) {
      previous = null;
    }

    lookupKey = key;

    renderGame(previous?.result || current);

    const request = lookup = new AbortController();

    const timeout = setTimeout(
      () => request.abort(),
      6500
    );

    fetch(robloxEndpoint, {
      signal: request.signal,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer'
    })
      .then(res => {
        return res.ok &&
          res.headers.get('content-type')?.includes('application/json')
          ? res.json()
          : null;
      })

      .then(data => {
        if (
          lookup !== request ||
          request.signal.aborted
        ) {
          return;
        }

        const result = extraGame(data, current);

        previous = result
          ? {
              time: Date.now(),
              result
            }
          : null;

        renderGame(previous?.result || current);
      })

      .catch(() => {
        if (lookup !== request) return;

        previous = null;
        renderGame(current);
      })

      .finally(() => {
        clearTimeout(timeout);

        if (lookup === request) {
          lookup = null;
        }
      });
  }

  /* Timestamp formatting */

  function ms(value) {
    const n = Number(value);

    if (!Number.isFinite(n) || n <= 0) {
      return 0;
    }

    return n < 1e11 ? n * 1000 : n;
  }

  function clock(value) {
    const s = Math.max(
      0,
      Math.floor(value / 1000)
    );

    const pad = n => String(n).padStart(2, '0');
    const m = Math.floor(s / 60);

    return (
      m >= 60
        ? Math.floor(m / 60) + ':' + pad(m % 60)
        : m
    ) + ':' + pad(s % 60);
  }

  /* Discord status colours */

  const states = new Map([
    ['online', ['Online', '#43d695']],
    ['idle', ['Idle', '#ffc65a']],
    ['dnd', ['Do Not Disturb', '#ff646c']],
    ['offline', ['Offline', '#aab6c4']]
  ]);

  let gameStart;
  let start;
  let end;
  let ticker;
  let timer;
  let pending;

  /* Live game timer and Spotify progress */

  function tick() {
    const now = Date.now();

    if (gameStart) {
      game.foot.textContent =
        clock(now - gameStart) + ' elapsed';
    }

    for (const item of extraCards) {
      if (item.progress) {
        const elapsed = Math.max(0, Math.min(now - item.started, item.ended - item.started));
        item.time.textContent = clock(elapsed);
        item.progress.style.width = (100 * elapsed / (item.ended - item.started)) + '%';
        continue;
      }
      if (item.started) item.foot.textContent = item.ended > item.started
        ? clock(Math.min(now - item.started, item.ended - item.started)) + ' / ' + clock(item.ended - item.started)
        : clock(now - item.started) + ' elapsed';
    }
    if (!start || end <= start) return;

    const elapsed = Math.min(
      end - start,
      Math.max(0, now - start)
    );

    position.textContent = clock(elapsed);

    const pct = 100 * elapsed / (end - start);

    fill.style.width = pct + '%';

    rail.setAttribute(
      'aria-valuenow',
      String(Math.round(pct))
    );

    if (now >= end) {
      music.box.hidden = true;
      cards.hidden = game.box.hidden && !extraCards.length;

      start = end = 0;

      if (!pending) refresh();
    }
  }

  /* Additional Discord activities */
  const extraCards = [];
  function renderActivities(data, primary) {
    extraCards.splice(0).forEach(item => item.box.remove());
    const labels = {0: 'Playing', 1: 'Streaming', 2: 'Listening', 3: 'Watching', 4: 'Custom status', 5: 'Competing'};
    let skippedPrimary = false;
    for (const activity of data?.activities || []) {
      if (!activity || !activity.name) continue;
      if (activity.name === 'Spotify' && data.listening_to_spotify) continue;
      if (!skippedPrimary && primary && activity.type === 0 &&
          (primary.roblox ? roblox(activity) : activity.name === primary.title)) {
        skippedPrimary = true;
        continue;
      }
      const item = card(activity.type === 2 ? 'music' : 'game', labels[activity.type] || 'Activity',
        '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/>');
      item.title.textContent = activity.type === 4
        ? [activity.emoji?.name, activity.state].filter(Boolean).join(' ') || 'Custom status'
        : activity.type === 2 ? (activity.details || activity.name) : activity.name;
      item.box.classList.toggle('live-custom', activity.type === 4);
      item.note.textContent = activity.type === 4 ? '' :
        activity.type === 2 ? [...new Set([activity.state, activity.name].filter(Boolean))].join(' Â· ') : [activity.details, activity.state].filter(Boolean).join(' Â· ');
      item.started = ms(activity.timestamps?.start);
      item.ended = ms(activity.timestamps?.end);
      item.foot.hidden = !item.started;
      if (activity.type === 4) {
        item.art.replaceChildren();
        item.title.textContent = activity.state || '';
        if (activity.emoji?.id && /^\d+$/.test(activity.emoji.id)) {
          const emoji = make('img');
          emoji.src = `https://cdn.discordapp.com/emojis/${activity.emoji.id}.${activity.emoji.animated ? 'gif' : 'png'}`;
          emoji.alt = activity.emoji.name || '';
          emoji.onerror = () => item.art.replaceChildren('ðŸ’¬');
          item.art.append(emoji);
        } else {
          item.art.textContent = activity.emoji?.name || 'ðŸ’¬';
        }
        item.started = item.ended = 0;
        item.foot.hidden = true;
      } else {
        artwork(item, gameImage(activity));
      }
      if (activity.type === 2 && item.started && item.ended > item.started) {
        item.progress = make('span', undefined, 'live-fill');
        item.rail = make('span', undefined, 'live-rail');
        item.rail.append(item.progress);
        item.time = make('span');
        item.foot.replaceChildren(item.time, item.rail, make('span', clock(item.ended - item.started)));
      }
      extraCards.push(item);
    }
  }

  /* Update Discord, Roblox and Spotify */

  function update(data) {
    clearInterval(ticker);

    const state = states.get(data?.discord_status);

    const label = state
      ? state[0]
      : 'profile';

    if (status.textContent !== label) {
      status.textContent = label;
    }

    dot.hidden = !state;

    if (state) dot.style.color = state[1];

    if (!state) {
      data = null;
    }

    const primary = selectGame(data?.activities);
    renderActivities(data, primary);
    showGame(
      primary,
      data?.kv?.jxsh_roblox
    );

    const track = data?.listening_to_spotify
      ? data.spotify
      : null;

    start = ms(track?.timestamps?.start);
    end = ms(track?.timestamps?.end);

    music.box.hidden =
      !track?.song ||
      Boolean(end && end <= Date.now());

    if (music.box.hidden) {
      start = end = 0;

      music.box.removeAttribute('href');

    } else {
      music.title.textContent = track.song;

      music.note.textContent =
        (track.artist || '').replace(/;\s*/g, ', ');

      music.box.title = [
        track.song,
        music.note.textContent
      ].filter(Boolean).join(' â€” ');

      if (/^[a-zA-Z0-9]+$/.test(track.track_id || '')) {
        music.box.href =
          'https://open.spotify.com/track/' +
          track.track_id;
      } else {
        music.box.removeAttribute('href');
      }

      const art = track.album_art_url || '';

      artwork(
        music,
        /^https:\/\/i\.scdn\.co\/image\/[a-zA-Z0-9]+$/.test(art)
          ? art
          : ''
      );

      music.foot.hidden = !start || end <= start;

      duration.textContent = music.foot.hidden
        ? ''
        : clock(end - start);
    }

    cards.hidden =
      game.box.hidden &&
      music.box.hidden && !extraCards.length;

    tick();

    if (gameStart || extraCards.some(item => item.started) || (start && end > start)) {
      ticker = setInterval(tick, 1000);
    }
  }

  /* Lanyard API */

  async function refresh() {
    clearTimeout(timer);
    pending?.abort();

    if (document.hidden || !navigator.onLine) {
      pending = null;
      update(null);
      return;
    }

    const request = pending = new AbortController();

    const timeout = setTimeout(
      () => request.abort(),
      8000
    );

    try {
      const res = await fetch(
        'https://api.lanyard.rest/v1/users/' + userId,
        {
          signal: request.signal,
          cache: 'no-store',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          redirect: 'error'
        }
      );

      if (!res.ok) {
        throw new Error('Presence unavailable');
      }

      const { success, data } = await res.json();

      if (pending === request) {
        update(
          success &&
          data?.discord_user?.id === userId
            ? data
            : null
        );
      }

    } catch {
      if (pending === request) {
        update(null);
      }

    } finally {
      clearTimeout(timeout);

      if (pending === request) {
        pending = null;
        timer = setTimeout(refresh, 15000);
      }
    }
  }

  update(null);

  document.addEventListener(
    'visibilitychange',
    refresh
  );

  window.addEventListener('online', refresh);
  window.addEventListener('offline', refresh);

  refresh();
})();

/* Footer Discord status and Perth time */

(function footerStatus() {
  const footer = document.getElementById('site-footer');

  if (!footer) return;

  const badge = footer.querySelector('.jx-presence');
  const text = footer.querySelector('.jx-status');
  const local = footer.querySelector('.jx-local-time');
  const year = footer.querySelector('.jx-year');

  const discord = document.getElementById('discord-presence');
  const clock = document.getElementById('perth-clock');

  function syncPresence() {
    const current = discord
      .querySelector('.live-dot + span')
      ?.textContent.trim();

    const states = {
      'Online': 'online',
      'Do Not Disturb': 'dnd',
      'Idle': 'idle',
      'Offline': 'offline'
    };

    const key = states[current] || '';

    badge.dataset.state = key;

    text.textContent = key
      ? current + ' on Discord'
      : 'Discord profile';
  }

  function syncTime() {
    year.textContent = new Intl.DateTimeFormat('en-AU', {
      year: 'numeric',
      timeZone: 'Australia/Perth'
    }).format(new Date());

    if (!clock || !clock.textContent.trim()) return;

    local.textContent = clock.textContent;
    local.dateTime = clock.dateTime;
    local.hidden = false;
  }

  if (discord) {
    syncPresence();

    new MutationObserver(syncPresence).observe(discord, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  syncTime();

  if (clock) {
    new MutationObserver(syncTime).observe(clock, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }
})();
/* Add the Jxsh navigation footer to an existing portfolio.
   Use once, after portfolio.js. No extra requests or account credentials. */
(() => {
  'use strict';
  function attachFooter() {
    const host = document.querySelector('footer#connect');
    if (!host || document.getElementById('site-footer')) return;
    const style = `
/* Jxsh footer. The contact form above it retains the original #connect target. */
footer#connect:has(.jx-base) { padding-bottom: 0; }
.jx-base {
  margin-top: clamp(3.4rem, 6vw, 6rem);
  padding: clamp(3.5rem, 5.22vw, 5rem) 0 1.85rem;
  border-top: 1px solid #1b1b1b;
  background: #000;
  color: #a2a2a2;
  font: 400 .9rem/1.5 Inter, "Segoe UI", sans-serif;
  letter-spacing: -.02em;
}
.jx-bounds { width: min(80%, 74rem); margin-inline: auto; }
.jx-columns {
  display: grid;
  grid-template-columns: 25.5% 19.25% 19.25% minmax(0,1fr);
  gap: 5.05%;
  align-items: start;
}
.jx-columns > * { min-width: 0; }
.jx-brand {
  display: inline-flex;
  gap: .55rem;
  align-items: center;
  font-size: 1.44rem;
  font-weight: 685;
  line-height: 1.1;
  letter-spacing: -.044em;
  color: #fafafa;
}
.jx-brand svg { width: 1.47rem; height: 1.47rem; }
.jx-identity p {
  max-width: 34ch;
  margin: 1rem 0 1.35rem;
  font-size: .965rem;
  line-height: 1.46;
  color: #a5a5a5;
  letter-spacing: -.02em;
  text-wrap: pretty;
}
.jx-presence, .jx-social, .jx-bottom, .jx-bottom > div { display: flex; align-items: center; }
.jx-presence {
  width: fit-content;
  min-height: 2.08rem;
  max-width: 100%;
  gap: .55rem;
  background: #181818;
  border-radius: 2rem;
  padding: .43rem .78rem;
  color: #bcbcbc;
  font-size: .815rem;
  line-height: 1.35;
}
.jx-dot {
  width: .5rem;
  height: .5rem;
  border-radius: 50%;
  flex: none;
  background: #989898;
}
.jx-presence[data-state="online"] .jx-dot { background: #38cc6a; box-shadow: 0 0 0 3px #162e1d; }
.jx-presence[data-state="idle"] .jx-dot { background: #f1b34a; }
.jx-presence[data-state="dnd"] .jx-dot { background: #ef6666; }
.jx-social { margin-top: 1.36rem; gap: .56rem; }
.jx-social a {
  display: grid;
  place-items: center;
  width: 2.36rem;
  height: 2.36rem;
  border-radius: 50%;
  color: #adadad;
  background: #171717;
}
.jx-social .icon { width: 1.08rem; height: 1.08rem; }
.jx-social a:first-child .icon { width: 1.17rem; height: 1.17rem; }
.jx-columns nav { display: flex; flex-direction: column; align-items: flex-start; }
.jx-columns h3 {
  margin: 0 0 .72rem;
  font-size: .875rem;
  font-weight: 645;
  line-height: 1.42;
  color: #efefef;
  letter-spacing: -.025em;
}
.jx-columns nav :is(a,button) {
  margin: 0;
  border: 0;
  padding: .33rem 0;
  background: none;
  color: #999;
  font: inherit;
  line-height: 1.45;
  text-align: left;
  letter-spacing: inherit;
  text-underline-offset: .19rem;
}
.jx-base a:hover, .jx-columns nav button:hover { color: #fff; }
.jx-base :is(.jx-social a,.jx-presence):hover { background: #252525; }
.jx-columns nav :is(a,button):hover, .jx-bottom a:hover { text-decoration: underline; }
.jx-base :focus-visible { outline: 2px solid #fff; outline-offset: 4px; }
.jx-watermark {
  display: block;
  width: 72%;
  margin: clamp(2.7rem, 5.3vw, 4.75rem) auto 1.15rem;
  overflow: visible;
  pointer-events: none;
  user-select: none;
}
.jx-bottom {
  color: #909090;
  font-size: .77rem;
  line-height: 1.55;
  justify-content: space-between;
  gap: .65rem 2rem;
  flex-wrap: wrap;
}
.jx-bottom > div { flex-wrap: wrap; }
.jx-bottom > div > * + *::before { content: "Â·"; margin-inline: .36rem; color: #747474; }
.jx-bottom time { font-variant-numeric: tabular-nums; }
.jx-bottom a { color: #b3b3b3; text-underline-offset: .2rem; }
@media (max-width: 66rem) {
  .jx-bounds { width: 88%; }
  .jx-columns { grid-template-columns: 28% 16% 22% minmax(0,1fr); gap: 4%; }
  .jx-identity p { font-size: .92rem; }
}
@media (max-width: 53rem) {
  .jx-columns { grid-template-columns: 1fr 1.2fr 1fr; gap: 2.6rem 5%; }
  .jx-identity { grid-column: 1/-1; }
  .jx-identity p { max-width: 45ch; }
  .jx-watermark { width: 88%; }
  .jx-bottom { font-size: .74rem; }
}
@media (max-width: 38rem) {
  .jx-base { padding-block: 2.8rem 1.65rem; }
  .jx-columns { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 2.25rem 5%; }
  .jx-identity p { margin-block: .8rem 1.05rem; }
  .jx-social { margin-top: 1rem; }
  .jx-columns nav:last-child { grid-column: 1/-1; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 0 5%; }
  .jx-columns nav:last-child h3 { grid-column: 1/-1; }
  .jx-columns nav :is(a,button) { padding-block: .44rem; font-size: .875rem; width: fit-content; }
  .jx-watermark { width: 98%; margin-block: 2.8rem 1.65rem; }
  .jx-bottom { flex-direction: column; align-items: start; }
}
@media (max-width: 22rem) {
  .jx-columns h3, .jx-columns nav :is(a,button) { font-size: .81rem; }
  .jx-bottom { font-size: .7rem; }
}
@media (forced-colors: active) {
  .jx-watermark { display: none; }
  .jx-bottom { margin-top: 2rem; }
  .jx-dot { border: 1px solid CanvasText; }
}
`;
    if ('adoptedStyleSheets' in document && 'replaceSync' in CSSStyleSheet.prototype) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(style);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } else {
      const stylesheet = document.createElement('style');
      stylesheet.textContent = style;
      document.head.append(stylesheet);
    }
    const template = document.createElement('template');
    template.innerHTML = `
    <div class="jx-base" id="site-footer">
      <div class="jx-bounds">
        <div class="jx-columns">
          <div class="jx-identity">
            <a class="jx-brand" href="#home" aria-label="Jxsh home">
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path fill="currentColor" d="M17 4h24l-.9 3c-4 .4-5.1.9-6 5.1l-4.3 20C28 41 22 45 13 45 5.5 45 2 42 2 38.5c0-3.5 3.6-5.9 7-4.6 2.1.9 1.2 6.8 4.8 6.8 3.1 0 4.8-3 6.1-9.5l4.8-22c.7-3.1-.4-3.9-8.4-3.9Z"/>
                <circle cx="40" cy="39" r="4.7" fill="currentColor"/>
              </svg>
              Jxsh
            </a>
            <p>Iâ€™m Jxsh, based in Perth. I run Techura Group and build Discord tools with the team at Flare Systems.</p>
            <a class="jx-presence" href="https://discord.com/users/1583537522330574879" target="_blank" rel="noopener noreferrer">
              <span class="jx-dot" aria-hidden="true"></span><span class="jx-status">Discord profile</span>
            </a>
            <div class="jx-social">
              <a href="https://discord.com/users/1583537522330574879" aria-label="My Discord profile" title="Discord" target="_blank" rel="noopener noreferrer"><svg class="icon" aria-hidden="true"><use href="#discord"/></svg></a>
              <a href="#connect" aria-label="Send me a message" title="Send a message"><svg class="icon" aria-hidden="true"><use href="#mail"/></svg></a>
            </div>
          </div>
          <nav aria-label="Portfolio">
            <h3>Portfolio</h3>
            <a href="#projects">Projects</a>
            <a href="#about">About me</a>
            <a href="#experience">Experience</a>
            <a href="#timeline">Timeline</a>
            <a href="#skills">Skills</a>
            <a href="#reviews">Reviews</a>
            <button type="button" popovertarget="resume">RÃ©sumÃ©</button>
          </nav>
          <nav aria-label="Work and community">
            <h3>Work &amp; community</h3>
            <a href="https://techurasolutions.co">Techura Group</a>
            <a href="https://flaresystems.xyz/">Flare Systems</a>
            <a href="https://www.goshackathon.au/">GoSHackathon</a>
            <a href="https://www.disruptiveforce.org/">Disruptive Force</a>
            <a href="https://github.com/jvsh-exe">GitHub</a>
          </nav>
          <nav aria-label="Connect">
            <h3>Connect</h3>
            <a href="#connect">Send a message</a>
            <a href="https://discord.com/users/1583537522330574879">Discord</a>
            <a href="https://discord.gg/ENqF9NgKkF">Flare community</a>
            <button type="button" popovertarget="write-review">Write a review</button>
            <a href="#questions">FAQ</a>
          </nav>
        </div>
        <svg class="jx-watermark" viewBox="0 0 960 300" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="jx-ink" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="302">
              <stop stop-color="#222"/>
              <stop offset=".47" stop-color="#161616"/>
              <stop offset=".80" stop-color="#0a0a0a"/>
              <stop offset="1" stop-color="#000"/>
            </linearGradient>
          </defs>
          <g fill="url(#jx-ink)">
            <ellipse cx="108" cy="32" rx="38" ry="32"/>
            <path d="M72 77h72v128c0 68-30 94-106 94H1v-56h27c31 0 44-10 44-39z"/>
            <path d="M151 77h88l49 57 49-57h84l-92 97 96 101h-90l-52-61-53 61h-85l96-101z"/>
            <path d="M663 139h-70c-3-15-20-23-49-23-30 0-46 6-46 17 0 12 14 15 52 19l27 3c68 7 93 24 93 59 0 44-46 67-128 67-79 0-124-26-126-72h71c3 18 22 27 57 27 34 0 53-6 53-18 0-11-14-15-53-20l-31-3c-61-6-88-23-88-59 0-41 46-65 121-65 71 0 114 25 117 68Z"/>
            <path d="M681 6h73v101c21-24 50-36 91-36 72 0 113 37 113 101v103h-74v-96c0-35-19-53-58-53-46 0-72 23-72 63v86h-73z"/>
          </g>
        </svg>
        <div class="jx-bottom">
          <span>Copyright Â© <span class="jx-year">2026</span> Jxsh. All rights reserved.</span>
          <div><span>Perth, WA</span><time class="jx-local-time" hidden></time><a href="#home">Back to top</a></div>
        </div>
      </div>
    </div>`;
    const body = template.content;
    for (const button of body.querySelectorAll('[popovertarget]')) {
      if (!document.getElementById(button.getAttribute('popovertarget'))) button.remove();
    }
    host.querySelectorAll('.affiliates, .signoff').forEach(node => node.remove());
    host.append(body);
    // Read the existing header widgets so the footer never polls a second API.
    const footer = document.getElementById('site-footer');
    if (!footer) return;
    const badge = footer.querySelector('.jx-presence');
    const text = footer.querySelector('.jx-status');
    const local = footer.querySelector('.jx-local-time');
    const year = footer.querySelector('.jx-year');
    const discord = document.getElementById('discord-presence');
    const clock = document.getElementById('perth-clock');

    function syncPresence() {
      const current = discord.querySelector('.live-dot + span')?.textContent.trim();
      const states = { 'Online':'online', 'Do Not Disturb':'dnd', 'Idle':'idle', 'Offline':'offline' };
      const key = states[current] || '';
      badge.dataset.state = key;
      text.textContent = key ? current + ' on Discord' : 'Discord profile';
    }

    function syncTime() {
      year.textContent = new Intl.DateTimeFormat('en-AU', {year:'numeric',timeZone:'Australia/Perth'}).format(new Date());
      if (!clock || !clock.textContent.trim()) return;
      local.textContent = clock.textContent;
      local.dateTime = clock.dateTime;
      local.hidden = false;
    }

    if (discord) {
      syncPresence();
      new MutationObserver(syncPresence).observe(discord, {childList:true, subtree:true, characterData:true});
    }
    syncTime();
    if (clock) new MutationObserver(syncTime).observe(clock, {childList:true, subtree:true, characterData:true});
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachFooter, {once:true});
  } else {
    attachFooter();
  }
})();
/* Discord custom status styling */
document.head.append(make('style', `
.hero-body .live-custom:not([hidden]) {
  display: flex !important;
  align-items: center;
  justify-content: flex-start;
  gap: 10px;
  padding: 12px 14px !important;
  margin: 8px 0 0;
  min-height: 44px;
  width: 100%;
  border: 1px solid #ffffff15;
  border-radius: 10px;
  background: #ffffff05;
  box-sizing: border-box;
}

.hero-body .live-custom .live-art {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  font-size: 17px;
  background: transparent;
  box-shadow: none;
  border: none;
}

.hero-body .live-custom .live-art img {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.hero-body .live-custom .live-copy {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
}

.hero-body .live-custom .live-title {
  font-family: Inter, sans-serif;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
  color: #e2e8f0;
  margin: 0;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
}

.hero-body .live-custom .live-label,
.hero-body .live-custom .live-note,
.hero-body .live-custom .live-foot {
  display: none !important;
}
`));