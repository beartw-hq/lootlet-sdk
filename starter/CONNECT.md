# Add one ad break to an existing game

Open index.html in this folder to test both formats. The installer never edits game code. Treat source matches as leads and confirm they really end a round. If there is no safe break, leave play ad-free.

For a plain HTML test build, load this script before your game starts. For a bundler, copy the script to the project's static directory and adjust the URL. Use one instance per page.

```html
<script src="./lootlet/lootlet.js"></script>
```

## Offer a second chance

Use the existing game-over screen. Add a button labelled “Watch a sample ad for one extra try” alongside the normal free restart. Adapt the host callbacks and button names below. Attach the listener once. Call enter once per transition, including on every restart.

```js
const ads = window.lootlet;
function onRoundStarted() {
  ads?.enter('playing');
  retryWithAd.hidden = true;
}
function onGameOver() {
  retryWithAd.hidden = !ads?.enter('game_over');
}
retryWithAd.onclick = async click => {
  retryWithAd.hidden = true;
  const result = await ads?.rewarded(click);
  if (result?.grant) giveOneExtraTry();
};
```

Pause the simulation and mute game audio during playback. Keep the free retry available on failure. Changing state cancels an outstanding attempt. Do not put a rewarded retry on a competitive leaderboard without protecting fairness.

## Alternatively, test a break after results

Only call this when play has stopped and the player has seen their result. Do not stack it after a reward. The preview caps interstitials at one per page instance. Bind the continue button once, then enable it on each results screen.

```js
const ads = window.lootlet;
function onResultsShown() {
  ads?.enter('results');
  nextButton.disabled = false;
}
nextButton.onclick = async () => {
  if (nextButton.disabled) return;
  nextButton.disabled = true;
  const result = await ads?.interstitial();
  if (result?.status === 'cancelled') return; // The game already changed state.
  ads?.enter('playing');
  startRound();
};
```

## Before launch

Confirm that play, skip, a free restart, double taps, cancellation and missing inventory all behave correctly. These are simulated ads. Keep the preview out of production. Use https://lootlet.beartw.com/#signup for review or ask your coding agent to read https://lootlet.beartw.com/AGENTS.md. Approval and a live campaign are separate. Keep any analytics you already use.
