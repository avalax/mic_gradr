# mic_gradr

**Shows whether your microphone is set to the right level.** Speak as you usually do; the app
measures the level the microphone delivers to the browser, judges it against the target range for
speech and shows the peak, the mean and the noise.

![The tab "Adjust level" of mic_gradr while measuring speech in the target range](docs/preview.png)

**Open the app: <https://avalax.github.io/mic_gradr/>**

Everything runs in your browser. The sound never leaves your computer.

## What you need

- a current Chrome, Edge or Firefox
- a microphone, and the permission to use it in the browser

## How it works

1. **Start the measurement** with the switch at the top right and allow the browser to use the
   microphone.
2. **Speak** in your usual volume and at your usual distance from the microphone. The tab "Adjust
   level" names the verdict: level in the target range, too high, too low or clipped.
3. **Change the input volume** of your operating system or the gain of your audio interface until the
   verdict reads "Level in the target range". The display follows every change at once.
4. The tab **"Level"** shows all measured values: the held peak, the mean, the noise floor, the
   signal-to-noise ratio, the clippings and the headroom to 0 dBFS.

The target range for speech: peaks between −12 and −6 dBFS, the mean between −24 and −16 dBFS.

## Questions

**Why does the app not read the input volume of my operating system?** A browser can neither read
nor change it. The app measures its effect on the level instead.

**What does "Measurement not reliable" mean?** The browser processes the signal (automatic gain
control, noise or echo suppression) although the app asked for the signal as it is. The level shown
is then not the level of the input.

**Can I change the language?** The app follows your browser (English or German). You can change it in
settings → Language.

**Which version do I have?** The line at the bottom of the page names it. A preview of a pull request
adds its number.

**Where does my sound go?** Nowhere. The app measures it in your browser and keeps nothing.

## Known limits

- The guide values in dB are approximate: neither the controls of the operating systems nor the knobs
  of audio interfaces are marked in dB.

## License

[MIT](LICENSE)
