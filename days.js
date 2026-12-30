// "Three days a verse" on the home page: John 3:16 played through its three steps, the way they go in the
// app. The verse is plain text in the page, so it still reads well if this never runs.
(() => {
  const root = document.getElementById('days');
  const verse = root.querySelector('.verse');
  const tray = root.querySelector('.tray');
  const orb = root.querySelector('.orb');
  const finger = root.querySelector('.finger');
  const pause = root.querySelector('.pause');
  const days = [...root.querySelectorAll('li')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // hide: how a word looks before it's put back. taps: the words the finger puts back, by place in the
  // verse. chips: the words on offer. more: what takes a used chip's place, as in the app.
  const STEPS = [
    { hide: 'gap', only: [5, 8, 17, 25], taps: [5, 8, 17, 25], chips: ['gave', 'river', 'eternal', 'world', 'refuge', 'believes'], more: [] },
    { hide: 'letter', taps: [0, 1, 2, 3], chips: ['so', 'For', 'loved', 'mercy', 'God'], more: ['the', 'world', 'that', 'He'] },
    { hide: 'line', taps: [0, 1, 2], chips: ['God', 'loved', 'hope', 'so', 'For'], more: ['the', 'world', 'that'] },
  ];
  const TICK = '<svg class="tick" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="M5.8 10.4l2.8 2.8 5.6-6"/></svg>';

  // Each word is its first letter, the rest of it, then any comma or full stop.
  const text = verse.textContent.trim();
  verse.setAttribute('role', 'img');
  verse.setAttribute('aria-label', text);
  verse.innerHTML = text
    .split(/\s+/)
    .map((word) => word.replace(/^(\w)(\w*)(\W*)$/, '<span class="w"><b>$1</b><i>$2</i><u>$3</u></span>'))
    .join(' ');
  const words = [...verse.children];
  days.forEach((day) => day.querySelector('button').firstChild.after(document.createRange().createContextualFragment(TICK)));

  let run = 0; // goes up when another day is picked, which leaves the old one behind
  let held = false;
  let seen = false;
  let today = 0;
  let sun = 0; // how far through the day the sun is, and how far it should be
  let sunTo = 0;

  /** Waits, but not while paused or off the screen, and never comes back once another day is picked. */
  const wait = (ms, id) =>
    new Promise((resolve) => {
      let last = performance.now();
      const step = (now) => {
        if (id !== run) return;
        if (!held && seen) ms -= Math.min(now - last, 50);
        last = now;
        if (ms > 0) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

  const placeSun = () => {
    const day = days[today];
    const arc = day.querySelector('.arc').getBoundingClientRect();
    const box = orb.parentNode.getBoundingClientRect();
    const r = orb.offsetWidth / 2;
    const x = arc.left - box.left + (arc.width / 2) * (1 - Math.cos(Math.PI * sun));
    const y = (arc.height + r * 1.5) * Math.sin(Math.PI * sun) - r * 1.5; // starts and ends under the ground
    orb.style.transform = `translate(${x - r}px, ${-y + r}px)`;
  };

  let before = performance.now();
  const shine = (now) => {
    if (!held && seen && Math.abs(sunTo - sun) > 0.0005) {
      sun += (sunTo - sun) * (1 - Math.exp(-Math.min(now - before, 50) / 420));
      placeSun();
    }
    before = now;
    requestAnimationFrame(shine);
  };

  const at = (node) => {
    const a = node.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
  };

  /** The word lifts off its chip and lands in its place in the verse. */
  const fly = (chip, word) => {
    const from = at(chip);
    const box = root.getBoundingClientRect();
    const first = word.firstChild.getBoundingClientRect();
    const size = parseFloat(getComputedStyle(verse).fontSize);
    const copy = document.createElement('span');
    copy.className = today ? 'flying' : 'flying filled';
    copy.textContent = word.firstChild.textContent + word.children[1].textContent;
    copy.style.fontSize = `${size}px`;
    copy.style.left = `${first.left - box.left}px`;
    copy.style.top = `${first.top - box.top}px`;
    copy.style.lineHeight = `${first.height}px`;
    root.append(copy);
    const to = at(copy);
    const small = parseFloat(getComputedStyle(chip).fontSize) / size;
    const flight = copy.animate(
      [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${small})` }, { transform: 'none' }],
      { duration: 420, easing: 'cubic-bezier(.35,.05,.2,1)' },
    );
    flight.onfinish = () => copy.remove();
  };

  const show = (day) => {
    const { hide, only, chips } = STEPS[day];
    today = day;
    days.forEach((item, n) => {
      item.classList.toggle('on', n === day);
      item.classList.toggle('done', n < day);
      item.querySelector('button').setAttribute('aria-current', n === day ? 'step' : 'false');
    });
    verse.classList.remove('known');
    words.forEach((word, n) => {
      word.style.setProperty('--n', n); // the change runs through the verse from its first word
      word.className = !only || only.includes(n) ? `w ${hide}` : 'w';
    });
    tray.innerHTML = chips.map((word) => `<span>${word}</span>`).join('');
    root.querySelectorAll('.flying').forEach((copy) => copy.remove());
    finger.classList.remove('here', 'down');
    sun = 0;
    sunTo = still ? 0.5 : 0.1;
    if (still) sun = sunTo;
    placeSun();
  };

  const play = async (day) => {
    const id = ++run;
    const { taps, more } = STEPS[day];
    show(day);
    if (still) return;
    await wait(day ? 1500 : 1100, id);

    const chips = [...tray.children];
    for (const [n, place] of taps.entries()) {
      const word = words[place];
      const chip = chips.find((item) => item.textContent === word.firstChild.textContent + word.children[1].textContent);
      word.style.setProperty('--n', 0);
      word.classList.add('next');
      const spot = at(chip);
      if (!finger.classList.contains('here')) finger.style.transition = 'opacity .2s';
      finger.style.translate = `${spot.x}px ${spot.y}px`;
      finger.offsetWidth; // so it appears here first, and glides from now on
      finger.style.transition = '';
      finger.classList.add('here');
      await wait(n ? 430 : 350, id);
      finger.classList.add('down');
      chip.classList.add('down');
      await wait(130, id);
      fly(chip, word);
      finger.classList.remove('down');
      chip.classList.remove('down');
      chip.classList.add('used');
      sunTo = 0.1 + (0.6 * (n + 1)) / taps.length;
      await wait(400, id);
      word.className = day ? 'w' : 'w filled';
      if (more[n]) {
        chip.textContent = more[n];
        chip.classList.remove('used');
      }
      await wait(day ? 60 : 160, id);
    }
    finger.classList.remove('here');

    // The rest of the verse goes the same way, only quicker.
    if (day) {
      tray.classList.add('gone');
      const rest = words.filter((word) => word.classList.contains(STEPS[day].hide));
      rest.forEach((word, n) => {
        word.style.setProperty('--n', n * 3.4);
        word.className = 'w';
      });
      sunTo = 0.88;
      await wait(rest.length * 62 + 250, id);
    } else await wait(250, id);

    words.forEach((word, n) => {
      word.style.setProperty('--n', n);
      word.className = 'w';
    });
    verse.classList.add('known');
    sunTo = 1;
    days[day].classList.add('done');
    if (day === STEPS.length - 1) {
      tray.innerHTML = `<p>${TICK}John 3:16, memorised</p>`;
      tray.classList.remove('gone');
      await wait(4200, id);
    } else await wait(1500, id);
    tray.classList.remove('gone');
    play((day + 1) % STEPS.length);
  };

  const hold = (on) => {
    held = on;
    root.classList.toggle('held', on);
    pause.setAttribute('aria-label', on ? 'Play' : 'Pause');
  };

  pause.onclick = () => hold(!held);
  days.forEach((day, n) => {
    day.querySelector('button').onclick = () => {
      hold(false);
      tray.classList.remove('gone');
      play(n);
    };
  });
  if (still) pause.hidden = true;
  addEventListener('resize', placeSun);

  show(0);
  new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !run) play(0);
    },
    { threshold: 0.4 },
  ).observe(root);
  requestAnimationFrame(shine);
})();
