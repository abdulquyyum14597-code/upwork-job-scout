async page => page.evaluate(() => {
  // Search results page -> compact job list. Read-only: only reads the DOM.
  const t = (root, sel) => (root.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
  const challenge = /just a moment|verify you are human|unusual activity|log in/i.test(document.title);
  const jobs = [...document.querySelectorAll('article[data-test="JobTile"]')].map(a => {
    const link = a.querySelector('a[data-test*="job-tile-title-link"]');
    const href = link?.getAttribute('href') || '';
    const id = (href.match(/~(\w+)/) || [])[1] || a.getAttribute('data-ev-job-uid') || '';
    return {
      id,
      title: (link?.textContent || '').trim(),
      url: id ? `https://www.upwork.com/jobs/~${id}` : '',
      posted: (t(a, '[data-test="job-pubilshed-date"] span:first-child') || t(a, '[data-test*="job-pubilshed-date"]')).split('·')[0].trim(),
      proposals: t(a, '[data-test="proposals-tier"]').replace(/^Proposals:\s*/, ''),
      type: t(a, '[data-test="job-type-label"]'),
      level: t(a, '[data-test="experience-level"]'),
      budget: t(a, '[data-test="is-fixed-price"]').replace(/^Est\. budget:\s*/, ''),
      duration: t(a, '[data-test="duration-label"]'),
      verified: !!a.querySelector('[data-test="payment-verified"] .is-verified'),
      spent: t(a, '[data-test="total-spent"] strong'),
      rating: (t(a, '[data-test="total-feedback"] .air3-popper-content, [data-test="total-feedback"] [class*="sr-only"]').match(/[\d.]+/) || [''])[0],
      country: t(a, '[data-test="location"] .rr-mask').replace(/^Location\s*/, ''),
      skills: [...a.querySelectorAll('[data-test="token"]')].map(b => b.textContent.trim()).filter(Boolean),
      desc: t(a, '[data-test*="JobDescription"]').slice(0, 600),
    };
  });
  return { url: location.href, challenge, count: jobs.length, jobs };
})
