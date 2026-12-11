// Moves the meter of pegel.html with an invented signal, so that the stage can be judged in motion.
// Nothing here listens to a microphone.

const live = document.querySelector('[data-live]');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (live && !still) {
  const peak = live.querySelector('[data-meter="peak"]');
  const mean = live.querySelector('[data-meter="mean"]');
  const line = live.querySelector('.history polyline');
  const values = document.querySelectorAll('[data-live] [data-value], .side [data-value]');
  const toPercent = (db) => ((db + 60) / 60) * 100;
  const format = (db) => db.toFixed(1).replace('-', '−').replace('.', ',');

  const history = Array.from({ length: 120 }, () => -40);
  let level = -30;
  let hold = -9;
  let average = -19;
  let step = 0;

  const verdict = live.querySelector('.verdict');
  const tab = document.querySelector('.tab[aria-selected="true"]');
  // Gray below a range, green inside, yellow above, as in the tab "Aussteuern".
  const toneOf = (db, low, high) => {
    if (db > high) {
      return 'warn';
    }
    return db < low ? 'low' : '';
  };
  const VERDICTS = {
    '': ['ok', 'Pegel im Zielbereich', 'im Zielbereich'],
    warn: ['warn', 'Pegel zu hoch', 'zu hoch'],
    low: ['warn', 'Pegel zu niedrig', 'zu niedrig'],
  };

  const tick = () => {
    step += 1;
    // Speech: syllables with short pauses between them; the level wanders slowly, as if the
    // control were turned, so that every colour shows.
    const speaking = Math.sin(step / 9) + Math.sin(step / 3.7) > -0.6;
    const drift = 7 * Math.sin(step / 75);
    const target = speaking ? -9 + drift - Math.random() * 4 : -42 - Math.random() * 6;
    level += (target - level) * 0.45;
    hold = Math.max(level, hold - 0.18);
    if (speaking) {
      average += (level - 9 - average) * 0.05;
    }

    const tone = toneOf(hold, -12, -6);
    peak.className = `meter ${tone}`;
    mean.className = `meter thin ${toneOf(average, -24, -16)}`;
    peak.style.setProperty('--level', toPercent(level).toFixed(1));
    peak.style.setProperty('--hold', toPercent(hold).toFixed(1));
    mean.style.setProperty('--level', toPercent(average).toFixed(1));
    if (step % 4 === 0) {
      const [gauge, long, short] = VERDICTS[tone];
      verdict.className = `verdict ${tone === 'low' ? '' : gauge}`;
      verdict.querySelector('b').textContent = long;
      if (tab) {
        tab.querySelector('small').textContent =
          `Spitze ${String(Math.round(hold)).replace('-', '−')} dBFS · ${short}`;
        const bars = tab.querySelector('.gauge');
        bars.className = `gauge ${gauge}`;
        bars.querySelectorAll('i').forEach((bar, index) => {
          bar.classList.toggle('on', index < (tone === '' ? 4 : 2));
        });
      }
    }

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
      summary: '5 s je Aufnahme',
      body: `
        <div class="chips" role="radiogroup" aria-label="Dauer je Aufnahme">
          <button class="chip" type="button" role="radio" aria-checked="false">3 s</button>
          <button class="chip" type="button" role="radio" aria-checked="true">5 s</button>
          <button class="chip" type="button" role="radio" aria-checked="false">10 s</button>
        </div>
        <p class="small muted">So lange dauert jede der drei Aufnahmen leise, normal und laut. Das Profil behält die Aufnahmen der Runde, mit der die Aussteuerung abgeschlossen wurde; sie verlassen den Browser nur mit dem Projekt.</p>`,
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

// Plays one round on a stage with data-round (the tab "Aussteuern", step 1): each loudness is ready
// for a moment and records 5 s, while the time bar under the text runs and starts again with the
// next loudness; after the third the result follows. Invented levels; nothing listens to a
// microphone. With reduced motion the stage keeps the moment written in the page.
(() => {
  const stage = document.querySelector('[data-round]');
  if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const TAKES = [
    {
      name: 'Leise',
      low: 'leise',
      peak: -17,
      style: 'quiet',
      hint: 'Lies den Text so leise, wie du beim Sprechen werden kannst.',
    },
    {
      name: 'Normal',
      low: 'normal',
      peak: -4,
      style: 'normal',
      hint: 'Lies den Text in üblicher Lautstärke und im üblichen Abstand zum Mikrofon.',
    },
    {
      name: 'Laut',
      low: 'laut',
      peak: -4.6,
      style: 'loud',
      hint: 'Lies den Text so laut, wie du beim Sprechen höchstens wirst.',
    },
  ];
  const LABELS = {
    done: '✓ aufgenommen',
    rec: '● nimmt auf',
    ready: 'bereit',
    next: 'als Nächstes',
    open: 'offen',
  };
  const PHASES = [];
  TAKES.forEach((_, take) => {
    PHASES.push({ take, kind: 'ready', ms: 1600 }, { take, kind: 'rec', ms: 5000 });
  });
  PHASES.push({ take: 2, kind: 'result', ms: 3400 });
  const TOTAL = PHASES.reduce((sum, phase) => sum + phase.ms, 0);

  const at = (db) => Math.max(0, Math.min(100, ((db + 60) / 60) * 100));
  const fmt = (db) => db.toFixed(1).replace('.', ',').replace('-', '−');
  // Green inside the range of the tile, yellow above it, red when clipped, gray below it.
  const RANGES = [
    [-36, -12],
    [-12, -6],
    [-6, -3],
  ];
  const tone = (db, index) => {
    const [low, high] = RANGES[index];
    if (db >= 0) {
      return 'bad';
    }
    if (db > high) {
      return 'warn';
    }
    return db < low ? 'low' : '';
  };
  const words = [...stage.querySelectorAll('[data-text] .w')];
  const play = stage.querySelector('[data-action] .icon-btn')?.outerHTML ?? '';
  const record =
    '<button class="btn" type="button"><span class="rec-dot round"></span>Aufnehmen</button>';
  const abort = '<button class="btn" type="button"><span class="rec-dot"></span>Abbrechen</button>';

  function stateAt(time) {
    let rest = time % TOTAL;
    for (const phase of PHASES) {
      if (rest < phase.ms) {
        return { ...phase, progress: rest / phase.ms };
      }
      rest -= phase.ms;
    }
    return { ...PHASES[0], progress: 0 };
  }

  function tileState(index, state) {
    if (state.kind === 'result' || index < state.take) {
      return 'done';
    }
    if (index === state.take) {
      return state.kind;
    }
    return index === state.take + 1 ? 'next' : 'open';
  }

  let live = -45;
  let hold = -60;
  let step = 0;
  let time = 0;

  const tick = () => {
    time += 80;
    step += 1;
    const state = stateAt(time);
    const current = TAKES[state.take];
    const speaking = Math.sin(step / 3.3) + Math.sin(step / 1.6) > -0.4;
    const target = speaking
      ? current.peak - Math.random() * 8
      : current.peak - 34 - Math.random() * 6;
    live = Math.min(current.peak, live + (target - live) * 0.55);
    // The held peak falls again, as in the tab "Prüfen".
    hold = Math.max(live, hold - 0.18);

    TAKES.forEach((take, index) => {
      const what = tileState(index, state);
      const chosen = what === 'ready' || what === 'rec';
      const card = stage.querySelector(`[data-card="${index}"]`);
      card.classList.toggle('is-selected', chosen);
      card.classList.toggle('open', what === 'next' || what === 'open');
      const head = stage.querySelector(`[data-head="${index}"]`);
      head.className = `tile-head ${what === 'done' ? 'done' : chosen ? 'now' : 'open'}`;
      head.querySelector('small').textContent = LABELS[what];
      const fill = stage.querySelector(`[data-track="${index}"] .vfill`);
      const mark = stage.querySelector(`[data-track="${index}"] .vhold`);
      const value = stage.querySelector(`[data-value="${index}"]`);
      const action = stage.querySelector(`[data-action="${index}"]`);
      if (what === 'done') {
        fill.className = `vfill ${tone(take.peak, index)}`;
        fill.style.setProperty('--level', at(take.peak));
        mark.hidden = false;
        mark.style.setProperty('--hold', at(take.peak));
        value.textContent = `${fmt(take.peak)} dBFS`;
        action.innerHTML = play;
      } else if (chosen) {
        fill.className = `vfill ${tone(live, index)}`;
        fill.style.setProperty('--level', at(live));
        mark.hidden = false;
        mark.style.setProperty('--hold', at(hold));
        value.textContent = `${fmt(hold)} dBFS`;
        action.innerHTML = what === 'rec' ? abort : record;
      } else {
        fill.style.setProperty('--level', 0);
        mark.hidden = true;
        value.textContent = '–';
        action.innerHTML = '';
      }
    });

    const finished = state.kind === 'result';
    const recording = state.kind === 'rec';
    stage.querySelector('[data-say-title]').textContent = finished
      ? 'Text zum Einspielen · dreimal gelesen'
      : `Text zum Einspielen · ${state.take + 1}. Mal: ${current.low}`;
    stage.querySelector('[data-text]').className = `say ${finished ? 'normal' : current.style}`;
    const read = recording ? Math.floor(state.progress * (words.length + 1)) : 0;
    const reading = tone(live, state.take) || 'ok';
    words.forEach((word, index) => {
      if (index >= read) {
        word.className = 'w';
      } else if (!word.classList.contains('read')) {
        word.className = `w read ${reading}`;
      }
    });
    let fillShare = 0;
    if (finished) {
      fillShare = 100;
    } else if (recording) {
      fillShare = state.progress * 100;
    }
    stage.querySelector('[data-bar]').style.setProperty('--fill', fillShare.toFixed(1));
    let rest = '5 s';
    if (finished) {
      rest = 'alle drei aufgenommen';
    } else if (recording) {
      rest = `Aufnahme · noch ${Math.ceil(5 - state.progress * 5)} s`;
    }
    stage.querySelector('[data-time]').textContent = rest;
    stage.querySelector('[data-hint]').textContent = finished
      ? 'Alle drei aufgenommen. Das Ergebnis folgt.'
      : current.hint;
  };

  setInterval(tick, 80);
})();

// Shows how the result appears (the tab "Aussteuern", step 2): the three peaks grow one after the
// other against their own goals, each judgment follows its peak, then verdict and recommendation.
// Afterwards "normal" plays: its button turns into stop and its meter follows the recording. Then
// the round starts again. With reduced motion the stage keeps the moment written in the page.
(() => {
  const stage = document.querySelector('[data-result]');
  if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  const rows = [...stage.querySelectorAll('[data-row]')];
  const heads = [...stage.querySelectorAll('.mic-stage > .verdict, .mic-stage > .todo')];
  const PLAY =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>';
  const STOP =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10H7z" /></svg>';
  for (const part of [...heads, ...stage.querySelectorAll('[data-judgment]')]) {
    part.classList.add('fade');
  }
  const meterOf = (row) => row.querySelector('.meter');
  const button = (row) => row.querySelector('[data-play]');
  const setPlaying = (row, on) => {
    const play = button(row);
    play.classList.toggle('is-on', on);
    play.innerHTML = on ? STOP : PLAY;
    stage.classList.toggle('is-playing', on);
  };

  const timers = [];
  const later = (ms, action) => {
    timers.push(setTimeout(action, ms));
  };

  function round() {
    for (const row of rows) {
      meterOf(row).style.setProperty('--level', 0);
      row.querySelector('[data-judgment]').classList.add('is-hidden');
      setPlaying(row, false);
    }
    for (const part of heads) {
      part.classList.add('is-hidden');
    }
    rows.forEach((row, index) => {
      later(400 + index * 800, () => {
        meterOf(row).style.setProperty('--level', row.dataset.peak);
      });
      later(1000 + index * 800, () => {
        row.querySelector('[data-judgment]').classList.remove('is-hidden');
      });
    });
    later(3200, () => {
      for (const part of heads) {
        part.classList.remove('is-hidden');
      }
    });
    // "normal" plays for 5 s: its meter follows the recording below the peak.
    const normal = rows[1];
    const peak = Number(normal.dataset.peak);
    let step = 0;
    let playing = null;
    later(5000, () => {
      setPlaying(normal, true);
      playing = setInterval(() => {
        step += 1;
        const speaking = Math.sin(step / 3.3) + Math.sin(step / 1.6) > -0.4;
        const level = speaking ? peak - Math.random() * 14 : peak - 50 - Math.random() * 8;
        meterOf(normal).style.setProperty('--level', Math.max(0, level).toFixed(1));
      }, 80);
    });
    later(10000, () => {
      clearInterval(playing);
      setPlaying(normal, false);
      meterOf(normal).style.setProperty('--level', peak);
    });
    later(13000, () => {
      timers.length = 0;
      round();
    });
  }

  round();
})();
