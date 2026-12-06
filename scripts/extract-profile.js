async page => page.evaluate(() => {
  // His own profile / proposals pages -> compact JSON. Read-only: only reads the DOM.
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const out = {
    url: location.href,
    challenge: /just a moment|verify you are human|unusual activity|log in/i.test(document.title),
    profileUrl: (document.querySelector('a[href*="/freelancers/~"]')?.href || '').split('?')[0],
  };

  if (/\/nx\/proposals/.test(location.pathname)) {
    // Proposals list: group (card heading), date line, job title, link.
    out.proposals = [...document.querySelectorAll('[data-qa^="item"], [data-test^="item"]')].map(it => {
      const a = it.querySelector('a[href]');
      return {
        group: clean(it.closest('section')?.parentElement?.querySelector('h2, h3, h4')?.textContent).replace(/ with\s+/, ' '),
        date: (clean(it.textContent).match(/^(\w+ \w+ \d+, \d{4})/) || ['', ''])[1],
        title: clean(a?.textContent),
        link: (a?.href || '').split('?')[0],
      };
    });
    out.tabs = clean(document.querySelector('[data-test="air3-tabs"]')?.textContent);
  }

  if (/\/freelancers\/~/.test(location.pathname)) {
    const main = document.querySelector('main') || document.body;
    const h = [...main.querySelectorAll('h1, h2, h3, h4')].map(e => clean(e.textContent)).filter(Boolean);
    out.headings = h.slice(0, 30);
    out.rate = (clean(main.textContent).match(/\$\d+(\.\d+)?\/hr/) || [''])[0];
    out.stats = (clean(main.textContent).match(/(\$[\d.,]+K?\+?\s*Total earnings|\d+\s*Total jobs|\d+\s*Total hours)/g) || []);
    out.skills = [...main.querySelectorAll('.air3-token, [data-test="token"]')].map(e => clean(e.textContent))
      .filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 40);
    out.history = [...main.querySelectorAll('[data-test="job-history-item"], .assignments-item, [data-test*="assignment"]')]
      .map(e => clean(e.textContent).replace(/(Identified from job|Skip skills).*$/, '').slice(0, 220)).slice(0, 20);
  }
  return out;
})
