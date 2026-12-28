# Final video outline: Winter Guide

Rewritten 2026-11-25 to follow the course's video guidelines: show the app working (screen
recording, no slides), start with what it's for, demo each major screen, one feature you're proud
of, your process, and what's not done. **At most 5 minutes. Shortened on Nov 26 to about 3:45** (the
fuller version rehearsed that day took 4:35). Say things in your own words: the suggested lines are
only a guide, and the quotes are yours, from PLAN.md.

## Before recording (5 minutes)

- Record **in daylight** (before about 4:30): the 5:15 PM walk only gets its after-dark warning
  before sunset.
- Start the app (`npm run dev`) and open http://localhost:5173/ in Safari. Make the window full
  screen and close other tabs.
- Your real clothes should be in My clothes, so Today's outfit names your jacket.
- Clear anything left from trying the app, so each step starts fresh on camera:
  - Today's outfit: remove a 5:15 PM walk time if it's there (its ×), so you can add it live.
  - Find winter gear: set **Fit** to **Either**. If a yellow note says "You changed your answers",
    press **Suggest a jacket**; if a "Comparing" bar is at the bottom, press **Clear**; set the
    budget back to **Any** and press Suggest a jacket, so tapping $600 on camera visibly changes the
    kit.
  - If a **Matching "…" ×** chip is above the jacket list, tap its × so the list starts full.
  - The jacket you'll ♡ Save on camera (Metropolis) shouldn't already be in your wishlist.
- Click once on an empty part of the page before pressing **/**, so the keyboard isn't in a text box
  (there, / just types a slash).
- Open one more tab ready for the icy-sidewalk example: http://localhost:5173/?demo=icy (it shows a
  "Demo weather" banner, so say it's an example).
- Use the screen recorder (Shift-Command-5 on a Mac, "Record Selected Portion", with the microphone
  set under Options).

## 1. What it's for (15 seconds)

Show the app's first screen while you say it.

> "This is Winter Guide, for students facing their first Champaign-Urbana winter, like me. It
> answers two questions: which winter gear should I buy, and what should I wear this morning?"

## 2. Demo each screen (about 1¾ minutes)

1. **Today's outfit** (40 seconds)
   - "Every morning I open this. It uses the live Champaign forecast, with wind chill, and picks
     from the clothes I own." Point at **Wear your …**, the reason under each item, and **the next 2
     days**.
   - **When are you outside?**: add 5:15 PM (in Safari, also click the AM/PM part and choose
     **PM**). "It plans for my walk, and warns me it's after dark."
   - **How did this outfit feel?**: tap one. "After a few answers, it learns whether I run cold, on
     chilly, cold, and bitter days separately."
   - Switch to the icy demo tab: "When freezing rain is coming, it warns about icy sidewalks; this
     is example weather." Switch back.
2. **My clothes** (15 seconds): "I tap what I own once," and **Ready for winter?** checks my clothes
   against typical Champaign days and links to what's missing.
3. **Find winter gear** (45 seconds)
   - Still on My clothes, press **/**: "/ jumps straight to the search." Type **Metropolis**, tap
     **♡ Save** right in the results, then **Show its card**.
   - Scroll up to **Your top 3**, planned for a cold Champaign day, with a reason under each. Tap
     **$600**, then **Suggest a jacket**: **Complete the kit** buys the jacket first, then gloves, a
     hat, boots, and a scarf within the budget.
   - Tap **Compare these**: "the top 3 side by side in the same units, and every price says when it
     was checked."
4. **Wishlist** (5 seconds): open **♥** at the top: the Metropolis is saved there, and the list can
   be shared as a link. Close it.

## 3. What I'm proud of the most: honest warmth numbers (45 seconds)

On the comparison (Fit **Either**, $600: Columbia Pike Lake II Long, **Lands' End FeatherFree**,
Columbia Puffect), point at the labels beside each warmth: **"brand rating"** for the Lands' End
coat and **"our estimate, ±10°F"** for the two Columbias. The table names the Lands' End coat
**Warmest**. Tap its **×**: the two Columbias, estimated at 5°F and 10°F, are left, and the table
says **"About equally warm"** instead of crowning a winner the estimates can't show. (If your top 3
differs, remove jackets until two close estimates are left.)

- **Say:** "Most brands publish no warmth rating, so the app always says where a number comes from,
  and says 'No warmth rating found' rather than guessing."
- **How we built it:** "On October 27 I gave Claude a rule: 'instead of hallucinating say no data is
  found and ask the user to enter the data manually.' Then we labeled every warmth number. My
  partner suggested testing the estimates against real reviews: 4 of the 5 with evidence were within
  10°F, and the McMurdo Parka's estimate was 20°F too warm, so it was corrected."
- **Why it matters:** "If the app overstates a jacket's warmth, someone walking to class at -10°F
  pays for it."

_Optional, only if you're under time (10 seconds):_ tap **Boots**: the Kamik boots show the brand's
**-40°F**, and the L.L.Bean boots say **"No warmth rating found"**. Tap **Jackets** to go back.

## 4. My process (30 seconds)

- **Claude Code:** "I decided what to build and what 'done' looks like, and checked each feature in
  the app before it was saved. Claude wrote the code and the 340 tests."
- **Hardest** (pick one):
  - "A missing forecast hour was quietly read as 0°F, a made-up temperature, until we tested bad
    input on purpose."
  - "In Safari, 'Show its card' seemed broken. A screenshot showed my own saved filters were hiding
    the jacket, so now it clears just the filters in the way."
- **Learned:** "Working with an agent goes best when I say what I'll see when it works, and correct
  a draft instead of planning every step."

## 5. What's not done (15 seconds)

- "It runs on my laptop: there's no public link yet."
- "Prices are checked by hand; 5 couldn't be confirmed and say 'may have changed'. Of the 10
  estimates we checked, half had no outside evidence."
- "I didn't get to a second round of classmate feedback. Next: a public link, and more jackets for
  much colder places."
