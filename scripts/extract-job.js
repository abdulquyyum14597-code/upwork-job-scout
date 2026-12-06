async page => page.evaluate(() => {
  // Job detail page -> compact JSON. Read-only: only reads the DOM.
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const t = sel => clean(document.querySelector(sel)?.textContent);
  const sections = [...document.querySelectorAll('section')];
  const sec = re => clean(sections.find(s => re.test(s.textContent))?.textContent);
  const activity = [...document.querySelectorAll('[data-test="proposals-insights-v2-job-activity-section"]')]
    .map(s => clean(s.textContent).replace(/Unlock more activity.*$/, '').replace(/Upgrade to unlock/g, '?'));
  const client = document.querySelector('[data-test="about-client-container"]');
  const clientText = clean(client?.textContent).replace(/Close the tooltip.*?(Learn how this affects[^.]*\.|$)/, '').slice(0, 400);
  return {
    url: location.href,
    challenge: /just a moment|verify you are human|unusual activity|log in/i.test(document.title),
    title: t('h4'),
    posted: (sec(/Posted .* ago/).match(/Posted [^A-Z]*ago/) || [''])[0],
    desc: t('[data-test="Description"]').replace(/^Summary\s*/, '').slice(0, 1500),
    terms: sec(/Fixed-price|Hourly/).slice(0, 200),
    projectType: (sec(/Project Type:/).match(/Project Type:\s*([\w -]+)/) || ['', ''])[1].trim(),
    skills: [...(sections.find(s => /Skills and Expertise/.test(s.textContent))?.querySelectorAll('.air3-token, [data-test="token"], a, span.air3-badge') || [])]
      .map(e => clean(e.textContent)).filter((v, i, a) => v && a.indexOf(v) === i && v.length < 60),
    connects: (sec(/Send a proposal for/).match(/Send a proposal for:\s*(\d+)/) || ['', ''])[1],
    activity,
    client: clientText.replace(/^About the client\s*/, ''),
  };
})
