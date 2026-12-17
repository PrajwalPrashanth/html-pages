(() => {
  const viewer = document.querySelector('#viewer');
  if (!viewer) return;
  const exhibit = viewer.querySelector('.exhibit');
  const caption = viewer.querySelector('.caption');
  const close = viewer.querySelector('.close');
  const controls = viewer.querySelector('.viewer-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const groups = new Map();
  let opener, items, index, closing = false;

  // Keep the native players on chapter pages. Only the archive uses poster buttons.
  document.querySelectorAll('.gallery .vid video').forEach(video => {
    const button = document.createElement('button');
    const poster = new Image();
    poster.alt = '';
    poster.loading = 'lazy';
    poster.src = video.poster;
    button.type = 'button';
    button.dataset.video = video.getAttribute('src');
    button.setAttribute('aria-label', 'Play ' + video.closest('figure').querySelector('b').textContent);
    button.append(poster);
    video.replaceWith(button);
  });

  function render() {
    const item = items[index];
    const image = item.matches('img') ? item : item.querySelector('img');
    const description = item.closest('.gallery figure')?.querySelector('figcaption');
    const title = description ? Array.from(description.children, el => el.textContent.trim()).join(' · ') : image.alt;
    const media = item.dataset.video ? document.createElement('video') : new Image();
    // Leave room for the close button even on a landscape phone.
    media.style.maxHeight = 'min(72dvh, calc(86dvh - 84px))';
    if (item.dataset.video) {
      media.controls = true;
      media.playsInline = true;
      media.poster = image.src;
      media.setAttribute('aria-label', title);
      if (item.matches('.mini')) {
        media.style.aspectRatio = '9/16';
        media.style.height = '72dvh';
      }
      media.src = item.dataset.video;
    } else {
      media.alt = image.alt || title;
      media.src = image.src;
    }
    exhibit.querySelector('video')?.pause();
    exhibit.replaceChildren(media);
    previous.hidden = next.hidden = items.length === 1;
    caption.textContent = (items.length > 1 ? (index + 1) + ' / ' + items.length + ' · ' : '') + title;
    caption.scrollTop = 0;
    if (!viewer.open) viewer.showModal();
    // If autoplay is blocked the native play control remains available.
    if (item.dataset.video) media.play().catch(() => {});
  }

  function move(delta) {
    if (closing || items.length < 2) return;
    index = (index + delta + items.length) % items.length;
    render();
  }

  // Match the opening mask to the phone screen or the round feed thumbnail.
  function animateReel(reverse) {
    if (!opener.matches('.mini') || reduced.matches) return;
    const media = exhibit.firstChild;
    const thumb = opener.querySelector('img');
    const phone = opener.classList.contains('phone');
    const origin = thumb.getBoundingClientRect();
    const frame = media.getBoundingClientRect();
    const x = origin.left + origin.width / 2 - frame.left - frame.width / 2;
    const y = origin.top + origin.height / 2 - frame.top - frame.height / 2;
    const inset = phone ? 0 : (frame.height - frame.width) / 2;
    const scale = (phone ? thumb.offsetWidth : origin.width) / frame.width;
    const radius = phone ? frame.width * .1 : frame.width / 2;
    const timing = {
      duration: reverse ? 270 : 420, direction: reverse ? 'reverse' : 'normal',
      easing: 'cubic-bezier(.22,.78,.25,1)', fill: 'both'
    };
    for (const element of [controls, close]) {
      element.animate([{ opacity: 0, offset: .5 }, { opacity: 1 }], timing);
    }
    return media.animate([
      { transform: `translate(${x}px, ${y}px) rotate(${phone ? -9 : 0}deg) scale(${scale})`,
        clipPath: `inset(${inset}px 0 round ${radius}px)` },
      { transform: 'none', clipPath: 'inset(0px 0 round 9px)' }
    ], timing);
  }

  function dismiss() {
    if (closing) return;
    closing = true;
    exhibit.querySelector('video')?.pause();
    const animation = animateReel(true);
    if (animation) animation.onfinish = finishClose;
    else finishClose();
  }

  function finishClose() {
    viewer.close();
    for (const element of [controls, close]) element.getAnimations().forEach(animation => animation.cancel());
    exhibit.replaceChildren();
    closing = false;
    opener.focus({ preventScroll: true });
  }

  const selector = '.gallery figure > img, .gallery .vid button, .cr-wall img, .entry img:not(a img), .mini[data-video]';
  document.querySelectorAll(selector).forEach(item => {
    const group = item.closest('.gallery, .cr-wall, .slides, .slides3, .strip, .cs-work, .ig-row, .li-row, .grid2') || item;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(item);
    item.setAttribute('aria-haspopup', 'dialog');
    if (item.matches('img')) {
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', 'Enlarge ' + item.alt);
      item.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (!event.repeat) item.click();
        }
      });
    }
    item.addEventListener('click', () => {
      opener = item;
      items = groups.get(group).filter(el => !el.closest('[hidden]'));
      index = items.indexOf(item);
      render();
      animateReel(false);
    });
  });

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  close.addEventListener('click', dismiss);
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === exhibit) dismiss();
  });
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  viewer.addEventListener('keydown', event => {
    // Preserve native video seeking and volume keys.
    if (event.target.matches('video') || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  let start;
  exhibit.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && event.target.matches('img') ? event.touches[0] : null;
  }, { passive: true });
  exhibit.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) move(dx < 0 ? 1 : -1);
  });
})();
