// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';

import { setLevelTap, setMicrophoneApi, useMicrophoneStore } from '../microphone/microphone-store';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';

import { useAdjustStore } from './adjust-store';
import { useRoundStore } from './round-store';
import type { Completion } from './round-store';

describe('useRoundStore', () => {
  let tap: ReturnType<typeof fakeTap>;

  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    tap = fakeTap();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(tap.open);
  });

  // Records the chosen loudness, speaking at the given peak for the length of a recording.
  function recordAt(peak: number): void {
    useRoundStore().record();
    tap.speak(5.2, peak, peak - 10);
  }

  async function live() {
    const microphone = useMicrophoneStore();
    await microphone.start();
    return { microphone, rounds: useRoundStore() };
  }

  it('records the chosen loudness for its length and then chooses the next one', async () => {
    const rounds = useRoundStore();
    rounds.record();
    expect(rounds.recording).toBeNull();
    const { microphone } = await live();
    expect(rounds.chosen).toBe('quiet');
    rounds.record();
    expect(rounds.recording).toBe('quiet');
    tap.speak(2.4, -20, -30);
    expect(rounds.progress).toBeCloseTo(0.48, 2);
    // A second start while recording changes nothing.
    rounds.record();
    expect(microphone.measuredSeconds).toBeCloseTo(2.4, 6);
    tap.speak(2.8, -20, -30);
    expect(rounds.recording).toBeNull();
    expect(rounds.progress).toBe(0);
    expect(rounds.takes.quiet?.peak).toBeCloseTo(-20, 6);
    expect(rounds.takes.quiet?.recording.samples).toHaveLength(240_000);
    expect(rounds.chosen).toBe('usual');
    expect(rounds.step).toBe('recording');
    expect(rounds.shown).toBeNull();
  });

  it('shows the result after the third recording and completes a round in the target range', async () => {
    const { rounds } = await live();
    const completions: Completion[] = [];
    rounds.onComplete((completion) => {
      completions.push(completion);
    });
    recordAt(-20);
    recordAt(-9);
    expect(rounds.shown).toBeNull();
    recordAt(-4.5);
    expect(rounds.step).toBe('result');
    expect(rounds.shown?.result.verdict).toBe('inTarget');
    expect(rounds.completedRound).toBe(1);
    expect(completions).toHaveLength(1);
    expect(completions[0]?.takes.usual.peak).toBeCloseTo(-9, 6);
    expect(completions[0]?.position).toBe('');
    // The completion asks for no change, so a position entered now is that of the completed round.
    useAdjustStore().noteControlPosition(' 47 ');
    expect(completions).toHaveLength(2);
    expect(completions[1]).toMatchObject({ round: 1, position: '47' });
    expect(rounds.notes).toMatchObject([{ round: 1, position: '47' }]);
    expect(rounds.shown?.position).toBe('47');
    // In the next round the field belongs to that round again.
    rounds.again();
    useAdjustStore().noteControlPosition('50');
    expect(completions).toHaveLength(2);
    expect(rounds.notes).toMatchObject([{ round: 1, position: '47' }]);
  });

  it('judges a round outside the target, and the next round begins empty', async () => {
    const { rounds } = await live();
    recordAt(-14);
    recordAt(-2);
    recordAt(-1);
    expect(rounds.shown?.result.verdict).toBe('tooHigh');
    expect(rounds.completedRound).toBeNull();
    rounds.again();
    expect(rounds.round).toBe(2);
    expect(rounds.takes).toEqual({});
    expect(rounds.step).toBe('recording');
    expect(rounds.chosen).toBe('quiet');
  });

  it('records one loudness anew from the result', async () => {
    const { rounds } = await live();
    recordAt(-10);
    recordAt(-9);
    recordAt(-4.5);
    expect(rounds.shown?.result.retake).toBe('quiet');
    rounds.retake('quiet');
    expect(rounds.step).toBe('recording');
    expect(rounds.chosen).toBe('quiet');
    expect(rounds.shown).toBeNull();
    recordAt(-20);
    expect(rounds.step).toBe('result');
    expect(rounds.completedRound).toBe(1);
  });

  it('keeps a loudness chosen whose recording held no speech', async () => {
    const { rounds } = await live();
    rounds.record();
    tap.feed(5.2, -90, -90);
    expect(rounds.silent).toBe('quiet');
    expect(rounds.takes.quiet).toBeUndefined();
    expect(rounds.chosen).toBe('quiet');
    rounds.choose('usual');
    expect(rounds.silent).toBeNull();
    expect(rounds.chosen).toBe('usual');
  });

  it('aborts a recording, and keeps the choice while one runs', async () => {
    const { rounds, microphone } = await live();
    rounds.record();
    rounds.choose('loud');
    expect(rounds.chosen).toBe('quiet');
    rounds.abort();
    expect(rounds.recording).toBeNull();
    tap.speak(6, -20, -30);
    expect(rounds.takes.quiet).toBeUndefined();
    // Stopping the measurement ends a recording as well.
    rounds.record();
    microphone.stop();
    await nextTick();
    expect(rounds.recording).toBeNull();
  });

  it('notes the position when the result of a round appears, once per round', async () => {
    const { rounds } = await live();
    const adjust = useAdjustStore();
    adjust.noteControlPosition(' 100 ');
    recordAt(-10);
    recordAt(-2);
    recordAt(-1);
    expect(rounds.notes).toMatchObject([{ round: 1, position: '100' }]);
    expect(rounds.notes[0]?.peak).toBeCloseTo(-2, 6);
    // A recording made anew notes the round again, with the position entered by then.
    adjust.noteControlPosition('90');
    rounds.retake('quiet');
    recordAt(-14);
    expect(rounds.notes).toMatchObject([{ round: 1, position: '90' }]);
    expect(rounds.shown?.position).toBe('90');
    rounds.again();
    adjust.noteControlPosition('70');
    recordAt(-17);
    recordAt(-5);
    recordAt(-1.5);
    expect(rounds.notes.map((note) => note.position)).toEqual(['90', '70']);
    // 20 steps lowered the peak by 3 dB; the estimate is for the control of the operating system.
    expect(rounds.shown?.estimate).toMatchObject({ kind: 'estimate', position: 70 });
    adjust.chooseGainPlace('device');
    expect(rounds.shown?.estimate).toBeNull();
  });

  it('starts again with round 1 for another microphone, not for the same one', async () => {
    const { rounds, microphone } = await live();
    recordAt(-20);
    recordAt(-9);
    recordAt(-4.5);
    rounds.again();
    recordAt(-20);
    microphone.stop();
    await microphone.start();
    expect(rounds.takes.quiet).toBeDefined();
    await microphone.selectDevice('array');
    expect(rounds.takes.quiet).toBeUndefined();
    expect(rounds.notes).toEqual([]);
    expect(rounds.round).toBe(1);
  });
});
