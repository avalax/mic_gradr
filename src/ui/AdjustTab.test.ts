// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAdjustStore } from '../adjust/adjust-store';
import { useRoundStore } from '../adjust/round-store';
import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { fakeSoundOutput } from '../test-support/fake-sound';

import AdjustTab from './AdjustTab.vue';
import { setSoundOutput } from './playback';

const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0';

// Errors as the browser throws them: a DOMException with a name.
const named = (name: string): Error => new DOMException(name, name);

describe('AdjustTab', () => {
  type Wrapper = ReturnType<typeof mount>;

  let microphone: ReturnType<typeof fakeMicrophone>;
  let tap: ReturnType<typeof fakeTap>;
  let sound: ReturnType<typeof fakeSoundOutput>;

  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    microphone = fakeMicrophone();
    tap = fakeTap();
    setMicrophoneApi(microphone.api);
    setLevelTap(tap.open);
    sound = fakeSoundOutput();
    setSoundOutput(sound.play);
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WINDOWS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  const band = (wrapper: Wrapper) => wrapper.get('[data-testid="stage-band"]').text();
  const tile = (wrapper: Wrapper, loudness: string) =>
    wrapper.get(`[data-testid="tile-${loudness}"]`);
  const step = (wrapper: Wrapper, key: string) => wrapper.get(`[data-step="${key}"]`);
  const title = (wrapper: Wrapper) => wrapper.get('[data-testid="instruction-title"]').text();

  async function live(): Promise<Wrapper> {
    const wrapper = mount(AdjustTab, { attachTo: document.body });
    await useMicrophoneStore().start();
    await flushPromises();
    return wrapper;
  }

  // Records the chosen loudness at the given peak, by its button.
  async function recordAt(wrapper: Wrapper, loudness: string, peak: number): Promise<void> {
    await wrapper.get(`[data-testid="record-${loudness}"]`).trigger('click');
    tap.speak(5.2, peak, peak - 10);
    await flushPromises();
  }

  async function round(wrapper: Wrapper, quiet: number, usual: number, loud: number) {
    await recordAt(wrapper, 'quiet', quiet);
    await recordAt(wrapper, 'usual', usual);
    await recordAt(wrapper, 'loud', loud);
  }

  it('explains the tab, offers the place of the control and waits for the measurement', () => {
    const wrapper = mount(AdjustTab);
    const aside = wrapper.get('aside').text();
    expect(aside).toContain('nimm den Text dreimal auf: leise, normal und laut');
    expect(aside).toContain('Aufgezeichnet werden allein die drei Aufnahmen');
    expect(wrapper.get('[data-testid="stage-placeholder"]').text()).toBe(
      'Für die Aussteuerung ist der Zugriff auf das Mikrofon erforderlich.',
    );
    expect(step(wrapper, 'place').attributes('data-done')).toBe('true');
    expect(step(wrapper, 'record').text()).toContain('leise, normal, laut, je 5 s');
    expect(step(wrapper, 'record').attributes('aria-current')).toBe('step');
    expect(wrapper.get('[data-testid="gain-place"]').findAll('[role="radio"]')).toHaveLength(2);
  });

  it('shows the text to read and the three tiles of the round, the chosen one live', async () => {
    const wrapper = await live();
    expect(band(wrapper)).toBe('Aufnahme · Runde 1 · Mikrofon (USB Audio Device)');
    expect(wrapper.get('[data-testid="reading-title"]').text()).toBe(
      'Text zum Einspielen · 1. Mal: leise',
    );
    expect(wrapper.get('[data-testid="reading-left"]').text()).toBe('5 s');
    expect(wrapper.get('[data-testid="stage-hint"]').text()).toContain('so leise');
    expect(tile(wrapper, 'quiet').attributes('data-state')).toBe('ready');
    expect(tile(wrapper, 'quiet').attributes('aria-checked')).toBe('true');
    expect(tile(wrapper, 'usual').attributes('data-state')).toBe('next');
    expect(tile(wrapper, 'loud').attributes('data-state')).toBe('open');
    expect(wrapper.get('[data-testid="value-quiet"]').text()).toBe('–');
    tap.speak(1, -20, -30);
    await flushPromises();
    expect(wrapper.get('[data-testid="value-quiet"]').text()).toBe('−20,0 dBFS');
    const fill = wrapper.get('[data-testid="column-quiet"] [data-testid="column-fill"]');
    expect(fill.classes()).toContain('bg-[#4f8f5b]');
    expect(wrapper.text()).toContain('Ziel −12 bis −6 dBFS');
  });

  it('records a loudness while the time runs, marks the read words and goes on', async () => {
    const wrapper = await live();
    await wrapper.get('[data-testid="record-quiet"]').trigger('click');
    expect(tile(wrapper, 'quiet').attributes('data-state')).toBe('recording');
    expect(wrapper.get('[data-testid="record-quiet"]').text()).toBe('Abbrechen');
    tap.speak(2.4, -20, -30);
    await flushPromises();
    expect(wrapper.get('[data-testid="reading-left"]').text()).toBe('Aufnahme · noch 3 s');
    expect(wrapper.get('[data-testid="reading-time"]').attributes('style')).toContain('width: 4');
    const marked = wrapper
      .get('[data-testid="reading-text"]')
      .findAll('span')
      .filter((word) => word.classes().some((name) => name.startsWith('shadow-')));
    expect(marked.length).toBeGreaterThan(5);
    expect(marked[0]?.classes()).toContain('shadow-[inset_0_-0.42em_0_#4f8f5b73]');
    tap.speak(2.8, -20, -30);
    await flushPromises();
    expect(tile(wrapper, 'quiet').attributes('data-state')).toBe('done');
    expect(tile(wrapper, 'usual').attributes('data-state')).toBe('ready');
    expect(wrapper.get('[data-testid="reading-title"]').text()).toContain('2. Mal: normal');
    // The focus goes with the recording to the button of the next loudness.
    expect(document.activeElement?.id).toBe('record-usual');
    // The marks of the next loudness are measured against the noise of the quiet recording.
    await wrapper.get('[data-testid="record-usual"]').trigger('click');
    tap.speak(2.4, -2, -12);
    await flushPromises();
    const yellow = wrapper
      .get('[data-testid="reading-text"]')
      .findAll('span')
      .filter((word) => word.classes().includes('shadow-[inset_0_-0.42em_0_#c9962a8c]'));
    expect(yellow.length).toBeGreaterThan(5);
  });

  it('keeps a loudness chosen whose recording held no speech', async () => {
    const wrapper = await live();
    await wrapper.get('[data-testid="record-quiet"]').trigger('click');
    tap.feed(5.2, -90, -90);
    await flushPromises();
    expect(tile(wrapper, 'quiet').attributes('data-state')).toBe('silent');
    expect(wrapper.get('[data-testid="reading-silent"]').text()).toBe(
      'Während der Aufnahme „leise“ lag kein Sprachsignal an. Nimm sie erneut auf und lies dabei den Text.',
    );
    expect(wrapper.get('[data-testid="advice"]').text()).toContain('liefert Stille');
  });

  it('chooses a tile by click or arrow key and aborts a recording', async () => {
    const wrapper = await live();
    await tile(wrapper, 'quiet').trigger('keydown', { key: 'ArrowDown' });
    expect(tile(wrapper, 'usual').attributes('aria-checked')).toBe('true');
    expect(document.activeElement?.id).toBe('tile-usual');
    await tile(wrapper, 'usual').trigger('keydown', { key: 'a' });
    expect(tile(wrapper, 'usual').attributes('aria-checked')).toBe('true');
    await tile(wrapper, 'loud').trigger('click');
    expect(tile(wrapper, 'quiet').attributes('data-state')).toBe('next');
    await wrapper.get('[data-testid="record-loud"]').trigger('click');
    await wrapper.get('[data-testid="record-loud"]').trigger('click');
    expect(tile(wrapper, 'loud').attributes('data-state')).toBe('ready');
  });

  it('shows the result of a round, words it after the place of the control and begins the next', async () => {
    const wrapper = await live();
    await round(wrapper, -14, -2, -1);
    expect(band(wrapper)).toBe('Ergebnis · Runde 1 · Mikrofon (USB Audio Device)');
    expect(wrapper.find('[data-testid="stage-hint"]').exists()).toBe(false);
    expect(wrapper.get('[data-testid="round-verdict"]').text()).toBe('Pegel zu hoch');
    expect(title(wrapper)).toBe('Regler im Betriebssystem senken');
    expect(wrapper.get('[data-testid="instruction"] a').attributes('href')).toBe(
      'ms-settings:sound',
    );
    expect(wrapper.get('[data-testid="row-usual"] [data-testid="row-judgment"]').text()).toBe(
      'zu hoch',
    );
    expect(wrapper.get('[data-testid="row-quiet"]').text()).toContain('Ziel −');
    expect(document.activeElement?.id).toBe('round-again');
    await wrapper.get('[data-testid="gain-place"] [role="radio"]:last-child').trigger('click');
    expect(title(wrapper)).toBe('Regler am Gerät zurückdrehen');
    await wrapper.get('[data-testid="round-again"]').trigger('click');
    await flushPromises();
    expect(band(wrapper)).toBe('Aufnahme · Runde 2 · Mikrofon (USB Audio Device)');
    expect(document.activeElement?.id).toBe('record-quiet');
  });

  it('completes the adjustment and leads to "Prüfen" and to the profile', async () => {
    const wrapper = await live();
    // A focus elsewhere stays where it is when the result comes.
    const field = wrapper.get('[data-testid="control-position"]');
    await recordAt(wrapper, 'quiet', -20);
    await recordAt(wrapper, 'usual', -9);
    await wrapper.get('[data-testid="record-loud"]').trigger('click');
    (field.element as HTMLInputElement).focus();
    tap.speak(5.2, -4.5, -14.5);
    await flushPromises();
    expect(document.activeElement).toBe(field.element);
    expect(title(wrapper)).toBe('Aussteuerung abgeschlossen');
    expect(step(wrapper, 'result').attributes('data-done')).toBe('true');
    await wrapper.get('[data-testid="goto-pegel"]').trigger('click');
    await wrapper.get('[data-testid="goto-profile"]').trigger('click');
    expect(wrapper.emitted('goto')).toEqual([['pegel'], ['profil']]);
  });

  it('plays a recording of the result, one at a time, its bar following the sound', async () => {
    const wrapper = await live();
    await round(wrapper, -20, -9, -4.5);
    const play = (loudness: string) =>
      wrapper.get(`[data-testid="row-${loudness}"] [data-testid="row-play"]`);
    // The width of the bar of a row, in percent of the scale.
    const fill = (loudness: string) => {
      const style = wrapper
        .get(`[data-testid="row-${loudness}"] [data-testid="row-fill"]`)
        .attributes('style');
      return Number(/width: ([\d.]+)%/.exec(style ?? '')?.[1]);
    };
    expect(play('usual').attributes('aria-label')).toBe('Aufnahme „normal“ abspielen');
    expect(fill('usual')).toBeCloseTo(85, 3);
    await play('usual').trigger('click');
    expect(sound.state.played[0]?.samples).toHaveLength(240_000);
    expect(play('usual').attributes('aria-label')).toBe('Aufnahme „normal“ anhalten');
    expect(play('usual').classes()).toContain('bg-zinc-800');
    // The bar shows the level of the sound that plays: nothing at the start, then the syllables.
    expect(fill('usual')).toBe(0);
    const usual = sound.state.events;
    usual?.frame(1);
    await flushPromises();
    expect(fill('usual')).toBeCloseTo(85, 3);
    // Another recording stops the first; a frame of the first then changes nothing.
    await play('quiet').trigger('click');
    await flushPromises();
    expect(sound.state.stopped).toBe(1);
    expect(play('usual').attributes('aria-label')).toBe('Aufnahme „normal“ abspielen');
    usual?.frame(2);
    await flushPromises();
    expect(fill('quiet')).toBe(0);
    // The same one again stops it; a recording that ends gives its button back.
    await play('quiet').trigger('click');
    await flushPromises();
    expect(sound.state.stopped).toBe(2);
    expect(play('quiet').attributes('aria-label')).toBe('Aufnahme „leise“ abspielen');
    await play('loud').trigger('click');
    sound.state.events?.ended();
    await flushPromises();
    expect(play('loud').attributes('aria-label')).toBe('Aufnahme „laut“ abspielen');
    // Leaving the result stops what plays.
    await play('loud').trigger('click');
    await wrapper.get('[data-testid="round-again"]').trigger('click');
    await flushPromises();
    expect(sound.state.stopped).toBe(3);
  });

  it('plays a recorded tile, and nothing while a recording runs', async () => {
    const wrapper = await live();
    expect(wrapper.find('[data-testid="play-quiet"]').exists()).toBe(false);
    await recordAt(wrapper, 'quiet', -20);
    const play = wrapper.get('[data-testid="play-quiet"]');
    expect(play.attributes('aria-label')).toBe('Aufnahme „leise“ abspielen');
    await play.trigger('click');
    expect(sound.state.played).toHaveLength(1);
    expect(play.attributes('aria-label')).toBe('Aufnahme „leise“ anhalten');
    await wrapper.get('[data-testid="record-usual"]').trigger('click');
    await flushPromises();
    expect(sound.state.stopped).toBe(1);
    expect(play.attributes('aria-label')).toBe('Aufnahme „leise“ abspielen');
    expect(play.attributes('disabled')).toBeDefined();
  });

  it('records one loudness anew from the result', async () => {
    const wrapper = await live();
    await round(wrapper, -10, -9, -4.5);
    const again = wrapper.get('[data-testid="round-again"]');
    expect(again.text()).toBe('„leise“ neu aufnehmen');
    await again.trigger('click');
    await flushPromises();
    expect(tile(wrapper, 'quiet').attributes('data-state')).toBe('redo');
    expect(useRoundStore().round).toBe(1);
  });

  it('notes the position of the control with each round and estimates it from two rounds', async () => {
    const wrapper = await live();
    const field = () => wrapper.get('[data-testid="control-position"]');
    const notes = () => wrapper.get('[data-testid="round-notes"]').text();
    expect(field().attributes('type')).toBe('number');
    expect(wrapper.get('[data-testid="adjust-steps"]').text()).toContain(
      'Skala 0 bis 100. Ab zwei Runden, deren Stellungen mindestens 10 auseinanderliegen',
    );
    expect(wrapper.find('[data-testid="round-notes"]').exists()).toBe(false);
    await field().setValue('100');
    expect(useAdjustStore().controlPosition).toBe('100');
    await round(wrapper, -14, -1, -0.5);
    expect(notes()).toBe('Runde 1: 100normal −1,0 dBFS');
    expect(wrapper.find('[data-testid="position-scale"]').exists()).toBe(false);
    // The field now belongs to the next round.
    await field().setValue('80');
    expect(notes()).toContain('Runde 1: 100');
    await wrapper.get('[data-testid="round-again"]').trigger('click');
    await round(wrapper, -17, -4, -1.2);
    expect(notes()).toBe('Runde 1: 100normal −1,0 dBFSRunde 2: 80normal −4,0 dBFS');
    expect(wrapper.get('[data-testid="instruction"] p').text()).toContain(
      'Um etwa 5 dB, auf Stellung etwa 47.',
    );
    expect(wrapper.get('[data-testid="estimate-mark"]').text()).toBe('Richtwert 47');
    expect(wrapper.get('[data-testid="estimate-text"]').text()).toBe(
      'Richtwert: Stellung etwa 47. Stellungen von etwa 27 bis 67 führen voraussichtlich in den Zielbereich.',
    );
    // A knob on the device takes free text and gives no estimate.
    await wrapper.get('[data-testid="gain-place"] [role="radio"]:last-child').trigger('click');
    expect(field().attributes('type')).toBe('text');
    expect(wrapper.get('[data-testid="adjust-steps"]').text()).toContain(
      'Wird mit jeder Runde vermerkt und steht im Profil.',
    );
    expect(wrapper.find('[data-testid="position-scale"]').exists()).toBe(false);
    await field().setValue('1 Uhr');
    expect(useAdjustStore().controlPosition).toBe('1 Uhr');
  });

  it('names a round without a position, and the position the profile keeps', async () => {
    const wrapper = await live();
    await round(wrapper, -14, -2, -1);
    expect(wrapper.get('[data-testid="round-notes"]').text()).toBe('Runde 1: –normal −2,0 dBFS');
    await wrapper.get('[data-testid="control-position"]').setValue('47');
    await wrapper.get('[data-testid="round-again"]').trigger('click');
    await round(wrapper, -20, -9, -4.5);
    expect(wrapper.get('[data-testid="instruction"] p').text()).toContain(
      'Das Profil hält die Stellung 47 und die drei Aufnahmen fest.',
    );
    // The completion asks for no change: a position corrected now belongs to the completed round.
    await wrapper.get('[data-testid="control-position"]').setValue('48');
    expect(wrapper.get('[data-testid="instruction"] p').text()).toContain(
      'Das Profil hält die Stellung 48 und die drei Aufnahmen fest.',
    );
    expect(wrapper.get('[data-testid="round-notes"]').text()).toContain('Runde 2: 48');
  });

  it('names a processed signal below the tiles', async () => {
    setMicrophoneApi(fakeMicrophone({ autoGainControl: true }).api);
    const wrapper = await live();
    tap.speak(3, -8, -20);
    await flushPromises();
    expect(wrapper.get('[data-testid="advice"]').text()).toContain('bearbeitet das Signal');
  });

  it('names the microphone in general while the browser hides its name, and the start', async () => {
    microphone.state.devices = [];
    const wrapper = mount(AdjustTab);
    const started = useMicrophoneStore().start();
    await wrapper.vm.$nextTick();
    expect(band(wrapper)).toBe('Messung startet …');
    await started;
    await flushPromises();
    expect(band(wrapper)).toBe('Aufnahme · Runde 1 · Mikrofon');
  });

  it('shows the error of a failed start on the stage and names the state in the band', async () => {
    const wrapper = mount(AdjustTab);
    const cases = [
      ['NotAllowedError', 'Kein Zugriff auf das Mikrofon', 'Zugriff auf das Mikrofon verweigert'],
      ['NotFoundError', 'Kein Mikrofon', 'kein Mikrofon angeschlossen'],
      ['NotReadableError', 'Keine Messung', 'belegt oder nicht lesbar'],
    ] as const;
    for (const [name, bandText, message] of cases) {
      microphone.state.failure = named(name);
      await useMicrophoneStore().start();
      await flushPromises();
      expect(band(wrapper)).toBe(bandText);
      expect(wrapper.get('[data-testid="stage-error"]').text()).toContain(message);
      expect(wrapper.get('[data-testid="stage-error"]').attributes('role')).toBe('alert');
    }
  });

  it('names an unplugged microphone', async () => {
    const wrapper = mount(AdjustTab);
    await useMicrophoneStore().start();
    microphone.state.ended?.();
    await flushPromises();
    expect(band(wrapper)).toBe('Kein Mikrofon');
    expect(wrapper.get('[data-testid="stage-error"]').text()).toContain('getrennt');
  });
});
