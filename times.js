// "An alarm for any time" on the home page: each alarm in turn lights the hills and rings on the phone, once
// round, until one is picked. The first alarm is already showing in the page, so it reads well without this.
(() => {
  const root = document.getElementById('times');
  const list = root.querySelector('ul');
  const cards = [...list.children];
  const hours = [...root.querySelectorAll('.hour')];
  const screens = [...root.querySelectorAll('.screen')];
  const phone = root.querySelector('.phone');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let turn = 0;
  let timer = 0;

  const show = (n) => {
    turn = n;
    for (const group of [cards, hours, screens]) group.forEach((item, at) => item.classList.toggle('on', at === n));
    cards.forEach((card, at) => card.firstChild.setAttribute('aria-pressed', at === n));
    root.classList.toggle('dim', n > 1);
    phone.classList.remove('rings');
    phone.offsetWidth; // so it shakes again
    phone.classList.add('rings');
    // On a phone the cards are a row: bring this one into the middle, moving only the row.
    const card = cards[n];
    list.scrollTo({ left: card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  };

  const stop = () => {
    clearInterval(timer);
    seen.disconnect();
  };

  const seen = new IntersectionObserver(
    ([entry]) => {
      clearInterval(timer);
      if (!entry.isIntersecting) return;
      timer = setInterval(() => {
        show((turn + 1) % cards.length);
        if (!turn) stop(); // back at the first alarm
      }, 3600);
    },
    { threshold: 0.5 },
  );

  cards.forEach((card, n) => {
    card.firstChild.setAttribute('aria-pressed', n === 0);
    card.firstChild.onclick = () => {
      stop();
      show(n);
    };
  });
  list.addEventListener('pointerdown', stop); // a swipe through the row counts too
  if (!still) seen.observe(phone);
})();
