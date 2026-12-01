(() => {
  const grid = document.querySelector('[data-trainer-list]');
  const profile = document.querySelector('#trainer-profile');
  const preview = grid?.dataset.trainerList === 'preview';

  const format = trainer => trainer.group ? 'Групові заняття' : 'Персональні тренування';

  function createCard(trainer) {
    const club = clubs[trainer.club];
    const card = document.createElement('article');
    card.className = 'trainer-catalog-card';
    card.innerHTML = `
      <a class="trainer-card-link">
        <img class="trainer-portrait" loading="lazy" decoding="async" alt="">
        <div class="trainer-catalog-body">
          <p class="eyebrow trainer-card-format"></p>
          <h3></h3>
          <p class="trainer-card-location"></p>
          <p class="trainer-card-specialty"></p>
          <span class="trainer-card-more">Про тренера <span aria-hidden="true">↗</span></span>
        </div>
      </a>`;
    const link = card.querySelector('a');
    const portrait = card.querySelector('img');
    portrait.src = trainer.photo;
    link.href = `trainer.html?id=${encodeURIComponent(trainer.id)}`;
    card.querySelector('.trainer-card-format').textContent = format(trainer);
    card.querySelector('h3').textContent = trainer.name;
    card.querySelector('.trainer-card-location').textContent = `${club.city} · ${club.name}`;
    card.querySelector('.trainer-card-specialty').textContent = trainer.specialties.slice(0, 2).join(' · ');
    if (preview) {
      const photo = document.createElement('a');
      photo.className = 'trainer-photo-link';
      photo.href = trainer.photo;
      photo.dataset.fancybox = 'olimp-trainers';
      photo.dataset.caption = trainer.name;
      photo.setAttribute('aria-label', `Збільшити фото: ${trainer.name}`);
      portrait.alt = trainer.name;

      const bio = document.createElement('span');
      bio.id = `trainer-preview-${trainer.id}`;
      bio.className = 'trainer-photo-bio';
      bio.textContent = trainer.shortBio ?? trainer.about;
      photo.setAttribute('aria-describedby', bio.id);

      const zoom = document.createElement('span');
      zoom.className = 'trainer-photo-zoom';
      zoom.setAttribute('aria-hidden', 'true');
      zoom.textContent = '↗';
      photo.append(portrait, bio, zoom);
      card.prepend(photo);
    }

    return card;
  }

  if (grid) {
    const entries = preview ? trainers.slice(0, 3) : trainers;
    grid.replaceChildren(...entries.map(createCard));
  }

  if (profile) {
    const id = new URLSearchParams(location.search).get('id');
    const trainer = trainers.find(entry => entry.id === id);
    if (!trainer) {
      document.querySelector('#trainer-unavailable').hidden = false;
      return;
    }

    const setText = (field, value) => {
      profile.querySelector(`[data-trainer-field="${field}"]`).textContent = value;
    };
    document.title = `${trainer.name} | Olimp`;
    const portrait = profile.querySelector('.trainer-profile-photo');
    portrait.alt = trainer.name;
    portrait.src = trainer.photo;
    setText('name', trainer.name);
    setText('type', format(trainer));
    const club = clubs[trainer.club];
    setText('location', `${club.city} · ${club.name}`);
    setText('about', trainer.about);
    setText('club', club.name);
    setText('address', `${club.city}, ${club.address}`);
    profile.querySelector('#trainer-club-map').href = `clubs.html?club=${trainer.club}#club-map`;

    const sections = [
      ['Спеціалізація', trainer.specialties],
      ['Види тренувань', trainer.training],
      ['Освіта й сертифікації', trainer.education],
      ['Спортивні досягнення', trainer.achievements],
    ];
    for (const [heading, items] of sections) {
      if (!items?.length) continue;
      const section = document.querySelector('#trainer-detail-section').content.cloneNode(true);
      section.querySelector('h2').textContent = heading;
      const list = section.querySelector('ul');
      for (const text of items) {
        const item = document.createElement('li');
        item.textContent = text;
        list.append(item);
      }
      profile.querySelector('.trainer-detail-grid').append(section);
    }
    profile.hidden = false;
  }
})();
