async page => page.evaluate(() => {
  // Reports which search filters the page shows as active, to confirm URL params. Read-only.
  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  const checked = [...document.querySelectorAll('input[type=checkbox]:checked')]
    .map(i => clean(i.closest('label')?.textContent)).filter(Boolean);
  const category = clean(document.querySelector('[data-test*="filter-category"]')?.textContent).slice(0, 200);
  const options = [...document.querySelectorAll('[data-test*="filter-category"] li, [data-test*="filter-category"] [role=option]')]
    .map(e => clean(e.textContent)).slice(0, 30);
  return { url: location.href, count: clean(document.querySelector('[data-test*="JobsCount"]')?.textContent), category, options, checked };
})
