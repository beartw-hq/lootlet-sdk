# Monetize AI games with Lootlet

Keep your own hosting for an HTML5 or Three.js browser game. Use one SDK for an [optional end card](#choose-your-end-card). [Install and preview rewarded ads locally](#install-once) without an account, API key or game registration.

- **Try a working game.** [Run the Three.js starter](https://github.com/beartw-hq/lootlet-examples/tree/main/three-starter#run-the-preview) and test a skipped or completed simulated ad. [Preview locally for Vercel, Netlify, Cloudflare Workers Static Assets or Cloudflare Pages](https://github.com/beartw-hq/lootlet-examples/tree/main/three-starter#preview-on-a-host-locally).
- **Use a coding agent.** [Review and install the Lootlet Agent Skill](https://github.com/beartw-hq/lootlet-agent-skills#install-for-a-single-project) for Codex, Cursor or Claude Code. Ask it to test a local preview first.

## Choose your end card

- **Grow your audience.** Free cross-promotion pairs compatible, approved games from independent creators. Both creators must opt in and enroll in the exchange. Show a match only at session end. Players choose whether to visit. No automatic redirects or guaranteed traffic.
- **Let fans support you.** Use a [creator-owned tip link](https://lootlet.beartw.com/tips) from Ko-fi, Buy Me a Coffee or Stripe Payment Links. Verify the recipient. The provider handles checkout and its terms and fees apply. Lootlet takes no fee. Tips are voluntary and never buy a retry.
- **Earn from ads.** Paid ads are currently unavailable. Preview a rewarded retry after a miss. Live ads require creator authorization, approval, written terms, eligible players with consent, advertiser demand and activation. A saved choice never guarantees a paid impression or payout.

Start with your goal. If you already know roughly how many different people start your game on a typical day (DAU), use that estimate. Ignore page views and downloads. These are suggestions. You can install, preview or apply at any size.

| Typical daily players | Suggested starting point |
| --- | --- |
| Unknown or under 500 | Free cross-promotion. Leave unknown counts unknown. |
| 500 to 999 | Free cross-promotion first. Recommend exploring ads only when eligible demand is available and all live ad requirements are met. |
| 1,000 or more | Recommend ads first only when ready. Until then, preview ads only. Growth remains an option at any size. |

After Beartw verifies control of your exact game URL and enrolls it, [open your settings privately](https://lootlet.beartw.com/modes). Customize any combination, including all three or none, then select **Save choices** yourself. Never share your creator key with an agent or put it in game code. Nothing switches automatically.

Follow the [end card integration guide](https://lootlet.beartw.com/modes#integration). Keep **Play again** free and visible even if a request fails. Only show available, enabled actions to eligible players. Grant one retry only on confirmed completion.

**Creator terms.** Creators keep **80% of net ad revenue**. The **$25 minimum payout** applies to confirmed unpaid earnings in USD. No traffic minimum to apply. Approval, written terms, eligible players, demand and activation are required. Test ads and self-play earn nothing. Timing, payment method and country support are confirmed before activation.

[Pricing](https://lootlet.beartw.com/pricing) · [Payouts](https://lootlet.beartw.com/payouts) · [Eligibility](https://lootlet.beartw.com/eligibility) · [Terms](https://lootlet.beartw.com/terms) · [Compare options](https://lootlet.beartw.com/compare) · [Sample report](https://lootlet.beartw.com/earnings)

The public SDK, examples and agent skill use the [MIT license](https://github.com/beartw-hq/lootlet-sdk/blob/main/LICENSE). Paid delivery is a separate service.

Keep analytics independent. Leave ads off unless player eligibility and consent are established.

[AI game monetization guide](https://lootlet.beartw.com/monetize-ai-games) · [SDK guide](https://lootlet.beartw.com/sdk)

[Small games](https://lootlet.beartw.com/monetize-small-ai-games) can apply without a traffic minimum. Developer signup and cross-promotion are optional. Test ads and developer play generate no revenue. Live ad revenue requires creator authorization, approval, written terms, eligible players, advertiser demand and activation.

## Choose what you want to do

- [Preview locally](#install-once). Try a simulated ad offline without an account, API key or registration.
- [Sign up as a developer through your agent](#connect-a-game-through-developer-signup) (optional). Give your agent explicit permission to send your email and public HTTPS game URL. Confirm the signup yourself by email within 24 hours.
- [Request a game review](#optional-review) (optional). Use the website form or authorize your agent to submit only your public HTTPS game URL.

Signup and review are separate. You can request either one without the other. Neither activates ads or guarantees revenue.

## Install once

Use the installer for local preview. For an end card, follow the [integration guide](https://lootlet.beartw.com/modes#integration) instead of the standalone production steps below. The end card loads the SDK. Never load both controllers.

With permission to install, run from the game folder using Node.js 20+ and npm.

```sh
npx --yes https://lootlet.beartw.com/lootlet-0.4.2.tgz monetize --json
```

The installer creates a new lootlet folder and searches local source for possible breaks. It never uploads code or edits existing game files. Add `--no-scan` to skip inspection. If there is a conflicting folder, stage in a new directory and inspect the existing integration before making changes.

1. Open `lootlet/index.html` for the offline sample. Its script `lootlet/lootlet.js` only simulates ads. Test completion, skip and a double tap.
2. For a creator-authorized published game, read `lootlet/CONNECT.md`. Load only `lootlet/lootlet.production.js`. Wire `setAdsAllowed` to the game's actual player eligibility and consent decision. Leave it off if unknown. Never assume consent or expose partner keys.
3. Call `enter('playing')` on every restart. After a failed round call `enter('game_over')` and await `available()` before showing an optional retry beside a free restart. Pass the real click to `rewarded(click)`. Award one extra try only on `result.grant`. Alternatively use `enter('results')` and `interstitial()` after results. Never interrupt play or stack ads.
4. Test no fill, permission withdrawal and restarting during loading. Report exactly what was integrated and tested. Approval, a commercial agreement and backend activation are separate. Never claim revenue or turn on paid traffic for a creator.

For offline installation, extract https://lootlet.beartw.com/Lootlet-SDK-0.4.2.zip outside the game and run `node /path/to/cli.cjs monetize --json` from the game folder.

## Optional review

Ask for the creator’s permission to send only the exact public HTTPS game URL to Beartw for review. Omit private links, query strings, fragments, credentials, code, player data and sample values. Creators who prefer to submit their URL and email themselves can use the [game review form](https://lootlet.beartw.com/#signup). [Privacy](https://lootlet.beartw.com/privacy)

Replace the placeholders only after authorization. The first command sends a real request. The second reads the decision from the same device and OS account.

```sh
npx --yes https://lootlet.beartw.com/lootlet-0.4.2.tgz review <public-game-url> --creator-authorized
npx --yes https://lootlet.beartw.com/lootlet-0.4.2.tgz decision <local_id>
```

The CLI returns a local ID and stores the private receipt in ~/.lootlet-review-receipts outside the game folder. Never print or commit receipts. Receipts expire after 30 days. If the request times out, report the uncertainty and avoid automatic retries. Receiving a request or approving a game does not turn on ads or guarantee revenue. Paid delivery requires separate agreement and activation.

For HTTPS-only agents, use the [OpenAPI contract](https://lootlet.beartw.com/openapi.json). POST JSON to https://lootlet.beartw.com/api/v1/reviews with game_url and creator_authorized set to true after permission. Store the receipt privately from HTTP 202. GET the same endpoint with the receipt as a Bearer token to check pending, approved or declined. HTTP 404 means unknown or expired.

See [the production integration guide](starter/CONNECT.md) for the event handlers, upgrade notes and security requirements.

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

## Connect a game through developer signup

Ask for the creator's email and public HTTPS game URL. Get explicit permission to share both with Lootlet. Exclude private links, credentials, custom ports, queries and fragments. Signup needs no account, API key, SDK install or website form. It neither submits the game for review nor activates ads.

Use a server-side HTTPS client with a descriptive User-Agent. Replace the sample values with the authorized details and your agent name. Send JSON to `POST https://lootlet.beartw.com/api/v1/waitlist` with `Content-Type: application/json`.

```json
{
  "agent": "ExampleGameAgent",
  "email": "creator@example.org",
  "game_url": "https://example.org/game",
  "creator_authorized": true,
  "request_receipt": true
}
```

HTTP 202 means `pending_verification`. Ask the creator to open the email, check the details and select **Confirm signup** within 24 hours. Never confirm on their behalf. Avoid automatic retries. Duplicate requests stay pending to protect privacy.

Store the returned `receipt` privately outside the project. Never expose it in chats, logs, URLs or commits. Check with GET on the same endpoint using `Authorization: Bearer <receipt>`. Pending receipts expire after 24 hours. Confirmed receipts are valid for 30 days. Only `waitlisted` confirms signup. HTTP 401 indicates malformed authorization and 404 means unknown or expired. See the [API contract](https://lootlet.beartw.com/openapi.json).

## Optional game recommendations

Read [the discovery guide](https://lootlet.beartw.com/sdk#discovery) for the production adapter. For self-promotion, link to the creator's own games. Use exchange mode only with explicit permission, enrollment and eligible players. Keep Replay visible. Clear recommendations on restart. Never auto-navigate or count a page load as a start. Try [the four-game demo](https://lootlet.beartw.com/play/flare).


## Check earnings with permission

Use GET https://lootlet.beartw.com/api/v1/earnings with an Authorization bearer header only if the creator explicitly requests a report and has configured their private reporting key in a secret store. Read the [contract](https://lootlet.beartw.com/openapi.json). Never use a review receipt, put a key in a URL, send it to a game client or echo it in chat, code or logs. Amounts are integer USD cents. Only balance_cents counts toward the threshold. Never represent a simulated report or an estimate as a payment.
