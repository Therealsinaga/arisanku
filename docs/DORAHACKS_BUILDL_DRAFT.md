# DoraHacks BUIDL Submission Draft — Stellar Hacks: Full Orbit

Copy each field into the BUIDL form at
https://dorahacks.io/hackathon/stellar-hacks-full-orbit
Replace the two [BRACKETED] links after creating the repo / recording the demo.

---

## Project name

ArisanKu — Trustless Arisan on Stellar

## One-line description / tagline

Indonesia's rotating savings circle, secured by Stellar native multisig —
the organizer can never run away with the pot.

## Track / category

Payments / Consumer app (open theme — no required track). If the form asks
for tags: payments, multisig, savings, Indonesia, consumer.

## Description (paste as-is)

Arisan is one of Indonesia's most common savings habits: every round each
member contributes a fixed amount, one member takes the whole pot, and the
rotation continues until everyone has won exactly once. It runs in
neighborhoods, offices, families, and online communities — and its one
structural weakness is trust: the organizer holds all the money. When an
organizer disappears or "borrows" the pot, members lose everything.

ArisanKu removes the trusted organizer using Stellar's native multisig —
no smart contract, no custodian. Each circle gets a dedicated escrow
account; every member is added as a signer, thresholds are set to a strict
majority, and the escrow's master key weight is set to 0, so the creator's
key becomes worthless. Contributions and payouts are plain Stellar
payments with memos, fully auditable on any explorer. A single member who
tries to drain the pot alone is rejected by the network itself
(tx_bad_auth) — we demonstrate this live in the app and in `npm run demo`.

Verified end-to-end on Stellar testnet (4 members × 10 XLM, 3-of-4):
escrow lock tx 2178578930997d389891df95b3eff7ce0c3a9c7b95bad483284f9e6b22db6d32,
payout tx a7968c97707f4223f316451ba09025382e4ef25709a9b28107967f5700d170fc,
escrow account GABXVXUW5UP37U6Z7HEGGLFTYZ3SZI5LG57KP7ZMXQNQXSZ66W67E5PM
(signers/thresholds verifiable on stellar.expert testnet).

Run it: `npm install && npm start` → http://localhost:3000, or
`npm run demo` for the full terminal proof. Node ≥ 18, no API keys.

Honest status: hackathon demo on testnet. Member keys are generated
locally so one person can simulate a circle; production members would
sign with their own wallet (Varial/Freighter) and circles would be
denominated in USDC / an IDR anchor asset. Roadmap: wallet signing +
invite links, stablecoin circles with anchor cash-in/out, WhatsApp round
reminders, and completed cycles as portable on-chain savings reputation.

## GitHub repo link

[PASTE PUBLIC GITHUB REPO URL — e.g. https://github.com/Therealsinaga/arisanku]

## Demo video link (optional)

[PASTE YOUTUBE LINK, or leave empty — video is optional per the rules]

## Live demo link (optional)

Leave empty, or paste the repo link again. Judges run it locally with
`npm install && npm start` (instructions in README).

## Tech / built-with

Stellar testnet, Horizon API, @stellar/stellar-sdk, native multisig
(setOptions signers + thresholds), Friendbot, Node.js, vanilla JS.

## Team

Solo builder — RealSinaga (Indonesia).
