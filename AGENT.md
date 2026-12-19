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
