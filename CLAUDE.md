# Winter Guide

My personal project: a web app that helps students get through Champaign-Urbana winters.

## The app

- **Today's outfit:** suggests what to wear from the live Champaign forecast (including wind chill)
  and the clothes I own.
- **My clothes:** the jackets, layers, accessories, and rain gear I own, and how ready they are for
  winter.
- **Find winter gear:** recommends real jackets, gloves, hats, boots, and scarves for a budget and
  needs, and compares them side by side with specs in the same units.
- A wishlist and searchable help open from the header.

The planned features are finished. The app isn't deployed; a public Netlify link is optional.
`README.md` is a short introduction. `PLAN.md` holds the history, decisions, and past problems:
check it before changing how something works, and update it when a decision changes.

## Platform and stack

- Web app for phones and laptops, built with Vite, React, and TypeScript.
- Tested with Vitest and Testing Library, linted with oxlint, formatted with Prettier.
- No server or accounts. Clothes and choices are saved in the browser's `localStorage`.
- Weather, past winters, and city search come from Open-Meteo, which needs no API key.
- Jacket data is in `src/jackets.ts`; other gear is in `src/accessories.ts`.

## Commands

Requires Node.js 24 or newer.

```bash
npm install           # install dependencies
npm run dev           # run locally, then open the localhost link it prints
npm test              # run the tests once
npm run lint          # check for common mistakes
npm run format        # format src/ with Prettier
npm run format:check  # check formatting without changing files
npm run build         # type-check and build into dist/
```

Add `?demo=icy` or `?demo=frostbite` to the local address to see those warnings with sample weather.

## App conventions

- **Never guess or make up data the app shows as fact,** such as a jacket's specs. Say no data was
  found and ask the user to enter it manually.
- Label warmth numbers as a brand rating or our estimate. Gear with neither says "No warmth rating
  found".
- Change a price only when the brand's page, or the page the app links to, shows a different regular
  price. Sale prices don't count. If a price can't be confirmed, keep its old check date.
- The budget buys the jacket first. Gloves, a hat, boots, and a scarf fit what's left.
- For that other gear, a real rating that covers the day comes before a store's "Warmer" or
  "Warmest" label.
- In rain, suggest an umbrella I own even with a waterproof jacket.
- Decide everything in °F. The °C switch only changes how temperatures are displayed.

## Working with me

- **Conversational style:** you do most of the coding; I guide direction and review results.
- I'll say what done looks like (what I'll see in the app when it works) rather than list steps. Work
  out the steps, and tell me when you make a choice I might want to overrule.
- Don't ask for approval on routine choices or check in every few minutes. Work through the task,
  make reasonable calls, and report once at the end with what you did and the choices I might want to
  overrule. Only ask first for things that truly need me (accounts, sign-ins, downloads).
- Teach as we work: give detailed yet concise explanations of each part of the code.
- After each major milestone, ask me about 2 questions to check my understanding.
