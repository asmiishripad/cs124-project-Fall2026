# Winter Guide

Winter Guide is a web app that tells you what to wear each day, using the clothes you own and the
live forecast. It also helps you choose a winter jacket, gloves, boots, hat, and scarf that fit your
budget. It's for students facing winter in Champaign-Urbana, Illinois, especially their first one.

## Try it

There's no online version yet, so start it on your computer first (see
[Run it from the code](#run-it-from-the-code)). Then:

1. Open **My clothes** and tap what you own, or tap **Add a typical set**.
2. Open **Today's outfit** to see what to wear right now, and why.
3. Open **Find winter gear** to see three suggested jackets and compare real ones side by side.

Not cold out? Add `?demo=frostbite` or `?demo=icy` to the end of the address to see sample winter
weather.

Your clothes and choices are saved only in your browser. Many jacket warmth numbers are estimates,
and the app labels them. Prices were checked in October and November 2026, so they may have changed.

## Run it from the code

You need [Node.js](https://nodejs.org/) 24 or newer. Download this project, open a terminal in its
folder, and run:

```bash
npm install
npm run dev
```

Then open the `localhost` address it prints. To run the tests, use `npm test`.

## Built with

[React](https://react.dev/), TypeScript, and [Vite](https://vite.dev/), tested with
[Vitest](https://vitest.dev/). Weather comes from [Open-Meteo](https://open-meteo.com/), which needs
no account or key.

## How it was made

I built this by directing [Claude Code](https://claude.com/claude-code): I decided what the app
should do, tried it, and asked for changes, and Claude wrote the code. The [ai-logs](ai-logs) folder
has the session logs, cleaned of private details, as the record of how. [PLAN.md](PLAN.md) has the
decisions and history.
