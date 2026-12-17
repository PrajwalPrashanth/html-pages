(() => {
  'use strict'
  const one = selector => document.querySelector(selector)
  const all = selector => Array.from(document.querySelectorAll(selector))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const mast = one('.mast')
  const scroll = () => mast.classList.toggle('scrolled', scrollY > 2)
  addEventListener('scroll', scroll, {passive: true})
  scroll()

  let timer
  const address = one('.mail a'), status = one('.mail [role]')
  one('.copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent)
      status.textContent = 'Email copied'
    } catch {
      const selection = getSelection()
      selection.selectAllChildren(address)
      status.textContent = 'Select and copy'
    }
    clearTimeout(timer)
    timer = setTimeout(() => status.textContent = '', 2400)
  })
  document.addEventListener('play', event => {
    if (event.target.tagName === 'VIDEO') {
      for (const player of all('video')) if (player !== event.target) player.pause()
    }
  }, true)

  const art = one('.art')
  if (!art) return
  art.addEventListener('click', () => {
    const photo = art.getAttribute('aria-pressed') !== 'true'
    art.setAttribute('aria-pressed', String(photo))
    one('.tag').textContent = photo ? 'drawn me' : 'real me'
  })
  if ('IntersectionObserver' in window) {
    const mark = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < .4) continue
        entry.target.closest('.ticket').classList.add('marked')
        mark.unobserve(entry.target)
      }
    }, {threshold: .4})
    for (const total of all('.ticket .total')) mark.observe(total)
  }

  const rail = one('.trio'), cards = all('.project')
  const [prev,next] = all('.pager button')
  const label = one('.pager span')
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft
  const index = () => Math.max(0, Math.min(cards.length - 1, Math.round(rail.scrollLeft / step())))
  function updatePager() {
    const i = index()
    const text = (i+1) + ' / ' + cards.length
    if (label.textContent !== text) label.textContent = text
    prev.disabled = i === 0
    next.disabled = i === cards.length - 1
  }
  function slide(by) {
    rail.scrollTo({left:(index()+by)*step(), behavior:reduced.matches ? 'instant' : 'smooth'})
  }
  prev.onclick = () => slide(-1)
  next.onclick = () => slide(1)
  rail.addEventListener('scroll', updatePager, {passive:true})
  addEventListener('resize', updatePager)
  updatePager()

  const toggle = one('.archive-toggle'), filters = all('.filters button')
  const pieces = all('.gallery figure')
  let expanded = false, category = 'All'
  function refresh() {
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.textContent === category))
    }
    pieces.forEach((figure,i) => {
      figure.hidden = expanded ? category !== 'All' && figure.dataset.cat !== category : ![0,4,9,10].includes(i)
    })
    toggle.textContent = expanded ? 'Close archive ↑' : 'See all ' + pieces.length + ' ↓'
    toggle.setAttribute('aria-expanded', String(expanded))
  }
  toggle.onclick = () => {
    expanded = !expanded
    category = 'All'
    refresh()
    if (expanded) {
      one('#pieces').scrollIntoView({block:'start'})
      one('.gallery button, .gallery img').focus({preventScroll:true})
    } else {
      one('#archive').scrollIntoView({block:'start'})
      toggle.focus({preventScroll:true})
    }
  }
  for (const filter of filters) filter.onclick = () => {
    category = filter.textContent
    expanded = true
    refresh()
  }
  refresh()
})()
