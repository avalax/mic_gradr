# mic_gradr

**Shows whether your microphone is set to the right level.** Speak as you usually do; the app
measures the level the microphone delivers to the browser, judges it against the target range for
speech and shows the peak, the mean and the noise.

![The tab "Adjust level" of mic_gradr after the level of the speech was adjusted](docs/preview.png)

**Open the app: <https://avalax.github.io/mic_gradr/>**

Everything runs in your browser. The sound never leaves your computer, except as the sound
recording in a project file you save.

## What you need

- a current Chrome, Edge or Firefox
- a microphone, and the permission to use it in the browser

## How it works

1. **Start the measurement** with the switch at the top right and allow the browser to use the
   microphone.
2. **Choose where the input volume is set:** in the operating system, or on the audio interface or
   the microphone. The app remembers the choice for each microphone.
3. **Read the text aloud** that the tab "Adjust level" shows, in your usual volume and at your usual
   distance from the microphone. The tab names the verdict and which control to change, in which
   direction and by about how much.
4. **Change the control** until the verdict reads "Level in the target range". The display follows
   every change at once. When the peaks stay in the target range for 10 s, the tab reads "Level
   adjusted". If you like, note the position of the control beforehand ("47", "knob at 2 o'clock").
5. The tab **"Check level"** is where the finished adjustment is tested: speak freely and read all
   measured values, the held peak, the mean, the noise floor, the signal-to-noise ratio, the
   clippings and the headroom to 0 dBFS.
6. The tab **"Profile"** keeps the setting with which the microphone lay in the target range: the
   microphone, the place and position of the control, the measured values and the last 10 s before
   the completion as a sound recording. **Save project** writes it to a file, with the sound
   recording unless you clear "Include the sound recording"; **Load project** brings it back, on
   this or another computer.

The target range for speech: peaks between −12 and −6 dBFS, the mean between −24 and −16 dBFS.
Settings → Target range changes it in whole dBFS; a change applies at once to the verdict, the
display and the instruction, and the browser keeps it.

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

**What is recorded?** Only the last seconds before the completion of the adjustment, 10 s unless
you choose 5, 20 or 30 s in settings → Sound recording. The recording stays in your browser with the
profile; it leaves it only in a project file you save, as a WAV file in Base64.

**Can I change the language?** The app follows your browser (English or German). You can change it in
settings → Language.

**Which version do I have?** The line at the bottom of the page names it. A preview of a pull request
adds its number.

**Where does my sound go?** Nowhere. The app measures it in your browser and keeps no sound.

**Where is my profile kept?** In your browser, until the next adjustment or a loaded project
replaces it. Only "Save project" puts it into a file.

## Known limits

- The guide values in dB are approximate: neither the controls of the operating systems nor the knobs
  of audio interfaces are marked in dB. The display decides.

## License

[MIT](LICENSE)
