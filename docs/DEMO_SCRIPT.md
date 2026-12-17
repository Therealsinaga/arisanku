# ArisanKu — Demo Video Script (≤ 2 minutes, optional but recommended)

Record your screen at http://localhost:3000 (`npm install && npm start` first).
Speak the English lines below, or record silent and add them as captions.
Do a full practice run first so the circle already exists if testnet is slow;
better: create the circle live — it takes ~30–45 seconds while you talk.

| Time | Shot (what's on screen) | Narration (say this) |
|---|---|---|
| 0:00–0:15 | Homepage hero | "This is ArisanKu. Arisan is Indonesia's rotating savings circle — everyone contributes each round, one person takes the pot. Its weakness: the organizer holds all the money. If they disappear, everyone loses." |
| 0:15–0:35 | Fill circle form (name, 10 XLM, 4 members), click **Create circle & lock escrow**, wait | "ArisanKu removes the trusted organizer. I'm creating a circle of four. Behind the scenes, an escrow account is created on Stellar testnet, every member becomes a signer, and the organizer's own key is disabled — weight zero." |
| 0:35–0:50 | Escrow box: point at lock info + balance; click explorer link briefly | "Now the pot needs three of four member signatures to move. You can verify the signers and thresholds on-chain." |
| 0:50–1:10 | Click **Everyone contributes**, rows turn "contributed ✓", escrow balance rises | "Each member contributes ten XLM. Every contribution is a real Stellar payment with an arisan memo — fully auditable." |
| 1:10–1:30 | Click the red **one member drains the pot alone** button; show rejection in Activity log | "Now the security proof. One member tries to take the whole pot alone — and the Stellar network itself rejects it. Nobody can steal the pot. Not a member, not the organizer." |
| 1:30–1:50 | Click **Pay winner**, show log + tx link, winner balance up | "With a majority of signatures, the round winner is paid the full forty XLM. Next round, the next member wins — until everyone has won once." |
| 1:50–2:00 | Back to hero / README | "ArisanKu: no smart contract, no custodian, fees under a cent. Trustless arisan for Indonesia, powered by Stellar multisig. Thank you." |

Tips:
- Zoom browser to 110–125% so text is readable.
- Keep the Activity log visible when clicking the red button — the rejection line is the money shot.
- If a step is slow, keep talking; don't cut. Judges value "it actually runs".
- Upload unlisted/public to YouTube and paste the link into the BUIDL form.
