// Readable links to each chapter, such as /#breath.
// This stays outside the hashed bundle because /assets/*.js is cached as immutable.
const slugs = ['intro', 'edge', 'breath', 'water', 'stars', 'web'];

function sectionFor(hash) {
  const id = hash.slice(1);
  const index = slugs.indexOf(id);
  return document.getElementById(index >= 0 ? `chapter-${index}` : id);
}

function jumpToHash() {
  const section = sectionFor(location.hash);
  if (section) scrollTo({ top: section.getBoundingClientRect().top + scrollY, behavior: 'instant' });
}

// The site's click handler looks the section up from href, so it gets the
// original chapter ID for the click while the visible href stays readable.
document.querySelectorAll('a[href^="#chapter-"]').forEach((link) => {
  const chapterHref = link.getAttribute('href');
  const slug = slugs[Number(chapterHref.slice('#chapter-'.length))];
  if (!slug) return;

  const siteHandler = link.onclick;
  const slugHref = `#${slug}`;
  link.setAttribute('href', slugHref);
  link.onclick = (event) => {
    link.setAttribute('href', chapterHref);
    siteHandler?.call(link, event);
    link.setAttribute('href', slugHref);
    if (location.hash !== slugHref) history.pushState(null, '', slugHref);
  };
});

addEventListener('hashchange', jumpToHash);

// Deep links wait for the loader, because scrolling is locked until it leaves.
const root = document.documentElement;
if (location.hash) {
  if (root.classList.contains('is-loading')) {
    new MutationObserver((_, observer) => {
      if (root.classList.contains('is-loading')) return;
      observer.disconnect();
      jumpToHash();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });
  } else {
    jumpToHash();
  }
}
