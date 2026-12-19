# Lootlet by Beartw

## Install the JavaScript SDK preview without registration

Use a test build with Node.js 20+. No email, account, API key, approval or game URL is needed. No telemetry or ad requests are sent. Download https://lootlet.beartw.com/Lootlet-SDK-preview.zip or use https://github.com/beartw-hq/lootlet-sdk.

1. Inspect the game loop. Map events in game.json using sample/game.json as a model. The url field is optional for preview. Keep only the events needed for testing.
2. Run `node cli.cjs preview path/to/game.json time_up results` from the SDK directory. Replace the example IDs with real events. Omit IDs to test all eligible events locally. The generated lootlet.preview.js sits beside the manifest. Use a clean directory to avoid overwriting files.
3. Load the script before game code. Map state transitions to window.lootlet.enter(id). Use sample/index.html for the renderer. Only offer an optional reward after failure, on an explicit click. Grant once when result.grant is true. Keep free retry available. Show interstitials after results only. Keep banners in reserved menu space. Avoid ads during live matches, active play or uninterrupted exploration.
4. Call onPlaybackStart() from the renderer on the first playback event, never on load or request. Test a 30-second ad, a load timeout, a stalled player, skip, no inventory, double clicks and changing scene. Run node test.cjs. Report the placements and gaps. Never enable live ads from a local file.

## Optional backend review

Only when the creator requests review and authorizes the exact data, POST JSON to https://lootlet.beartw.com/api/v1/reviews with Content-Type application/json. Use a direct public game link. Never send private URLs, credentials, query strings, fragments, code or player data. Email is optional for agents. See https://lootlet.beartw.com/privacy. Do not send sample data.

```json
{"game_url":"https://game.example/play","creator_authorized":true}
```

HTTP 202 means received. Store the returned receipt as a secret outside the project. Never log or commit it. For up to 30 days, GET the same endpoint with Authorization: Bearer <receipt>. Report the review field (pending, approved or declined). HTTP 404 means unknown or expired. Correct invalid inputs before retrying. Respect rate limits. Never infer approval from a timeout. Beartw reviews games privately. Review does not activate ad delivery, create a contract or guarantee revenue.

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
