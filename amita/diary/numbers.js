(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches || !('IntersectionObserver' in window)) return;

  // Keep the printed value in the text flow, including its punctuation.
  // Only the destination of a before → after pair goes on the counter.
  function prepare(el) {
    const text = el.lastChild;
    if (text?.nodeType !== Node.TEXT_NODE) return;
    const match = text.data.match(/(₹?)([\d,]+)(\.\d+)?([KM]?)(\+?)$/);
    if (!match) return;

    const [, prefix, digits, fraction = '', unit, plus] = match;
    const end = Number(digits.replaceAll(',', '') + fraction);
    const start = Number(el.textContent.match(/^(\d+)\s*→/)?.[1] || 0);
    const from = unit === 'K' ? start / 1000 : start;
    const precision = Math.max(0, fraction.length - 1);
    const scale = 10 ** precision;
    const format = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: precision, maximumFractionDigits: precision,
      useGrouping: digits.includes(',')
    });

    const ink = document.createElement('span');
    ink.className = 'metric-ink';
    const original = document.createElement('span');
    original.className = 'metric-final';
    const tick = document.createElement('span');
    tick.className = 'metric-tick';
    tick.setAttribute('aria-hidden', 'true');
    original.append(text.splitText(match.index));
    ink.append(original, tick);
    el.append(ink);

    return progress => {
      if (progress >= 1) {
        tick.remove();
        ink.classList.add('settled');
        return;
      }
      const value = Math.floor((from + (end - from) * progress) * scale) / scale;
      tick.dataset.value = start && value < 1 ? String(start) : prefix + format.format(value) + unit + plus;
    };
  }

  function play(group) {
    const counters = [...group.querySelectorAll('button strong, :scope > div > b')]
      .map(prepare).filter(Boolean);
    const stagger = group.matches('.story-nav') ? 255 : 185;
    const began = performance.now();
    function frame(now) {
      counters.forEach((draw, i) => {
        if (!draw) return;
        const elapsed = now - began - i * stagger;
        if (elapsed < 0 && !reduce.matches) return;
        const t = reduce.matches ? 1 : Math.min(1, elapsed / 490);
        draw(1 - (1 - t) ** 2);
        if (t === 1) counters[i] = null;
      });
      if (counters.some(Boolean)) requestAnimationFrame(frame);
    }
    frame(began);
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < .18) continue;
      observer.unobserve(entry.target);
      if (!reduce.matches) play(entry.target);
    }
  }, { threshold: .18 });
  document.querySelectorAll('.story-nav, .entry .results, .entry .cs-stats')
    .forEach(group => observer.observe(group));
})();
