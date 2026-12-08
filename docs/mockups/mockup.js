// Behavior of the mockup pages: the appearance switch of the mockup bar, tabs, radio groups and the
// accordion of the settings menu. Only enough to try the look in both appearances; the real behavior
// (focus, keyboard, storage) is built in the app.

const KEY = 'mic_gradr.mockup-theme';
const dark = matchMedia('(prefers-color-scheme: dark)');

function stored() {
  try {
    return localStorage.getItem(KEY) ?? 'system';
  } catch {
    return 'system';
  }
}

function render(preference) {
  const theme = preference === 'system' ? (dark.matches ? 'dark' : 'light') : preference;
  document.documentElement.dataset.theme = theme;
  for (const chip of document.querySelectorAll('[data-theme-choice]')) {
    chip.setAttribute('aria-checked', String(chip.dataset.themeChoice === preference));
  }
}

render(stored());
dark.addEventListener('change', () => {
  render(stored());
});

document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;

  const themeChip = target?.closest('[data-theme-choice]');
  if (themeChip) {
    try {
      localStorage.setItem(KEY, themeChip.dataset.themeChoice);
    } catch {
      // The choice then only counts for this page.
    }
    render(themeChip.dataset.themeChoice);
    return;
  }

  // A radio group: exactly one option is checked.
  const radio = target?.closest('[role="radio"]');
  if (radio && !radio.disabled) {
    for (const option of radio.parentElement.querySelectorAll('[role="radio"]')) {
      option.setAttribute('aria-checked', String(option === radio));
    }
    return;
  }

  // Tabs: the selected one shows its panel.
  const tab = target?.closest('[role="tab"]');
  if (tab) {
    for (const other of tab.parentElement.querySelectorAll('[role="tab"]')) {
      other.setAttribute('aria-selected', String(other === tab));
      const panel = document.querySelector(`#${other.getAttribute('aria-controls')}`);
      if (panel) {
        panel.hidden = other !== tab;
      }
    }
    return;
  }

  // The gear opens and closes the menu; a click outside closes it.
  const gear = target?.closest('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (gear && menu) {
    menu.hidden = !menu.hidden;
    gear.setAttribute('aria-expanded', String(!menu.hidden));
    return;
  }

  // Accordion: at most one section open.
  const head = target?.closest('.menu-head');
  if (head) {
    const open = head.getAttribute('aria-expanded') === 'true';
    for (const other of head.closest('.menu').querySelectorAll('.menu-head')) {
      other.setAttribute('aria-expanded', 'false');
      other.parentElement.querySelector('.menu-body').hidden = true;
    }
    head.setAttribute('aria-expanded', String(!open));
    head.parentElement.querySelector('.menu-body').hidden = open;
    return;
  }

  if (menu && !menu.classList.contains('is-static') && !target?.closest('.menu-root')) {
    menu.hidden = true;
    document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false');
  }
});
