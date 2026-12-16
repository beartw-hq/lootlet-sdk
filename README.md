# Lootlet • Agent SDK preview

A local test kit for JavaScript browser games. Open [sample/index.html](sample/index.html) to try the installed sample. Use Node.js 20+ to generate a fresh installation. There are no dependencies or API keys.

## Live waitlist

Only `node cli.cjs waitlist --creator-authorized` makes a network request. Read [the signup guide](https://lootlet.beartw.com/agents) and pass the authorized JSON on standard input. HTTP 202 means received. The creator confirms by email. Commercial approval is separate.

## Offline preview

The `signup`, `status`, `approve-demo` and `install` commands simulate local review and placements. The preview has no production ad supply, reporting or payouts.

## Give this prompt to a coding agent

> Read the Lootlet SDK guide and AGENT.md. Inspect this game's source for actual pauses, opt-in rewards, results and reserved menu space. Draft the placement plan using the local CLI. Explain the tradeoffs. After I choose the placements, install the preview in a test build, wire the events and test failure paths. Leave gameplay and production traffic untouched.

## Install in a fresh test folder

The bundled sample already has a demo review and an installed build. To reproduce it, run the following from the SDK directory in PowerShell. The first two commands put the example in a new folder. Use a different empty folder for another test.

```powershell
New-Item -ItemType Directory -Path .\trial
Copy-Item -LiteralPath .\sample\game.json,.\sample\index.html -Destination .\trial
node cli.cjs signup trial/game.json
node cli.cjs status trial/game.json
```

Inspect the JSON suggestions. In this example, choose only the reward and results break.

```powershell
node cli.cjs approve-demo trial/game.json time_up results
node cli.cjs install trial/game.json
```

Open `trial/index.html`. The menu stays ad-free because the example excluded its banner. The preinstalled sample enables all three formats for testing. The installer refuses to overwrite files. Re-run the review in a new folder after changing a game manifest or the SDK.

## What the coding agent does

The agent maps real source events into [game.json](sample/game.json). The SDK does not inspect a remote page or infer game state from pixels. Function names differ by game, so the agent adapts the host code and runs a browser test. The CLI writes a local request, records a simulated approval and generates a browser script. It never edits your game code on its own.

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

See [sample/index.html](sample/index.html) for the full render function, free state transitions, stale-result handling, simulated no-fill and banner removal. The renderer receives `{slot, signal}` and resolves to `completed`, `skipped` or `unfilled`. Release resources on abort. Cancelled, timed-out and failed attempts never grant rewards.

Run `node test.cjs` to verify the CLI and runtime offline.

## Before a real launch

Replace the local review files with authenticated site ownership, server-enforced approvals and versioned placement permissions. Integrate actual ad demand, consent and inventory checks, verified completion callbacks, reporting and payments. The client click check and local revision hash only help catch integration mistakes. They are not fraud controls. Compare revenue per 1,000 sessions and next-round rates against a control group before expanding.
