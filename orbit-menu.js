(() => {
  const media = matchMedia('(max-width: 999px)');
  const nav = document.querySelector('.de-nav');
  if (!nav) return;

  let button = null;

  const closeMenu = () => {
    nav.classList.remove('mobile-open');
    if (button) {
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'Abrir navegación');
    }
  };

  const sync = () => {
    if (media.matches) {
      if (!button) {
        button = document.createElement('button');
        button.className = 'mobile-menu';
        button.type = 'button';
        button.setAttribute('aria-label', 'Abrir navegación');
        button.setAttribute('aria-expanded', 'false');
        button.setAttribute('aria-controls', 'mobile-navigation');
        button.innerHTML = '<span aria-hidden="true"></span>';
        nav.id = 'mobile-navigation';
        nav.before(button);
        button.addEventListener('click', () => {
          const open = nav.classList.toggle('mobile-open');
          button.setAttribute('aria-expanded', String(open));
          button.setAttribute('aria-label', open ? 'Cerrar navegación' : 'Abrir navegación');
        });
      }
    } else {
      closeMenu();
      button?.remove();
      button = null;
      nav.removeAttribute('id');
    }
  };

  nav.addEventListener('click', event => {
    if (media.matches && event.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && button?.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      button.focus();
    }
  });

  media.addEventListener('change', sync);
  sync();
})();