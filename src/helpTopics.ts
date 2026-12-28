import { JACKETS } from './jackets'

/**
 * Answers to the questions people actually have about using the app. Written from how the app
 * works now; update them when a feature changes, since they're shown as fact.
 */
export interface HelpTopic {
  question: string
  answer: string
  /** 'trouble' for "Something's not working?" (Asmii, 2026-11-19); how-to answers leave it out. */
  group?: 'trouble'
}

/**
 * Common errors and confusing moments, each named by what the app actually says, so someone stuck
 * can find it by the words on their screen.
 */
const TROUBLE_TOPICS: HelpTopic[] = [
  {
    question: 'The forecast says "Couldn\'t load the forecast"',
    answer:
      'The weather comes from Open-Meteo over the internet, so check your connection and tap Try ' +
      'again on the forecast. Find winter gear and My clothes still work without it.',
  },
  {
    question: 'The whole page says "Something went wrong"',
    answer:
      'Tap Reload first; that usually fixes it. If it keeps happening, Reset saved choices clears ' +
      'everything this app saved in this browser, including your clothes, and starts it fresh.',
  },
  {
    question: 'My clothes say "This browser won\'t let the app save"',
    answer:
      "The browser is blocking saving, usually because it's a private window. Open the app in an " +
      'ordinary window; otherwise your clothes and choices are gone when you close the page.',
  },
  {
    question: 'Why are my clothes missing in another browser?',
    answer:
      'Each browser keeps its own clothes. On My clothes, tap Copy a link to my clothes and open ' +
      'that link in the other browser to bring them over.',
  },
  {
    question: 'It says "Location is turned off or was declined"',
    answer:
      'The browser asks before sharing your location. Allow location for this site in your ' +
      "browser's settings and try again, or use Change city to search for your city by name.",
  },
  {
    question: 'Change city says "Couldn\'t search for cities"',
    answer:
      'The city search uses Open-Meteo over the internet, so check your connection and type the ' +
      'name again. Use my location in the same window works without the search.',
  },
  {
    question: 'Find my local winter says "No reliable winter data was found"',
    answer:
      "The weather history for that spot has too few days to describe a winter, so the app won't " +
      'guess. Jacket picks stay planned for a cold Champaign day.',
  },
  {
    question: 'Find winter gear says "No exact match"',
    answer:
      'No jacket fits all your answers at once. The app shows the closest one and what it lacks, ' +
      'and how much budget would get one that fits. Try a higher budget, Both fits, or a shorter walk.',
  },
  {
    question: 'The kit says "Nothing in the app fits"',
    answer:
      'None of the gloves, hats, boots, or scarves in the app is rated or labeled warm enough for ' +
      'that weather, so the app leaves the slot empty rather than suggest something too cold.',
  },
  {
    question: 'The search says "No jackets match"',
    answer:
      'Search matches the start of words in a name, ignoring capitals and apostrophes, so check the ' +
      'spelling or try a brand (Columbia) or a word (parka). The jacket search covers all ' +
      `${JACKETS.length}, whatever Women's / Men's is chosen.`,
  },
  {
    question: 'Show its card changed my filters',
    answer:
      "The list's own filters (a budget, Waterproof only, a warmth, or Women's / Men's) were " +
      'hiding that card, so Show its card clears just the ones in the way and jumps to it. The ' +
      "chips above the list show what's still on; tap one to remove it.",
  },
  {
    question: "A link I shared doesn't open on someone else's phone",
    answer:
      'The app runs on this laptop (localhost) for now, so comparison, clothes, and wishlist links ' +
      'only open here. They will work anywhere once the app has a public link.',
  },
  {
    question: 'A "Copy link" button didn\'t copy anything',
    answer:
      'Some browsers block copying. When that happens, a box with the link appears under the ' +
      'button: tap in it, select the link, and copy it by hand.',
  },
  {
    question: '"How did this outfit feel?" isn\'t changing my outfits',
    answer:
      'It needs answers on 3 different days of the same kind (chilly, cold, or bitter) before ' +
      'outfits for that kind of day adjust, and counts one answer per day. The note under the ' +
      "answers says which kind today is and how many more it needs, so if there's no change " +
      'yet, keep answering.',
  },
  {
    question: 'Today\'s outfit says "Your walks for today are over"',
    answer:
      'All the walk times you added have passed for today, so the outfit is for right now. Your ' +
      'walk times are kept and used again tomorrow and in the next 2 days.',
  },
]

