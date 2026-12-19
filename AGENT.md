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
