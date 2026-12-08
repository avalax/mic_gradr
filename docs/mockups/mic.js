// Moves the meter of pegel.html with an invented signal, so that the stage can be judged in motion.
// Nothing here listens to a microphone.

const live = document.querySelector('[data-live]');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (live && !still) {
  const peak = live.querySelector('[data-meter="peak"]');
  const mean = live.querySelector('[data-meter="mean"]');
  const line = live.querySelector('.history polyline');
  const values = live.querySelectorAll('[data-value]');
  const toPercent = (db) => ((db + 60) / 60) * 100;
  const format = (db) => db.toFixed(1).replace('-', '−').replace('.', ',');

  const history = Array.from({ length: 120 }, () => -40);
  let level = -30;
  let hold = -9;
  let average = -19;
  let step = 0;

  const tick = () => {
    step += 1;
    // Speech: syllables with short pauses between them.
    const speaking = Math.sin(step / 9) + Math.sin(step / 3.7) > -0.6;
    const target = speaking ? -9 - Math.random() * 5 : -42 - Math.random() * 6;
    level += (target - level) * 0.45;
    hold = Math.max(level, hold - 0.04);
    if (speaking) {
      average += (level - 9 - average) * 0.05;
    }

    peak.style.setProperty('--level', toPercent(level).toFixed(1));
    peak.style.setProperty('--hold', toPercent(hold).toFixed(1));
    mean.style.setProperty('--level', toPercent(average).toFixed(1));

    history.push(level);
    history.shift();
    line.setAttribute(
      'points',
      history.map((db, index) => `${index * 5},${((-db / 60) * 80).toFixed(1)}`).join(' '),
    );

    if (step % 4 === 0) {
      for (const value of values) {
        value.textContent = format(value.dataset.value === 'peak' ? hold : average);
      }
    }
  };

  // The history is already filled when the page appears.
  for (let index = 0; index < history.length; index += 1) {
    tick();
  }
  setInterval(tick, 80);
}

