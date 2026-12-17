// One-command end-to-end demo against Stellar testnet:
//   npm run demo
// Creates a 4-member circle, locks the escrow behind 3-of-4 multisig,
// collects one round of contributions, proves a single signature CANNOT
// move the pot, then pays the winner with a majority. Prints every
// transaction hash and writes demo-result.json.

import { writeFile } from "node:fs/promises";
import {
  createCircle,
  contribute,
  payout,
  accountState,
  explorerTx,
  winnerIndex,
} from "./arisan.js";

const log = (...a) => console.log(...a);

async function main() {
  log("ArisanKu demo — Stellar TESTNET\n");

  const circle = await createCircle({
    name: "Arisan Keluarga (demo)",
    contributionXlm: "10",
    memberNames: ["Sari", "Budi", "Dewi", "Agus"],
  });
  log(`Circle "${circle.name}": 4 members × 10 XLM, pot = 40 XLM/round`);
  log(`Escrow: ${circle.escrowPublicKey}`);
  log(`Escrow locked ${circle.threshold}-of-4 multisig, master key weight 0`);
  log(`  lock tx: ${explorerTx(circle.lockTxHash)}\n`);

  const escrowState = await accountState(circle.escrowPublicKey);
  log("Escrow signers on-chain:");
  for (const s of escrowState.signers) log(`  weight ${s.weight}  ${s.key}`);
  log(`  thresholds: ${JSON.stringify(escrowState.thresholds)}\n`);

  const round = 1;
  const winner = circle.members[winnerIndex(round, circle.members.length)];
  const contributionHashes = [];
  for (const member of circle.members) {
    const hash = await contribute({
      memberSecret: member.secret,
      escrowPublicKey: circle.escrowPublicKey,
      amountXlm: circle.contributionXlm,
      round,
    });
    contributionHashes.push(hash);
    log(`${member.name} contributed 10 XLM  ${explorerTx(hash)}`);
  }

  // Security proof: one member alone tries to take the pot. The network
  // must reject it — this failure is the product working as designed.
  log("\nSecurity check: single member tries to drain the pot alone…");
  let soloAttemptRejected = false;
  try {
    await payout({
      escrowPublicKey: circle.escrowPublicKey,
      winnerPublicKey: circle.members[1].publicKey,
      amountXlm: "40",
      round,
      signerSecrets: [circle.members[1].secret],
    });
    log("  !! UNEXPECTED: solo payout succeeded");
  } catch (err) {
    soloAttemptRejected = true;
    const codes = err?.response?.data?.extras?.result_codes;
    log(`  Rejected by the network as expected (${codes?.transaction || err.message})`);
  }

  const winnerBefore = await accountState(winner.publicKey);
  const payoutHash = await payout({
    escrowPublicKey: circle.escrowPublicKey,
    winnerPublicKey: winner.publicKey,
    amountXlm: "40",
    round,
    signerSecrets: circle.members.slice(0, circle.threshold).map((m) => m.secret),
  });
  const winnerAfter = await accountState(winner.publicKey);
  log(`\nRound ${round} winner ${winner.name} paid 40 XLM with ${circle.threshold} signatures`);
  log(`  payout tx: ${explorerTx(payoutHash)}`);
  log(`  winner balance: ${winnerBefore.balanceXlm} → ${winnerAfter.balanceXlm} XLM`);

  const result = {
    network: "stellar-testnet",
    ranAt: new Date().toISOString(),
    circle: circle.name,
    escrowPublicKey: circle.escrowPublicKey,
    threshold: `${circle.threshold}-of-${circle.members.length}`,
    members: circle.members.map(({ name, publicKey }) => ({ name, publicKey })),
    lockTx: circle.lockTxHash,
    contributionTxs: contributionHashes,
    soloPayoutRejected: soloAttemptRejected,
    payoutTx: payoutHash,
    winner: winner.name,
  };
  await writeFile(new URL("../demo-result.json", import.meta.url), JSON.stringify(result, null, 2));
  log("\nWrote demo-result.json — verify every hash on stellar.expert (testnet).");
}

main().catch((err) => {
  console.error("Demo failed:", err?.response?.data || err);
  process.exit(1);
});
