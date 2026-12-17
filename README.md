# ArisanKu — Trustless Arisan on Stellar

**The organizer can never run away with the pot.**

ArisanKu turns *arisan* — Indonesia's rotating savings circle — into a
trustless on-chain product using Stellar's **native multisig**. No smart
contract, no custodian, no company holding your money. The pot lives in an
escrow account that only a majority of the members can move, and the
Stellar network itself rejects anyone who tries alone.

Built for **Stellar Hacks: Full Orbit** (Dec 2026). Runs end-to-end on
Stellar **testnet** today.

## The problem

Arisan is one of Indonesia's most common savings habits — run by
neighborhoods, offices, extended families, and online communities. The
rules are simple: every round, each member contributes a fixed amount;
one member takes the whole pot; rotation continues until everyone has
won exactly once. It is social finance that works because of trust.

Its one structural weakness is also trust: **the organizer holds all the
money.** When an organizer disappears, delays payouts, or "borrows" the
pot, members — often people saving small amounts together — lose
everything, with no recourse. The same pattern exists worldwide (ROSCA,
tanda, susu, chit funds), which is why this is a big, real market that
crypto has mostly ignored in favor of speculation.

## The solution

ArisanKu removes the trusted organizer with three Stellar primitives:

1. **Escrow account** — a dedicated account per circle holds the pot.
2. **Native multisig lock** — every member is added as a signer
   (weight 1), all thresholds are set to a strict majority, and the
   escrow's own master key weight is set to **0**. From that moment the
   creator's key is worthless; nobody can move the pot alone.
3. **Fixed rotation** — the winner order is set at creation, so over one
   full cycle every member wins exactly once. Contributions and payouts
   are plain Stellar payments with memos (`arisan:r1`, `arisan:payout:r1`),
   fully auditable on any explorer.

Why Stellar fits: multisig is a protocol feature (no contract to audit
or exploit), fees are fractions of a cent (arisan contributions can be
small), settlement is ~5 seconds, and Stellar's anchor/stablecoin
ecosystem is the natural path to rupiah-denominated circles later.

## Verified on testnet

A full round was executed against Stellar testnet on 2026-12-17
(4 members × 10 XLM, 3-of-4 multisig). Verify every hash yourself:

| Step | Transaction |
|---|---|
| Escrow created & locked 3-of-4, master weight 0 | [`21785789…db6d32`](https://stellar.expert/explorer/testnet/tx/2178578930997d389891df95b3eff7ce0c3a9c7b95bad483284f9e6b22db6d32) |
| Sari contributes 10 XLM | [`718fdf3a…ee7f0d`](https://stellar.expert/explorer/testnet/tx/718fdf3a5824eb563f36bd71108846ed69c197dfcc64d9d745a6ade568ee7f0d) |
| Budi contributes 10 XLM | [`8f687bd4…58400f5`](https://stellar.expert/explorer/testnet/tx/8f687bd4676d2314a9a252e776632cbbffcf6e5203fc535d82b48d60b58400f5) |
| Dewi contributes 10 XLM | [`6a31e638…8946a3`](https://stellar.expert/explorer/testnet/tx/6a31e638936197ef5e98ef4a814c5732c59375a4daf6f932f4c9744b838946a3) |
| Agus contributes 10 XLM | [`e244cb49…45978cd`](https://stellar.expert/explorer/testnet/tx/e244cb49801d3c489984b6eb7495a29adf93dbd1879a8f8c5834a025b45978cd) |
| **Solo drain attempt → rejected `tx_bad_auth`** | (rejected txs are not recorded; reproduce with `npm run demo`) |
| Winner Sari paid 40 XLM, 3 signatures | [`a7968c97…70fc`](https://stellar.expert/explorer/testnet/tx/a7968c97707f4223f316451ba09025382e4ef25709a9b28107967f5700d170fc) |

Escrow account: [`GABXVXUW…E5PM`](https://stellar.expert/explorer/testnet/account/GABXVXUW5UP37U6Z7HEGGLFTYZ3SZI5LG57KP7ZMXQNQXSZ66W67E5PM)
— check its signers and thresholds (3/3/3, master weight 0) on-chain.

## How to run

Requires Node.js ≥ 18. No API keys, no env vars, no secrets.

```bash
npm install
npm start        # web app → http://localhost:3000
```

Or run the full end-to-end proof in your terminal (creates a fresh
circle, collects a round, proves a solo drain is rejected, pays the
winner, prints every tx hash):

```bash
npm run demo
npm test         # unit tests (majority, rotation, amount validation)
```

### Using the web app

1. Name your circle, set the contribution, list 2–10 members → **Create
   circle & lock escrow**. Member accounts are generated locally and
   funded free by Friendbot (testnet).
2. Each member contributes (individually or "Everyone contributes").
3. Try the red button: one member attempts to drain the pot alone and
   the network rejects it. This is the product working as designed.
4. **Pay winner** collects a majority of member signatures and pays the
   full pot. Start the next round; rotation advances automatically.

## Architecture

```
public/          Vanilla JS web UI (no build step)
src/arisan.js    Core logic: circle creation, escrow lock, contribute,
                 payout, account state — the whole protocol in ~200 lines
src/server.js    Localhost-only JSON API + static server (node:http, no deps)
src/demo.js      One-command end-to-end testnet proof
test/            node:test unit tests
demo-result.json Record of the verified testnet run above
```

Single dependency: `@stellar/stellar-sdk`. The server binds locally and
exists so the browser never needs a bundled SDK; chain reads come from
Horizon testnet, writes are signed and submitted through the SDK.

## Honest limitations (demo mode)

- **Keys:** for the hackathon demo, member keypairs are generated
  locally and stored in the browser so one person can simulate a whole
  circle. Production members sign with their own wallet (Varial /
  Freighter / MetaMask Stellar) and no secret ever touches the app.
  The escrow secret is never returned or stored — after the lock it has
  weight 0 and is worthless by design.
- **Asset:** contributions are testnet XLM. Production would use a
  stablecoin (USDC today, an IDR anchor asset when available) so the
  pot's value doesn't swing between rounds.
- **Liveness:** if members go inactive, a majority must still sign.
  Roadmap: claimable-balance payout fallback and signer rotation.
- Testnet only. Demo keys hold no real value. Never reuse them.

## Roadmap

1. Wallet signing (Varial/Freighter) + invite links per member
2. USDC / IDR-anchor denominated circles, cash-in/out via anchors
3. Round reminders (WhatsApp/Telegram), late-contribution handling
4. Reputation: completed cycles as portable on-chain savings history —
   a credit signal for the underbanked, earned socially

## License

MIT