// The settings menu behind the gear. It is built here so that every page shows the same menu:
// <div class="menu-root" data-settings> gets the gear and the closed menu, and
// <div data-settings-open="zielbereich"> gets a menu that stays open, with that section unfolded.
{
  const chevron =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>';
  const gear =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>';
  const fact = ([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  const chips = (label, names) =>
    `<div class="chips" role="radiogroup" aria-label="${label}">${names
      .map(
        (name, index) =>
          `<button class="chip" type="button" role="radio" aria-checked="${index === 0}">${name}</button>`,
      )
      .join('')}</div>`;

  const sections = [
    {
      id: 'mikrofon',
      title: 'Mikrofon',
      summary: 'USB Audio · 48 kHz · Mono',
      body: `
        <label class="label">Gemessenes Mikrofon
          <select class="field">
            <option>Mikrofon (USB Audio Device)</option>
            <option>Mikrofonarray (Realtek Audio)</option>
            <option>Headset (Bluetooth)</option>
          </select>
        </label>
        <dl class="facts">${[
          ['Abtastrate', '48 000 Hz'],
          ['Kanäle', '1 (Mono)'],
          ['Auflösung', '16 Bit'],
          ['Verzögerung', '10 ms'],
          ['Stummschaltung am Gerät', 'nein'],
        ]
          .map(fact)
          .join('')}</dl>
        <p class="small muted">Angaben des Browsers zum Gerät. Meldet er eine Angabe nicht, steht dort „nicht gemeldet“.</p>`,
    },
    {
      id: 'verarbeitung',
      title: 'Verarbeitung durch den Browser',
      summary: 'aus',
      body: `
        <p class="small">Für die Messung fordert die App das unbearbeitete Signal an. Die Liste nennt, was der Browser tatsächlich liefert.</p>
        <dl class="facts">${[
          ['Automatische Verstärkungsregelung', 'aus'],
          ['Rauschunterdrückung', 'aus'],
          ['Echounterdrückung', 'aus'],
        ]
          .map(fact)
          .join('')}</dl>
        <label class="check"><input type="checkbox" /><span>Mit der Verarbeitung messen, wie sie Konferenzprogramme im Browser verwenden (der Pegel ist dann nicht der des Eingangs)</span></label>`,
    },
    {
      id: 'zielbereich',
      title: 'Zielbereich',
      summary: 'Spitzen −12 bis −6 dBFS',
      body: `
        <div class="row">
          <label class="label">Spitzen von
            <input class="field" type="number" min="-60" max="0" value="-12" style="width: 5rem" />
          </label>
          <label class="label">bis (dBFS)
            <input class="field" type="number" min="-60" max="0" value="-6" style="width: 5rem" />
          </label>
        </div>
        <div class="row">
          <label class="label">Mittelwert von
            <input class="field" type="number" min="-60" max="0" value="-24" style="width: 5rem" />
          </label>
          <label class="label">bis (dBFS)
            <input class="field" type="number" min="-60" max="0" value="-16" style="width: 5rem" />
          </label>
        </div>
        <p class="small muted">Vorbelegt ist der Zielbereich für Sprache. Eine Änderung gilt sofort für Urteil, Anzeige und Anweisung.</p>`,
    },
    {
      id: 'tonaufnahme',
      title: 'Tonaufnahme',
      summary: '10 s',
      body: `
        <div class="chips" role="radiogroup" aria-label="Dauer der Tonaufnahme">
          <button class="chip" type="button" role="radio" aria-checked="false">5 s</button>
          <button class="chip" type="button" role="radio" aria-checked="true">10 s</button>
          <button class="chip" type="button" role="radio" aria-checked="false">20 s</button>
          <button class="chip" type="button" role="radio" aria-checked="false">30 s</button>
        </div>
        <p class="small muted">So viele Sekunden vor dem Abschluss der Aussteuerung hält das Profil als Tonaufnahme fest. Sie verlässt den Browser nur mit dem Projekt.</p>`,
    },
    {
      id: 'sprache',
      title: 'Sprache',
      summary: 'Deutsch (automatisch)',
      body: `${chips('Sprache der App', ['Automatisch (Browser)', 'English', 'Deutsch'])}
        <p class="small muted">Automatisch folgt der Sprache deines Browsers.</p>`,
    },
    {
      id: 'darstellung',
      title: 'Darstellung',
      summary: 'System',
      body: `${chips('Darstellung der App', ['System', 'Hell', 'Dunkel'])}
        <p class="small muted">System folgt der Einstellung deines Geräts.</p>`,
    },
  ];

  const build = (open, fixed) => {
    const menu = document.createElement('div');
    menu.className = fixed ? 'menu is-static' : 'menu';
    menu.setAttribute('role', fixed ? 'group' : 'dialog');
    menu.setAttribute('aria-label', 'Einstellungen');
    if (!fixed) {
      menu.dataset.menu = '';
      menu.hidden = true;
    }
    menu.innerHTML = sections
      .map(
        (section) => `<section>
          <button class="menu-head focus-ring-inset" type="button" aria-expanded="${section.id === open}">
            <b>${section.title}</b><small>${section.summary}</small>${chevron}
          </button>
          <div class="menu-body"${section.id === open ? '' : ' hidden'}>${section.body}</div>
        </section>`,
      )
      .join('');
    return menu;
  };

  for (const root of document.querySelectorAll('[data-settings]')) {
    root.innerHTML = `<button class="gear" type="button" aria-label="Einstellungen" aria-expanded="false" title="Einstellungen" data-menu-toggle>${gear}</button>`;
    root.append(build('mikrofon', false));
  }

  for (const slot of document.querySelectorAll('[data-settings-open]')) {
    slot.append(build(slot.dataset.settingsOpen, true));
  }

  // The help in the text column of the tab "Aussteuern": where the control of the operating
  // system is. <div data-os-help="macos"> names the system that is shown first; data-gain="device"
  // shows the variant for a control on the device.
  const paths = {
    windows:
      'Einstellungen › System › Sound › Eingabe › Mikrofon wählen › Eingabelautstärke. <a class="link" href="ms-settings:sound">Soundeinstellungen öffnen</a>',
    macos: 'Systemeinstellungen › Ton › Eingabe › Mikrofon wählen › Eingangslautstärke.',
    linux:
      'Einstellungen › Audio › Eingabe › Mikrofon wählen › Lautstärke (GNOME); sonst in der Lautstärkeregelung des Desktops unter „Eingabegeräte“.',
  };
  const names = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };

  for (const slot of document.querySelectorAll('[data-os-help]')) {
    const shown = slot.dataset.osHelp;
    const device = slot.dataset.gain === 'device';
    slot.innerHTML = `
      <p class="small" data-gain-show="device"${device ? '' : ' hidden'}>Eingestellt wird am Drehregler des Geräts, meist mit „Gain“ beschriftet. Der Regler des Betriebssystems bleibt unverändert; wo er liegt, steht hier zur Kontrolle.</p>
      <h3 class="h2">Wo der Regler des Betriebssystems liegt</h3>
      <div class="chips" role="radiogroup" aria-label="Betriebssystem">${Object.keys(names)
        .map(
          (key) =>
            `<button class="chip" type="button" role="radio" aria-checked="${key === shown}" data-os="${key}">${names[key]}</button>`,
        )
        .join('')}</div>
      ${Object.keys(paths)
        .map(
          (key) =>
            `<p class="small" data-os-path="${key}"${key === shown ? '' : ' hidden'}>${paths[key]}</p>`,
        )
        .join('')}
      <p class="small muted">Ein Browser kann diesen Regler weder lesen noch ändern.</p>
      <p class="small muted">Konferenzprogramme können den Regler selbsttätig verstellen. Ändert sich der Pegel ohne Zutun, schalte dort die automatische Anpassung des Mikrofons ab.</p>`;
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;

    // The chosen operating system decides which path to the control is shown.
    const chip = target?.closest('[data-os]');
    if (chip) {
      for (const path of chip.closest('[data-os-help]').querySelectorAll('[data-os-path]')) {
        path.hidden = path.dataset.osPath !== chip.dataset.os;
      }
      return;
    }
  });

  // Tab "Aussteuern": the place of the gain control decides the wording of the instruction.
  document.addEventListener('click', (event) => {
    const card =
      event.target instanceof Element ? event.target.closest('[data-gain-choice]') : null;
    if (!card) {
      return;
    }
    for (const part of document.querySelectorAll('[data-gain-show]')) {
      part.hidden = part.dataset.gainShow !== card.dataset.gainChoice;
    }
  });
}