export const HELP_TOPICS: HelpTopic[] = [
  ...TROUBLE_TOPICS.map((topic): HelpTopic => ({ ...topic, group: 'trouble' })),
  {
    question: 'How do I add my clothes?',
    answer:
      'Open My clothes and tap each jacket, layer, and accessory you own; tap again to remove it. ' +
      'If your jacket isn\'t listed, use "Not listed? Add your jacket by name". "Add a typical set" ' +
      'adds a puffer, a fleece, a hat, and gloves to start with.',
  },
  {
    question: "How does Today's outfit decide what I should wear?",
    answer:
      'It uses the live forecast from Open-Meteo for Champaign, or the city you chose (the ' +
      'feels-like temperature, which ' +
      'includes wind chill, plus rain or snow), your usual walk, and how you handle cold. It picks ' +
      'the least warm jacket that is still warm enough, adds layers if needed, and adds a hat, ' +
      'gloves or mittens, a scarf, and waterproof boots when the weather calls for them.',
  },
  {
    question: 'What do "The next 2 days" show?',
    answer:
      "Tomorrow's and the day after's weather between 8 AM and 6 PM, when you're out walking (or " +
      "at your walk times, once you've added them), and an outfit from your clothes for the " +
      'coldest of those hours. A day where one of your walks is after sunset or before sunrise ' +
      'says so, with a reminder to wear something bright or reflective.',
  },
  {
    question: 'What is "Best time to walk"?',
    answer:
      'If an hour in the next five is at least 5°F warmer than now, or dry while it is raining or ' +
      "snowing now, Today's outfit names that hour. On steady days it says nothing.",
  },
  {
    question: 'Can outfits plan for when I walk between classes?',
    answer:
      "Yes: on Today's outfit, under Adjust for you, add up to four times you're outside in " +
      '"When are you outside?". Today\'s outfit then plans for the coldest of those times still ' +
      'ahead today (a 5:15 PM walk uses the 5 PM forecast), and the next 2 days use them too. ' +
      "Once today's walks are over, it shows right now. A walk after sunset or before sunrise " +
      'gets a reminder to wear something bright or reflective. Tap a time to remove it.',
  },
  {
    question: 'What does "How did this outfit feel?" do?',
    answer:
      "Tap Too cold, Just right, or Too warm under today's outfit, once a day. Each answer " +
      'counts for its kind of day: chilly (above 25°F), cold (5°F to 25°F), or bitter (below ' +
      '5°F), since you can be fine at 30°F and still freeze at 0°F. After 3 answers on one kind ' +
      "of day, if you're often too cold the app dresses you for about 5°F colder than the " +
      "forecast on those days (10°F at most), and the other way if you're often too warm. It " +
      'uses only your last 10 answers for each kind and says why it adjusted. Forget my answers ' +
      'starts over.',
  },
  {
    question: 'When does the app warn about icy sidewalks?',
    answer:
      'When the forecast shows freezing rain or freezing drizzle in the coming hours (or at your ' +
      "walk times), or in the next 2 days' daytime. It suggests boots with grip and extra time.",
  },
  {
    question: 'When does the app warn about frostbite?',
    answer:
      'When it feels like -19°F or colder. The National Weather Service says exposed skin can ' +
      'freeze in about 30 minutes at that wind chill, and faster when it is colder. The warning ' +
      'links to their page.',
  },
  {
    question: 'Can I see the weather for another city?',
    answer:
      'Yes: on Today\'s outfit, tap Change city next to "Weather for …". Search for a city by ' +
      'name or tap Use my location (your browser asks first, and the app rounds your location to ' +
      'about a kilometre). Back to Champaign returns to the default. The city only changes ' +
      'today\'s weather: for jackets, see "Can I get jacket picks for where I live?"',
  },
  {
    question: 'Can I get jacket picks for where I live?',
    answer:
      'Yes: in Find winter gear, tap Find my local winter in the Your winter box (your browser ' +
      "asks first). The app looks up how cold winter gets there, from last winter's weather " +
      'records on Open-Meteo, ' +
      'and the picks and kit plan for a typical cold day of that winter: its coldest feels-like ' +
      'temperature, with rain only when rain days clearly outnumber snow days. Where a typical ' +
      'day stays 55°F or warmer, no winter jacket is needed, so picks stay planned for Champaign. ' +
      'The app remembers your winter (not your location) until you tap Back to Champaign or ' +
      'Start fresh. The "Ready for winter?" check stays planned for ' +
      'Champaign days, plus a typical cold day where you live once you have found your winter.',
  },
  {
    question: 'How do I find a particular jacket, boot, or glove?',
    answer:
      'Use the Search box at the top of Find winter gear, or of any gear list (gloves and mittens, ' +
      'boots, hats, scarves). Type a brand or a word from the name, like Columbia, parka, or ' +
      'mittens. Matches show right under the box with their price, warmth, and rain protection; ' +
      'tap Show its card (or press Enter for the first one) to jump to its full card, or ♡ Save ' +
      'to add it to your wishlist right there. On a computer, press / to jump to the search of ' +
      "the list you're on. The jacket " +
      `search covers all ${JACKETS.length} jackets, whatever Women's / Men's is chosen.`,
  },
  {
    question: 'What does "checked Nov 16" or "may have changed" under a price mean?',
    answer:
      'It says when that price was last checked on the brand or store page. Prices change often ' +
      'with sales, so a price checked more than 30 days ago also says "may have changed". Tap ' +
      "Where we checked this on the card for today's price.",
  },
  {
    question: 'What does my budget cover?',
    answer:
      'Everything: the jacket first, then gloves, a hat, boots, and (on very cold days) a scarf, ' +
      'added while they fit what is left. If cheaper warm-enough gear lets more of the kit fit, ' +
      "the app uses it and says so. Anything the weather needs that doesn't fit is still shown, " +
      'marked "doesn\'t fit your budget".',
  },
  {
    question: 'Why does a card say "No warmth rating found"?',
    answer:
      "Many brands don't publish a temperature rating, especially for gloves, hats, and scarves. " +
      'When neither the brand nor reliable reviews give one, the app says so instead of guessing. ' +
      'Some cards show the store\'s own label (for example "Warmer") instead.',
  },
  {
    question: 'What does "about" or "estimated" mean next to a warmth rating?',
    answer:
      "It's our estimate, because the brand doesn't publish a rating: from the insulation, fill, " +
      'length, and published reviews where there are any, and give or take 10°F. In November ' +
      '2026, 10 estimates were checked against outside evidence: 5 had some, 4 of those were ' +
      'within 10°F, and the one that was too warm was corrected. Numbers marked "brand rating" ' +
      'come from the brand.',
  },
  {
    question: 'How do I compare jackets or gear side by side?',
    answer:
      'In Find winter gear, tick Compare on 2 or 3 cards. A bar at the bottom of the screen shows how ' +
      'many you are comparing; tap View to jump to the side-by-side table.',
  },
  {
    question: 'What do Ready, Almost, and Not warm enough mean?',
    answer:
      'The "Ready for winter?" check on My clothes tests your clothes against six example ' +
      'Champaign days. Ready: nothing missing. Almost: warm enough, but something would help (it ' +
      'says what). Not warm enough: even your warmest combination falls short.',
  },
  {
    question: 'How does the wishlist work?',
    answer:
      'Tap ♡ Save on any jacket, gloves, boots, hat, or scarf in Find winter gear, on its card or ' +
      'right in the search results. The ♥ button at ' +
      'the top shows how many you have saved and opens your wishlist with the total. When you ' +
      'buy something, tap I bought it: it moves into My clothes, and your outfits start using it. ' +
      'Copy a link to my wishlist shares it, say with family buying a gift: opening the link asks ' +
      'before adding those items to their wishlist.',
  },
  {
    question: 'Can I see temperatures in °C?',
    answer: 'Yes: use the °F / °C switch at the top. Every temperature in the app changes.',
  },
  {
    question: 'How do I start over?',
    answer:
      'Press Start fresh at the bottom of any page. It asks first, then clears your clothes and ' +
      'choices from this browser.',
  },
]
