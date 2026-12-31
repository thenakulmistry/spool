# Spool

A minimal, lightweight Chrome extension that adds a progress bar and a speed toggle to Instagram Reels on desktop.

![A reel with Spool's progress bar, time and speed toggle at the bottom](store/screenshot-1.png)

## Features

- **Seek:** click or drag the progress bar, with the time shown as you hover.
- **Speed:** switch between 1x and 2x. Your choice is remembered.
- **Out of the way:** the controls sit beside the sound icon and stay hidden until you hover over them.
- **Light:** about 10 KB of code, and nothing animates while the controls are hidden.

It works on reels and on videos in the feed. Stories are left alone.

![The speed toggle in three steps: 1x, a 2x preview on hover, and 2x after a click](store/screenshot-2.png)

## Install

1. Download or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `spool` folder.
4. Refresh Instagram.

## Privacy

Spool runs only on instagram.com. It collects nothing and makes no network requests. Your speed setting is stored in your browser.

## Development

Plain JavaScript and CSS, with no dependencies or build step. After a change, reload the extension in `chrome://extensions` and refresh Instagram.

---

Spool is not affiliated with or endorsed by Instagram or Meta.
