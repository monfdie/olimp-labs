const featuredClub = clubs.premium;
const featuredMap = document.querySelector('#home-map');
document.querySelector('#home-map-address').textContent = `${featuredClub.city}, ${featuredClub.address}`;
featuredMap.src = `https://www.google.com/maps/embed?pb=${featuredClub.map}`;

const heroTitle = document.querySelector('#hero-title');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const walker = document.createTreeWalker(heroTitle, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    parts.push({ node, letters: Array.from(node.data) });
  }

  const cursor = document.createElement('span');
  cursor.className = 'hero-type-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  for (const { node } of parts) node.data = '';

  let partIndex = 0;
  let letterIndex = 0;
  const typing = window.setInterval(() => {
    const { node, letters } = parts[partIndex];
    node.appendData(letters[letterIndex]);
    node.after(cursor);
    letterIndex++;

    if (letterIndex === letters.length) {
      partIndex++;
      letterIndex = 0;
    }
    if (partIndex === parts.length) {
      window.clearInterval(typing);
      cursor.remove();
    }
  }, 75);
}

document.addEventListener('DOMContentLoaded', () => {
  window.Fancybox?.bind('[data-fancybox="olimp-trainers"]');
});
