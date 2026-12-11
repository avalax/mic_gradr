# mic_gradr

**Shows whether your microphone is set to the right level.** Read a short text quiet, usual and
loud; the app judges each recording against its range, says which control to change and by about
how much, and estimates the position for the control of your operating system. Then speak freely to
test the setting with the peak, the mean and the noise.

![The tab "Adjust level" of mic_gradr after a second round brought the speech into its ranges](docs/preview.png)

**Open the app: <https://avalax.github.io/mic_gradr/>**

Everything runs in your browser. The sound never leaves your computer, except as the recordings
in a project file you save.

## What you need

- a current Chrome, Edge or Firefox
- a microphone, and the permission to use it in the browser

## How it works

1. **Start the measurement** with the switch at the top right and allow the browser to use the
   microphone.
2. **Choose where the input volume is set:** in the operating system, or on the audio interface or
   the microphone. The app remembers the choice for each microphone.
3. **Enter the position of the control** under "Steps": for the operating system its number from 0
   to 100, for a knob on the device a note such as "2 o'clock". It is noted with each round.
4. **Record the text three times** that the tab "Adjust level" shows: quiet, usual and loud, at your
   usual distance from the microphone. ● starts a recording, which lasts 5 s unless you choose 3 or
   10 s in settings → Sound recording; ■ aborts it. The tile of each loudness follows the level, and
   the read words are marked: green inside the range of that loudness, yellow above, gray below,
   red when clipped.
5. **Read the result:** each recording against its own range, the verdict of the round and which
   control to change, in which direction and by about how much; ▷ plays a recording, as do the
   tiles of the recorded ones. From two rounds whose positions lie at least 10 apart, the result
   also names a guide position for the control of the operating system and shows it on its scale.
   Change the control, enter its new position and choose "Record again" for the next round; a
   recording read too loud or too quiet is recorded anew on its own. When all three lie in their
   ranges, the tab reads "Level adjusted".
6. The tab **"Check level"** is where the finished adjustment is tested: speak freely and read all
   measured values, the held peak, the mean, the noise floor, the signal-to-noise ratio, the
   clippings and the headroom to 0 dBFS.
7. The tab **"Profile"** keeps the setting with which the microphone lay in the target range: the
   microphone, the place and position of the control, the measured values and the three recordings
   of the round that completed the adjustment. **Save project** writes it to a file, with the
   recordings unless you clear "Include the sound recording"; **Load project** brings it back, on
   this or another computer.

The target range for speech: peaks between −12 and −6 dBFS, the mean between −24 and −16 dBFS.
Quiet speech should peak between 20 dB above the noise and −12 dBFS, loud speech between −6 and
−3 dBFS. Settings → Target range changes it in whole dBFS; a change applies at once to the ranges,
the verdict and the display, and the browser keeps it.

## Questions

**Why does the app not read the input volume of my operating system?** A browser can neither read
nor change it. The app measures its effect on the level instead.

**Where is the control of my operating system?** The tab "Adjust level" names the way to it for
Windows, macOS and Linux. On Windows a link opens the sound settings.

**How do I measure another microphone?** Settings (the gear) → Microphone. The list names every
microphone the browser offers; a choice applies at once. Below it is what the browser reports about
the device.

**What does "Measurement not reliable" mean?** The browser processes the signal (automatic gain
control, noise or echo suppression) although the app asked for the signal as it is. The level shown
is then not the level of the input. Settings → Processing by the browser names what it does. There
you can also measure with that processing on purpose, to see the level a conferencing program in the
browser gets.

**What is recorded?** Only the three recordings of each round, 5 s each unless you choose 3 or
10 s in settings → Sound recording. The profile keeps those of the round that completed the
adjustment; they stay in your browser and leave it only in a project file you save, as WAV files in
Base64.

**Can I change the language?** The app follows your browser (English or German). You can change it in
settings → Language.

**Which version do I have?** The line at the bottom of the page names it. A preview of a pull request
adds its number.

**Where does my sound go?** Nowhere. The app measures it in your browser and keeps no sound but the
recordings of the adjustment.

**Where is my profile kept?** In your browser, until the next adjustment or a loaded project
replaces it. Only "Save project" puts it into a file.

## Known limits

- The guide values in dB are approximate: neither the controls of the operating systems nor the knobs
  of audio interfaces are marked in dB. The display decides.
- The guide position assumes that the control changes the level evenly in dB between two rounds,
  which no operating system promises. The next round shows how close it came.

## License

[MIT](LICENSE)
