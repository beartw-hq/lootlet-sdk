# Add one ad break to an AI game

**Creator terms.** Creators keep **80% of net ad revenue**. The **$25 minimum payout** applies to confirmed unpaid earnings in USD. No traffic minimum to apply. Approval, written terms, eligible players, demand and activation are required. Test ads and self-play earn nothing. Timing, payment method and country support are confirmed before activation.

[Pricing](https://lootlet.beartw.com/pricing) · [Payouts](https://lootlet.beartw.com/payouts) · [Eligibility](https://lootlet.beartw.com/eligibility) · [Terms](https://lootlet.beartw.com/terms) · [Compare options](https://lootlet.beartw.com/compare) · [Sample report](https://lootlet.beartw.com/earnings)

The public SDK, examples and agent skill use the [MIT license](https://github.com/beartw-hq/lootlet-sdk/blob/main/LICENSE). Paid delivery is a separate service.

Open `index.html` to try both formats offline. The installer leaves game files unchanged. Choose a moment when play has stopped and keep a free way to continue.

## Install once in a published game

Load only the production adapter before game code. Keep the preview script `lootlet.js` in the offline demo. Both scripts expose `window.lootlet`, so never load both on a page.

```html
<script src="./lootlet/lootlet.production.js"></script>
```

Alternatively, load the same version directly from [Beartw](https://lootlet.beartw.com/assets/lootlet-0.4.2.js). For a restrictive Content Security Policy, allow connections to `https://lootlet-delivery.beartw.workers.dev`, the agreed HTTPS media origins for video, and the player’s inline styles. Test in the game’s actual hosting environment.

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

There is no minimum traffic to apply. Only paid impressions accepted under your agreement can generate earnings. Test ads, your own playtests and unfilled requests do not count. Confirm your share and payout schedule before launch.

[Submit the canonical public HTTPS game URL](https://lootlet.beartw.com/#signup) or use the [agent review API](https://lootlet.beartw.com/agents#direct) with the creator’s permission. Lootlet matches the exact origin and path, including the trailing slash. Queries and fragments are excluded. Use a dedicated URL per game and keep private information out of paths. For embedded games submit the actual frame URL. A URL change requires a new review.

Until approval, commercial terms, authorized demand and backend activation are in place, the published build stays ad-free. Compatible partner changes require no game code changes when the URL, placements, privacy policy and allowed media hosts still match. A new break checks the latest status. A pause invalidates unused sessions.

For an existing 0.2 preview, run the new installer in an empty staging folder and copy the production script into the published build. Replace the preview script tag and wire the permission and availability hooks once. The old preview remains offline.

## Optional game recommendations

Use the production adapter, even when ads are disabled. Add `<div id="more-games"></div>` beside a free replay button on your results screen. Use one placement per break. Never stack suggestions on an ad.

### Your own games

Supply up to three public HTTPS links that you control. Use direct URLs without query strings, credentials, custom ports or fragments. No account, API calls or ad permissions are required for portfolio links.

```js
// Render only after play stops. Keep Replay available.
lootlet.enter('results');
await lootlet.recommend({
  container: '#more-games',
  mode: 'portfolio',
  games: [{title:'My second game', url:'https://games.example/second'}],
  limit: 2
});
// When the next round starts, clear the links.
lootlet.enter('playing');
```

Call the last line in your restart handler. The SDK removes its own panel on every transition. Use `clearRecommendations()` on opt-out. The result is `{shown: n}`. A missing slot, failed request or empty catalogue returns zero. You can style `.lootlet-games` and `.lootlet-game` in your app.

### Cross-promotion pilot

[Submit your live game](https://lootlet.beartw.com/#signup) and confirm participation with Beartw. Only approved, enrolled URLs can exchange links. This does not enable paid ads. Each game needs a dedicated HTTPS path, permission to run the integration and player eligibility for discovery. Call the following only for eligible players. Add https://lootlet.beartw.com to connect-src if required.

```js
// For an enrolled game with appropriate permissions
function onStartButton() {
  lootlet.enter('playing');
  void lootlet.recordStart();
}
async function onResults() {
  lootlet.enter('results');
  return lootlet.recommend({container:'#more-games', mode:'exchange', limit:2});
}
```

A referral uses a single-use random fragment starting with `#lootlet=`. Reserve that fragment and call recordStart on the first player-initiated start, before modifying location. It removes the fragment and reports the start without waiting on game logic. Do not use with a conflicting hash router. No automatic redirects, guaranteed traffic, cash credits or player rewards. Links open in the current tab.

[Play Solar Dash](https://lootlet.beartw.com/play/flare), end a round and try both tabs. The demo pool is isolated from enrolled creators. For an existing installation, generate 0.4.2 in a clean folder and replace the production file or update the hosted URL. Do not load two versions.
