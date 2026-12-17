// ArisanKu web UI. State lives in localStorage (testnet demo keys only).
// All chain writes go through the local server API; balances are read
// live from Horizon via /api/account.

const $ = (id) => document.getElementById(id);
const explorerTx = (h) => `https://stellar.expert/explorer/testnet/tx/${h}`;
const explorerAccount = (id) => `https://stellar.expert/explorer/testnet/account/${id}`;

let circle = JSON.parse(localStorage.getItem("arisanku-circle") || "null");
let paidThisRound = new Set();

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function log(message, cls = "", hash = null) {
  $("log-card").classList.remove("hidden");
  const li = document.createElement("li");
  if (cls) li.className = cls;
  li.textContent = message + " ";
  if (hash) {
    const a = document.createElement("a");
    a.href = explorerTx(hash); a.target = "_blank"; a.rel = "noreferrer";
    a.textContent = "view tx";
    li.appendChild(a);
  }
  $("log").prepend(li);
}

const winner = () => circle.members[(circle.round - 1) % circle.members.length];
const pot = () => String(Number(circle.contributionXlm) * circle.members.length);

async function refreshBalances() {
  const escrow = await api(`/api/account?id=${circle.escrowPublicKey}`);
  $("escrow-balance").textContent = `${Number(escrow.balanceXlm).toLocaleString()} XLM`;
  for (const [i, m] of circle.members.entries()) {
    const state = await api(`/api/account?id=${m.publicKey}`);
    const cell = $(`balance-${i}`);
    if (cell) cell.textContent = Number(state.balanceXlm).toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
}

function render() {
  if (!circle) return;
  $("setup-card").classList.add("hidden");
  $("circle-card").classList.remove("hidden");
  $("circle-title").textContent = circle.name;
  const escrowLink = $("escrow-link");
  escrowLink.href = explorerAccount(circle.escrowPublicKey);
  escrowLink.textContent = circle.escrowPublicKey;
  $("lock-info").textContent =
    `${circle.threshold}-of-${circle.members.length} member signatures required · master key disabled`;
  $("lock-tx").href = explorerTx(circle.lockTxHash);
  $("round-title").textContent =
    `Round ${circle.round} — pot ${pot()} XLM — winner: ${winner().name}`;

  $("rotation").innerHTML = circle.members.map((m, i) => {
    const cls = m === winner() ? "winner"
      : i < (circle.round - 1) % circle.members.length ? "done" : "";
    return `<span class="chip ${cls}">${i + 1}. ${m.name}${m === winner() ? " ★" : ""}</span>`;
  }).join("");

  $("member-rows").innerHTML = circle.members.map((m, i) => `
    <tr>
      <td><a href="${explorerAccount(m.publicKey)}" target="_blank" rel="noreferrer">${m.name}</a></td>
      <td id="balance-${i}">…</td>
      <td>${paidThisRound.has(i) ? '<span class="paid">contributed ✓</span>' : "waiting"}</td>
      <td><button data-contribute="${i}" ${paidThisRound.has(i) ? "disabled" : ""}>
        Contribute ${circle.contributionXlm} XLM</button></td>
    </tr>`).join("");

  document.querySelectorAll("[data-contribute]").forEach((btn) =>
    btn.addEventListener("click", () => contributeOne(Number(btn.dataset.contribute))));

  const allPaid = paidThisRound.size === circle.members.length;
  $("payout-btn").disabled = !allPaid;
  $("payout-btn").textContent =
    `Pay ${winner().name} ${pot()} XLM (${circle.threshold} signatures)`;
  refreshBalances().catch(() => {});
}

async function contributeOne(i) {
  const member = circle.members[i];
  try {
    const { hash } = await api("/api/contribute", {
      memberSecret: member.secret,
      escrowPublicKey: circle.escrowPublicKey,
      amountXlm: circle.contributionXlm,
      round: circle.round,
    });
    paidThisRound.add(i);
    log(`${member.name} contributed ${circle.contributionXlm} XLM (round ${circle.round})`, "ok", hash);
    render();
  } catch (err) {
    log(`${member.name} contribution failed: ${err.message}`, "err");
  }
}

$("create-btn").addEventListener("click", async () => {
  const btn = $("create-btn");
  btn.disabled = true;
  btn.textContent = "Funding accounts & locking escrow…";
  try {
    circle = await api("/api/circle", {
      name: $("circle-name").value,
      contributionXlm: $("contribution").value,
      memberNames: $("members").value.split("\n"),
    });
    paidThisRound = new Set();
    localStorage.setItem("arisanku-circle", JSON.stringify(circle));
    log(`Circle "${circle.name}" created. Escrow locked ${circle.threshold}-of-${circle.members.length}; organizer cannot move the pot alone.`, "ok", circle.lockTxHash);
    render();
  } catch (err) {
    log(`Could not create circle: ${err.message}`, "err");
    btn.disabled = false;
    btn.textContent = "Create circle & lock escrow";
  }
});

$("contribute-all-btn").addEventListener("click", async () => {
  for (let i = 0; i < circle.members.length; i++) {
    if (!paidThisRound.has(i)) await contributeOne(i);
  }
});

$("solo-btn").addEventListener("click", async () => {
  const thief = circle.members.find((m) => m !== winner()) || circle.members[0];
  try {
    await api("/api/payout", {
      escrowPublicKey: circle.escrowPublicKey,
      winnerPublicKey: thief.publicKey,
      amountXlm: pot(),
      round: circle.round,
      signerSecrets: [thief.secret],
    });
    log("UNEXPECTED: solo payout succeeded — multisig is broken!", "err");
  } catch (err) {
    log(`Solo drain attempt by ${thief.name} rejected by the Stellar network (${err.message}). The pot is safe.`, "ok");
  }
});

$("payout-btn").addEventListener("click", async () => {
  try {
    const { hash } = await api("/api/payout", {
      escrowPublicKey: circle.escrowPublicKey,
      winnerPublicKey: winner().publicKey,
      amountXlm: pot(),
      round: circle.round,
      signerSecrets: circle.members.slice(0, circle.threshold).map((m) => m.secret),
    });
    log(`Round ${circle.round} winner ${winner().name} received ${pot()} XLM with ${circle.threshold} member signatures.`, "ok", hash);
    $("payout-btn").disabled = true;
    $("next-round-btn").classList.remove("hidden");
    refreshBalances().catch(() => {});
  } catch (err) {
    log(`Payout failed: ${err.message}`, "err");
  }
});

$("next-round-btn").addEventListener("click", () => {
  circle.round += 1;
  paidThisRound = new Set();
  localStorage.setItem("arisanku-circle", JSON.stringify(circle));
  $("next-round-btn").classList.add("hidden");
  render();
});

render();
