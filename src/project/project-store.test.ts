// @vitest-environment happy-dom
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';

import { setLocale } from '../lang';
import { setLevelTap, setMicrophoneApi } from '../microphone/microphone-store';
import { useProfileStore } from '../profile/profile-store';
import { chosenFile, notReadable } from '../test-support/chosen-file';
import { fakeMicrophone, fakeTap } from '../test-support/fake-microphone';
import { fakeHandle, installedDialogs } from '../test-support/file-dialogs';
import { emptyProfileStorage, sampleProfile } from '../test-support/profiles';

import { PROJECT_FORMAT, serializeProject } from './project';
import { PROJECT_FILE_NAME, useProjectStore } from './project-store';

const download = vi.hoisted(() => vi.fn());
vi.mock('./download', () => ({ downloadFile: download }));

// The name and the content of the file saved last.
function lastDownload(): { name: string; text: string } {
  const [name, text] = download.mock.calls.at(-1) as [string, string, string];
  return { name, text };
}

const projectText = (controlPosition: string) =>
  serializeProject(sampleProfile({ controlPosition }), {
    savedAt: '2026-12-08T14:00:00.000Z',
    withRecording: true,
  });

describe('useProjectStore', () => {
  const globals = globalThis as unknown as Record<string, unknown>;
  // The store hands what the browser throws to the console.
  let warn: MockInstance<typeof console.warn>;

  beforeEach(() => {
    setActivePinia(createPinia());
    emptyProfileStorage();
    setMicrophoneApi(fakeMicrophone().api);
    setLevelTap(fakeTap().open);
    download.mockReset();
    warn = vi.spyOn(console, 'warn').mockReturnValue();
  });

  afterEach(() => {
    delete globals.showOpenFilePicker;
    delete globals.showSaveFilePicker;
    warn.mockRestore();
    vi.useRealTimers();
  });

  it('saves the profile as a project file, without a message', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-08T14:00:00Z') });
    const project = useProjectStore();
    await project.save(sampleProfile());
    expect(lastDownload()).toEqual({ name: PROJECT_FILE_NAME, text: projectText('47') });
    expect(project.error).toBeNull();
  });

  it('leaves the recordings out when the checkbox says so', async () => {
    const project = useProjectStore();
    expect(project.withRecording).toBe(true);
    project.setWithRecording(false);
    await project.save(sampleProfile());
    expect(JSON.parse(lastDownload().text)).not.toHaveProperty('recordings');
  });

  it('replaces the profile with the one of a loaded file and saves under its name', async () => {
    const project = useProjectStore();
    const profile = useProfileStore();
    await profile.adopt(sampleProfile());
    await project.loadChosen(chosenFile('mein-projekt.json', projectText('Regler auf 2 Uhr')));
    expect(project.error).toBeNull();
    expect(profile.profile?.controlPosition).toBe('Regler auf 2 Uhr');
    await project.save(sampleProfile());
    expect(lastDownload().name).toBe('mein-projekt.json');
  });

  it('names a faulty file, keeps the profile and does not take the name of the file', async () => {
    const project = useProjectStore();
    const profile = useProfileStore();
    await profile.adopt(sampleProfile());
    await project.loadChosen(chosenFile('kaputt.json', '{"format":"x"}'));
    expect(project.error).toBe(
      'Die Projektdatei ließ sich nicht öffnen. Unbekanntes Format, erwartet wird „mic_gradr-project/1“.',
    );
    await project.loadChosen(
      chosenFile('kaputt.json', JSON.stringify({ format: PROJECT_FORMAT, profile: {} })),
    );
    expect(project.error).toBe(
      'Die Projektdatei ließ sich nicht öffnen. Im Profil fehlt die Angabe „device“ oder sie ist ungültig.',
    );
    await project.loadChosen(
      chosenFile(
        'kaputt.json',
        JSON.stringify({
          ...JSON.parse(projectText('47')),
          recordings: { quiet: { encoding: 'mp3' } },
        }),
      ),
    );
    expect(project.error).toBe(
      'Die Projektdatei ließ sich nicht öffnen. Eine Tonaufnahme ist ungültig.',
    );
    // The message follows a switch of the language.
    setLocale('en');
    expect(project.error).toBe(
      'The project file could not be opened. A sound recording is not valid.',
    );
    expect(profile.profile).toEqual(sampleProfile());
    // Saving clears the message and keeps the default name.
    await project.save(sampleProfile());
    expect(project.error).toBeNull();
    expect(lastDownload().name).toBe(PROJECT_FILE_NAME);
  });

  it('opens a file in the system dialog and saves it there again', async () => {
    const opened = fakeHandle('mein-projekt.json', projectText('47'));
    const chosen = fakeHandle('mein-projekt.json');
    const showSaveFilePicker = vi.fn().mockResolvedValue(chosen.handle);
    Object.assign(globals, {
      showOpenFilePicker: vi.fn().mockResolvedValue([opened.handle]),
      showSaveFilePicker,
    });
    const project = useProjectStore();
    await project.open(installedDialogs());
    expect(project.error).toBeNull();
    expect(useProfileStore().profile).toEqual(sampleProfile());
    await project.save(sampleProfile());
    expect(showSaveFilePicker).toHaveBeenCalledWith(
      expect.objectContaining({ suggestedName: 'mein-projekt.json', startIn: opened.handle }),
    );
    expect(chosen.written).toHaveLength(1);
  });

  it('keeps everything as it is when a dialog is cancelled', async () => {
    const abort = new DOMException('The user aborted a request.', 'AbortError');
    const showSaveFilePicker = vi.fn().mockRejectedValue(abort);
    Object.assign(globals, {
      showOpenFilePicker: vi.fn().mockRejectedValue(abort),
      showSaveFilePicker,
    });
    const project = useProjectStore();
    await project.open(installedDialogs());
    await project.save(sampleProfile());
    await project.save(sampleProfile());
    const [options] = showSaveFilePicker.mock.lastCall as [{ suggestedName: string }];
    expect(options.suggestedName).toBe(PROJECT_FILE_NAME);
    expect(project.error).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it('names why a file cannot be saved in its own words, the browser in the console', async () => {
    const full = new DOMException('Quota exceeded.', 'QuotaExceededError');
    const unknown = new DOMException('The operation failed.', 'UnknownError');
    Object.assign(globals, {
      showOpenFilePicker: vi.fn(),
      showSaveFilePicker: vi.fn().mockRejectedValueOnce(full).mockRejectedValueOnce(unknown),
    });
    const project = useProjectStore();
    await project.save(sampleProfile());
    expect(project.error).toBe(
      'Das Projekt ließ sich nicht speichern. Auf dem Laufwerk ist kein Platz mehr frei.',
    );
    expect(warn).toHaveBeenLastCalledWith(full);
    // An error that names no reason leaves only what failed.
    await project.save(sampleProfile());
    expect(project.error).toBe('Das Projekt ließ sich nicht speichern.');
    expect(warn).toHaveBeenLastCalledWith(unknown);
  });

  it('names why a file cannot be opened, in the dialog as in the file input', async () => {
    const denied = new DOMException('Not allowed.', 'NotAllowedError');
    Object.assign(globals, {
      showOpenFilePicker: vi.fn().mockRejectedValueOnce(denied),
      showSaveFilePicker: vi.fn(),
    });
    const project = useProjectStore();
    await project.open(installedDialogs());
    expect(project.error).toBe(
      'Die Projektdatei ließ sich nicht öffnen. Der Browser hat den Zugriff auf die Datei verweigert.',
    );
    expect(warn).toHaveBeenLastCalledWith(denied);
    project.dismiss();
    expect(project.error).toBeNull();
    await project.loadChosen(chosenFile('mein-projekt.json', notReadable()));
    expect(project.error).toBe(
      'Die Projektdatei ließ sich nicht öffnen. Die Datei lässt sich nicht lesen.',
    );
  });
});
