// ArisanKu core logic — trustless arisan (rotating savings) on Stellar.
//
// How it works, with zero smart contracts and zero custodians:
//   1. A dedicated escrow account is created for the circle.
//   2. Every member is added as a signer (weight 1), the escrow's own
//      master key weight is set to 0, and all thresholds are set to a
//      majority of the members. From that moment NOBODY — not even the
//      organizer who created the account — can move the pot alone.
//      The escrow key can be thrown away; it is worthless by design.
//   3. Each round, every member pays the fixed contribution into escrow.
//   4. The round's winner is paid the full pot in a transaction signed
//      by a majority of members. Rotation order is fixed at creation,
//      so over one full cycle every member wins exactly once.
//
// Everything here runs against Stellar TESTNET. Keys are generated
// locally and funded by Friendbot. Never use these keys on mainnet.

import {
  Horizon,
  Keypair,
  TransactionBuilder,
  Operation,
  Asset,
  Memo,
  Networks,
  BASE_FEE,
} from "@stellar/stellar-sdk";

export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const FRIENDBOT_URL = "https://friendbot.stellar.org";
export const NETWORK_PASSPHRASE = Networks.TESTNET;

export const server = new Horizon.Server(HORIZON_URL);

export const explorerTx = (hash) =>
  `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const explorerAccount = (id) =>
  `https://stellar.expert/explorer/testnet/account/${id}`;

/** Signatures needed to move the pot: a strict majority of members. */
export function majority(memberCount) {
  if (!Number.isInteger(memberCount) || memberCount < 2) {
    throw new Error("An arisan circle needs at least 2 members");
  }
  return Math.floor(memberCount / 2) + 1;
}

/** Winner of a 1-based round: fixed rotation, everyone wins once per cycle. */
export function winnerIndex(round, memberCount) {
  if (!Number.isInteger(round) || round < 1) {
    throw new Error("Round must be a positive integer");
  }
  return (round - 1) % memberCount;
}

/** Validate a contribution amount (XLM, max 7 decimal places). */
export function validateAmount(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) throw new Error("Amount must be > 0");
  if (!/^\d+(\.\d{1,7})?$/.test(String(amount).trim())) {
    throw new Error("Amount may have at most 7 decimal places");
  }
  return n.toFixed(7).replace(/\.?0+$/, "") || "0";
}

/** On-chain memo tagging a contribution: arisan:r<round> (<= 28 bytes). */
export function contributionMemo(round) {
  return `arisan:r${round}`;
}

async function submit(tx) {
  // Retry transient network failures only. A transaction the network
  // evaluated and rejected (err.response present) is never retried —
  // e.g. the under-signed solo payout must stay rejected.
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await server.submitTransaction(tx);
      return res.hash;
    } catch (err) {
      if (err.response) throw err;
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  throw lastErr;
}

async function buildTx(sourcePublicKey, memoText) {
  const account = await server.loadAccount(sourcePublicKey);
  const builder = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  });
  if (memoText) builder.addMemo(Memo.text(memoText));
  return builder.setTimeout(180);
}

/** Generate a fresh testnet keypair and fund it with Friendbot (10,000 XLM). */
export async function createFundedAccount() {
  const kp = Keypair.random();
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(`${FRIENDBOT_URL}/?addr=${kp.publicKey()}`);
      if (res.ok) return kp;
      lastErr = new Error(`Friendbot funding failed (${res.status}) for ${kp.publicKey()}`);
    } catch (err) {
      lastErr = err;
    }
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  throw lastErr;
}

/**
 * Create a circle: generate + fund one account per member, then create
 * the escrow account and lock it behind member-majority multisig.
 *
 * @param {{name: string, contributionXlm: string, memberNames: string[]}} opts
 * @returns circle object including member secrets (TESTNET DEMO KEYS ONLY —
 *          in production each member signs with their own wallet, e.g.
 *          Varial/Freighter, and no secret ever touches this app).
 */
export async function createCircle({ name, contributionXlm, memberNames }) {
  const contribution = validateAmount(contributionXlm);
  const names = memberNames.map((n) => String(n).trim()).filter(Boolean);
  if (names.length < 2 || names.length > 10) {
    throw new Error("A circle needs 2–10 members");
  }
  const threshold = majority(names.length);

  // Fund members and escrow in parallel.
  const keypairs = await Promise.all(
    [...names, "__escrow__"].map(() => createFundedAccount()),
  );
  const escrow = keypairs[keypairs.length - 1];
  const members = names.map((memberName, i) => ({
    name: memberName,
    publicKey: keypairs[i].publicKey(),
    secret: keypairs[i].secret(),
  }));

  // Lock the escrow: add every member as signer (weight 1), then set
  // thresholds to a majority and disable the master key (weight 0).
  // Signer ops come first so the master key is still valid while they
  // are applied; the final op is the point of no return.
  const builder = await buildTx(escrow.publicKey(), "arisan:escrow-lock");
  for (const m of members) {
    builder.addOperation(
      Operation.setOptions({
        signer: { ed25519PublicKey: m.publicKey, weight: 1 },
      }),
    );
  }
  builder.addOperation(
    Operation.setOptions({
      masterWeight: 0,
      lowThreshold: threshold,
      medThreshold: threshold,
      highThreshold: threshold,
    }),
  );
  const tx = builder.build();
  tx.sign(escrow);
  const lockTxHash = await submit(tx);

  return {
    name: String(name || "Arisan").slice(0, 60),
    contributionXlm: contribution,
    threshold,
    escrowPublicKey: escrow.publicKey(),
    // Deliberately NOT returning the escrow secret: after the lock it
    // has weight 0 and can never authorize anything again.
    lockTxHash,
    members,
    round: 1,
    createdAt: new Date().toISOString(),
  };
}

/** One member pays this round's contribution into escrow. */
export async function contribute({ memberSecret, escrowPublicKey, amountXlm, round }) {
  const kp = Keypair.fromSecret(memberSecret);
  const builder = await buildTx(kp.publicKey(), contributionMemo(round));
  builder.addOperation(
    Operation.payment({
      destination: escrowPublicKey,
      asset: Asset.native(),
      amount: validateAmount(amountXlm),
    }),
  );
  const tx = builder.build();
  tx.sign(kp);
  return submit(tx);
}

/**
 * Pay the pot to the round winner. Requires `threshold` member
 * signatures — a single member (or the organizer) cannot do this alone,
 * and the network itself rejects under-signed transactions.
 */
export async function payout({ escrowPublicKey, winnerPublicKey, amountXlm, round, signerSecrets }) {
  const builder = await buildTx(escrowPublicKey, `arisan:payout:r${round}`);
  builder.addOperation(
    Operation.payment({
      destination: winnerPublicKey,
      asset: Asset.native(),
      amount: validateAmount(amountXlm),
    }),
  );
  const tx = builder.build();
  for (const secret of signerSecrets) tx.sign(Keypair.fromSecret(secret));
  return submit(tx);
}

/** Live account state from Horizon: balance, signers, thresholds. */
export async function accountState(publicKey) {
  const acc = await server.loadAccount(publicKey);
  const native = acc.balances.find((b) => b.asset_type === "native");
  return {
    publicKey,
    balanceXlm: native ? native.balance : "0",
    signers: acc.signers.map((s) => ({ key: s.key, weight: s.weight })),
    thresholds: acc.thresholds,
  };
}
