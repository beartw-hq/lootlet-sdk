# Add one ad break to an AI game

Open `index.html` to try both formats offline. The installer leaves game files unchanged. Choose a moment when play has stopped and keep a free way to continue.

## Install once in a published game

Load only the production adapter before game code. Keep the preview script `lootlet.js` in the offline demo. Both scripts expose `window.lootlet`, so never load both on a page.

```html
<script src="./lootlet/lootlet.production.js"></script>
```

Alternatively, load the same version directly from [Beartw](https://lootlet.beartw.com/assets/lootlet-0.3.0.js). For a restrictive Content Security Policy, allow connections to `https://lootlet-delivery.beartw.workers.dev`, the agreed HTTPS media origins for video, and the player’s inline styles. Test in the game’s actual hosting environment.

The player starts with ads disabled. Connect the game's eligibility and privacy decisions before requesting ads. Call `ads?.setAdsAllowed(true)` only when the player may receive this type of ad. Call `ads?.setAdsAllowed(false)` on withdrawal. If the game has no decision, leave delivery off. The SDK does not supply a consent manager.

## Offer an optional retry

Keep a free restart. Start the extra-try button hidden and label it “Watch an ad for one more try”. Attach the handlers once. Replace the example game callbacks with your own.

```js
const ads = window.lootlet;
function onAdPermissionChanged(canShowAds) {
  ads?.setAdsAllowed(canShowAds === true);
  if (!canShowAds) retryButton.hidden = true;
}
function onRoundStarted() {
  retryButton.hidden = true;
  ads?.enter('playing');
}
async function onGameOver() {
  retryButton.hidden = true;
  if (ads?.enter('game_over') && await ads.available()) {
    retryButton.hidden = false;
  }
}
retryButton.onclick = async click => {
  retryButton.hidden = true;
  const result = await ads?.rewarded(click);
  if (result?.grant) giveOneExtraTry();
};
```

Use the original player click. A check for availability creates a short-lived session without requesting a bid. It cannot guarantee fill. A skipped, failed, interrupted or empty placement gives no extra try. Pause gameplay and mute game audio during playback. Call `enter('playing')` when gameplay resumes, including on a free restart. Avoid using browser rewards for currency, payouts or competitive scores without independent verification.

## Alternative placement after results

Call `ads?.enter('results')` when the results are visible. Let the player continue even if the ad is missing. Keep the same permission hook. Avoid stacking this with a rewarded retry. A completed or skipped interstitial is capped at one per page instance.

```js
nextButton.onclick = async () => {
  nextButton.disabled = true;
  try { await ads?.interstitial(); }
  finally {
    ads?.enter('playing');
    nextButton.disabled = false;
    startNextRound();
  }
};
```

## Activation

Submit the canonical public HTTPS game URL with the creator’s permission. Lootlet matches the exact origin and path, including the trailing slash. Queries and fragments are excluded. Use a dedicated URL per game and keep private information out of paths. For embedded games submit the actual frame URL. A URL change requires a new review.

Until approval, commercial terms, authorized demand and backend activation are in place, the published build stays ad-free. Compatible partner changes require no game code changes when the URL, placements, privacy policy and allowed media hosts still match. A new break checks the latest status. A pause invalidates unused sessions.

For an existing 0.2 preview, run the new installer in an empty staging folder and copy the production script into the published build. Replace the preview script tag and wire the permission and availability hooks once. The old preview remains offline.
