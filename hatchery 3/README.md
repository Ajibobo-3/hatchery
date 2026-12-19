# The Hatchery

An unofficial launchpad for coins paired with [BAWK](https://pump.fun/coin/8J1rJYZN5S3zhFqm19mMY3pB7gW3CjJ3CM6VxczGpump), the language model stored on Litecoin as 1,000 chickens.

- Which hen are you? Any X username becomes its own hen, name and number, ready to share.
- Hen fight: two usernames, three rounds, one winner.
- Bawk translator: turns words into chicken noises, with sound.
- Design a coin: an original pixel hen (or your own picture), name, ticker and story.
- Test pump.fun's bonding curve, priced in BAWK, including what happens if BAWK itself moves.
- Run pre-launch checks, watch 1,000 chickens become a rocket, and take away a launch kit.
- See coins already paired with BAWK, live from DEX Screener.

**It does not create coins or touch wallets.** The last step happens on pump.fun with your own wallet.

## Put it online

There is no build step. Put these files at the top level of a repository, so `index.html` is not inside another folder, and import it in Vercel with the **Other** preset.

## Files

| File | Job |
| --- | --- |
| `js/flock.js` | 1,000 chickens in plain WebGL 2 |
| `js/mascot.js` | The pixel hen generator |
| `js/curve.js` | Bonding curve maths |
| `js/app.js` | Prices, form, checks and launch |

Not connected to Noshi Labs, pump.fun or Litecoin. Not financial advice. MIT licence; fonts are under the SIL Open Font License.
