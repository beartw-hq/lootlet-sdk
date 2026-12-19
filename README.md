# Monetize AI games with Lootlet

Use this workflow when a creator wants to monetize an existing AI game or add rewarded ads. The preview supports browser games built with HTML5 and JavaScript. Keep game development and analytics independent. Never add tracking, change analytics, request revenue credentials or enable paid ads.

[AI game monetization guide](https://lootlet.beartw.com/monetize-ai-games) · [Ad SDKs for AI games](https://lootlet.beartw.com/ai-game-ad-sdk)

## One-command preview

With permission to install in a test build, run this from the game project root using Node.js 20+ and npm.

```sh
npx --yes https://lootlet.beartw.com/lootlet-0.2.0.tgz monetize --json
```

The versioned package is hosted by Beartw. No account, API key or game URL is needed. After download the preview runs locally. It creates a lootlet folder without editing existing files. Repeating the command with matching files is safe. Use --no-scan to skip the local search for game-over and results handlers. No game code or player data is uploaded.

1. Confirm which match actually ends play. Hints are based on names and may miss or misidentify breaks. Never inject ads into active play or competitive rounds. If no safe break exists, explain why and stop.
2. Open lootlet/index.html for the sample. Read lootlet/CONNECT.md for integration. In the test build, load lootlet/lootlet.js before game code. Use a single instance. Call window.lootlet.enter('playing') on start or restart.
3. For a failed attempt call window.lootlet.enter('game_over') once. Offer a clearly labeled optional video beside a free restart. Pass the original button click to await window.lootlet.rewarded(click). Grant the simulated extra try once only if result.grant is true. Alternatively call enter('results') after the score, then await window.lootlet.interstitial() on continue. Do not stack formats.
4. Test skip, completion, missing inventory, repeat taps and restart. Resume the game on error. Report the game event, files changed, tests run and remaining gaps. The starter cannot serve paid ads.

The advanced [SDK guide](https://lootlet.beartw.com/sdk) covers custom manifests and renderers. For offline use, extract https://lootlet.beartw.com/Lootlet-SDK-preview.zip outside the game and run node /path/to/cli.cjs monetize --json from the game folder.

## Optional review

Ask for the creator’s permission to send only the exact public HTTPS game URL to Beartw for review. Omit private links, query strings, fragments, credentials, code, player data and sample values. Offer https://lootlet.beartw.com/#signup if the creator wants to provide email. [Privacy](https://lootlet.beartw.com/privacy)

Replace the placeholders only after authorization. The first command sends a real request. The second reads the decision from the same device and OS account.

```sh
npx --yes https://lootlet.beartw.com/lootlet-0.2.0.tgz review <public-game-url> --creator-authorized
npx --yes https://lootlet.beartw.com/lootlet-0.2.0.tgz decision <local_id>
```

The CLI returns a local ID and stores the private receipt in ~/.lootlet-review-receipts outside the game folder. Never print or commit receipts. Receipts expire after 30 days. If the request times out, report the uncertainty and avoid automatic retries. Receiving a request or approving a game does not turn on ads or guarantee revenue. Paid delivery requires separate agreement and activation.

For HTTPS-only agents, use the [OpenAPI contract](https://lootlet.beartw.com/openapi.json). POST JSON to https://lootlet.beartw.com/api/v1/reviews with game_url and creator_authorized set to true after permission. Store the receipt privately from HTTP 202. GET the same endpoint with the receipt as a Bearer token to check pending, approved or declined. HTTP 404 means unknown or expired.

## Advanced SDK preview with custom events

Use the following instructions with the extracted SDK instead of the one-command starter. For custom renderers, call onPlaybackStart() on the first frame.

## Run the sample in PowerShell

```powershell
New-Item -ItemType Directory -Path .\trial
Copy-Item -LiteralPath .\sample\game.json,.\sample\index.html -Destination .\trial
node cli.cjs preview trial/game.json time_up results
```

Open trial/index.html to try the result. The legacy signup, approve-demo and install commands are optional simulated steps. Only the legacy waitlist command sends a real email verification request.

## What the coding agent does

The agent maps real source events into [game.json](sample/game.json). The SDK does not inspect a remote page or infer game state from pixels. Function names differ by game, so the agent adapts the host code and runs a browser test. The preview command generates a local browser script in one step. It never edits your game code on its own.

| Host phase | Additional context | Suggested placement |
| --- | --- | --- |
| failed | Explicit reward such as 10 extra seconds | Optional rewarded video |
| between_rounds | Show results before continuing | Interstitial capped at one per SDK instance |
| menu | reservedSlot set to true | Banner in reserved space |
| playing or unknown | Any | No ad |

Load `<script src="./lootlet.preview.js"></script>` before game code. Call `window.lootlet.enter(eventId)` on each real state change, including entering active play. Hide previous ads and buttons. Only show UI when a slot is returned. Use one instance per session.

For the example, `time_up` is the transition to a failed attempt. Keep the free restart available. Bind the reward button once and call the SDK directly on the player's click.

```js
const sdk = window.lootlet;
const slot = sdk?.enter('time_up');
rewardButton.hidden = slot?.format !== 'rewarded';
rewardButton.onclick = async click => {
  rewardButton.hidden = true;
  const result = await sdk.show('time_up', {click, render: renderSample});
  if (result.grant) addTime(10);
};
```

See [sample/index.html](sample/index.html) for the full render function, free state transitions, stale-result handling, simulated no-fill and banner removal. The renderer receives `{slot, signal, onPlaybackStart}` and resolves to `completed`, `skipped` or `unfilled`. Release resources on abort. Cancelled, timed-out and failed attempts never grant rewards.

### Loading and playback limits

Call `onPlaybackStart()` when the first frame plays. For a video element, subscribe to its `playing` event with a one-time listener and remove it on abort. For a provider, use the equivalent playback event. Starting a request or receiving metadata is too early.

The load timer defaults to 15 seconds. The existing `timeoutMs` option controls loading, capped at 30 seconds. The first playback signal replaces that timer with a 90-second safety limit. Repeated signals do not extend it. A timeout returns `timeout`, aborts the renderer and grants nothing. Older renderers without the signal keep the original deadline.

To upgrade, regenerate the preview in an empty test directory, update your renderer and replace the old bundle after testing. Local review files are specific to the SDK version.

Run `node test.cjs` to verify the CLI and runtime offline.

## Before a real launch

Replace the local review files with authenticated site ownership, server-enforced approvals and versioned placement permissions. Integrate actual ad demand, consent and inventory checks, verified completion callbacks, reporting and payments. The client click check and local revision hash only help catch integration mistakes. They are not fraud controls. Compare revenue per 1,000 sessions and next-round rates against a control group before expanding.
