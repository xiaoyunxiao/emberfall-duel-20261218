// Emberfall Duel — game state, rendering, input and the Ash Warden's AI.
// You and the Warden each defend 20 life. Mana grows each turn; creatures
// fight on the table, Guard must be attacked first, Rush strikes at once.
import { SUITS, cardById, buildDeck, mulberry32 } from "./cards.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const MAX_BOARD = 4;
const MAX_HAND = 7;
const MAX_MANA = 8;
const START_LIFE = 20;

const params = new URLSearchParams(location.search);
const rng = params.has("seed") ? mulberry32(Number(params.get("seed")) || 1) : Math.random;

const $ = (id) => document.getElementById(id);
const els = {
  banner: $("turn-banner"), log: $("log-line"), toast: $("toast"),
  enemyHand: $("enemy-hand"), playerHand: $("player-hand"),
  enemyBoard: $("enemy-board"), playerBoard: $("player-board"),
  enemyLife: $("enemy-life"), playerLife: $("player-life"),
  enemyMana: $("enemy-mana"), playerMana: $("player-mana"),
  enemyDeck: $("enemy-deck-count"), playerDeck: $("player-deck-count"),
  enemyHero: $("enemy-hero"), hint: $("player-hint"),
  endBtn: $("btn-end"), overlay: $("overlay"),
  overlayKicker: $("overlay-kicker"), overlayTitle: $("overlay-title"),
  overlayText: $("overlay-text"), overlayCards: $("overlay-cards"),
  playBtn: $("btn-play"), help: $("help-panel"),
};

let state = null;

function newSide() {
  return { life: START_LIFE, mana: 0, maxMana: 0, deck: buildDeck(rng), hand: [], board: [] };
}

function newGame() {
  state = {
    player: newSide(), enemy: newSide(),
    turn: "player", turnNumber: 1, selected: null,
    busy: false, over: false, started: false,
  };
  drawCards(state.player, 4);
  drawCards(state.enemy, 4);
  startTurn("player", true);
}

function drawCards(side, n) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) { side.life -= 1; continue; }
    if (side.hand.length < MAX_HAND) side.hand.push(side.deck.pop());
    else side.deck.pop();
  }
}

function startTurn(who, first = false) {
  const side = state[who];
  state.turn = who;
  state.selected = null;
  if (!first || who === "enemy") {
    side.maxMana = Math.min(MAX_MANA, side.maxMana + 1);
  } else {
    side.maxMana = 1;
  }
  side.mana = side.maxMana;
  for (const c of side.board) { c.ready = true; c.justPlayed = false; }
  if (!first) drawCards(side, 1);
  if (who === "player") {
    setLog(state.turnNumber === 1
      ? "The embers stir. Play a glowing card, then End turn."
      : `Turn ${state.turnNumber} — your mana refills to ◆${side.maxMana}.`);
  }
  render();
}

function setLog(text) { els.log.textContent = text; }

let toastTimer = null;
function toast(text) {
  els.toast.textContent = text;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 1400);
}

function floatNumber(anchorEl, text, heal = false) {
  if (!anchorEl) return;
  const stage = $("stage").getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const span = document.createElement("span");
  span.className = "float-num" + (heal ? " heal" : "");
  span.textContent = text;
  span.style.left = `${r.left - stage.left + r.width / 2 - 18}px`;
  span.style.top = `${r.top - stage.top - 6}px`;
  $("stage").appendChild(span);
  setTimeout(() => span.remove(), 1100);
}

// ---------- playing cards ----------

function canPlay(side, card) {
  if (card.cost > side.mana) return false;
  if (card.kind === "creature" && side.board.length >= MAX_BOARD) return false;
  return true;
}

function playCard(who, handIndex) {
  const side = state[who];
  const foe = who === "player" ? state.enemy : state.player;
  const card = side.hand[handIndex];
  if (!card || !canPlay(side, card)) return false;
  side.hand.splice(handIndex, 1);
  side.mana -= card.cost;
  if (card.kind === "creature") {
    const creature = { ...card, hpNow: card.hp, ready: !!card.rush, justPlayed: !card.rush, fresh: true };
    side.board.push(creature);
    setLog(who === "player" ? `${card.name} joins your row.` : `The Warden summons ${card.name}.`);
    sfx.playCard();
  } else {
    applySpell(who, side, foe, card);
    sfx.spell();
  }
  render();
  checkGameOver();
  return true;
}

function applySpell(who, side, foe, card) {
  const mine = who === "player";
  switch (card.effect) {
    case "damage-enemy-hero":
      foe.life -= card.amount;
      setLog(`${card.name} strikes ${mine ? "the Ash Warden" : "your hearth"} for ${card.amount}.`);
      floatNumber(mine ? els.enemyHero : $("player-hero"), `-${card.amount}`);
      break;
    case "heal-hero":
      side.life = Math.min(START_LIFE, side.life + card.amount);
      setLog(`${card.name} restores ${card.amount} life ${mine ? "to your hearth" : "to the Warden"}.`);
      floatNumber(mine ? $("player-hero") : els.enemyHero, `+${card.amount}`, true);
      sfx.heal();
      break;
    case "draw":
      drawCards(side, card.amount);
      setLog(`${card.name}: ${mine ? "you draw" : "the Warden draws"} ${card.amount} cards.`);
      break;
    case "heal-and-draw":
      side.life = Math.min(START_LIFE, side.life + card.amount);
      drawCards(side, 1);
      setLog(`${card.name}: +${card.amount} life and a fresh card.`);
      floatNumber(mine ? $("player-hero") : els.enemyHero, `+${card.amount}`, true);
      sfx.heal();
      break;
    case "damage-weakest-enemy": {
      const target = [...foe.board].sort((a, b) => a.hpNow - b.hpNow)[0];
      if (target) {
        target.hpNow -= card.amount;
        setLog(`${card.name} shatters ${target.name} for ${card.amount}.`);
      } else {
        foe.life -= 2;
        setLog(`${card.name} finds no creature and bites for 2.`);
      }
      break;
    }
    case "buff-board":
      for (const c of side.board) { c.atk += card.amount; c.hpNow += card.amount; c.hp += card.amount; }
      setLog(`${card.name}: ${mine ? "your" : "the Warden's"} creatures grow +1/+1.`);
      break;
    case "damage-all-enemies":
      for (const c of foe.board) c.hpNow -= card.amount;
      setLog(`${card.name} rakes ${mine ? "the Warden's" : "your"} row for ${card.amount}.`);
      break;
  }
  sweepDead();
}

function sweepDead() {
  for (const who of ["player", "enemy"]) {
    const side = state[who];
    const dead = side.board.filter((c) => c.hpNow <= 0);
    if (dead.length) setLog(`${dead.map((c) => c.name).join(", ")} ${dead.length > 1 ? "fall" : "falls"} to ash.`);
    side.board = side.board.filter((c) => c.hpNow > 0);
  }
}

// ---------- combat ----------

function guardsOf(side) { return side.board.filter((c) => c.guard); }

function attack(who, attackerUid, targetUid) {
  const side = state[who];
  const foe = who === "player" ? state.enemy : state.player;
  const attacker = side.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready) return false;
  const guards = guardsOf(foe);
  if (targetUid === "hero") {
    if (guards.length) { deny("A Guard creature blocks the way!"); return false; }
    foe.life -= attacker.atk;
    setLog(`${attacker.name} strikes ${who === "player" ? "the Ash Warden" : "your hearth"} for ${attacker.atk}.`);
    floatNumber(who === "player" ? els.enemyHero : $("player-hero"), `-${attacker.atk}`);
    shake(who === "player" ? els.enemyHero : $("player-hero"));
  } else {
    const target = foe.board.find((c) => c.uid === targetUid);
    if (!target) return false;
    if (guards.length && !target.guard) { deny("You must attack the Guard first!"); return false; }
    target.hpNow -= attacker.atk;
    attacker.hpNow -= target.atk;
    setLog(`${attacker.name} (⚔${attacker.atk}) clashes with ${target.name} (⚔${target.atk}).`);
  }
  attacker.ready = false;
  state.selected = null;
  sfx.attack();
  sweepDead();
  render();
  checkGameOver();
  return true;
}

function shake(el) {
  if (!el) return;
  el.classList.remove("shaking");
  void el.offsetWidth;
  el.classList.add("shaking");
}

function deny(text) {
  toast(text);
  setLog(text);
  sfx.denied();
}

// ---------- turn flow & AI ----------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endPlayerTurn() {
  if (!state.started || state.over || state.busy || state.turn !== "player") return;
  state.busy = true;
  state.selected = null;
  sfx.turn();
  render();
  await sleep(420);
  startTurn("enemy");
  setLog("The Ash Warden considers the cold…");
  render();
  await sleep(750);
  await wardenPlaysCards();
  if (!state.over) await wardenAttacks();
  if (state.over) { state.busy = false; render(); return; }
  state.turnNumber += 1;
  state.busy = false;
  startTurn("player");
  toast(`Turn ${state.turnNumber} — your move`);
}

async function wardenPlaysCards() {
  // Greedy: play the most expensive affordable card, repeat until stuck.
  for (let guard = 0; guard < 8; guard++) {
    const playable = state.enemy.hand
      .map((card, i) => ({ card, i }))
      .filter(({ card }) => canPlay(state.enemy, card)
        && !(card.effect === "buff-board" && state.enemy.board.length === 0)
        && !(card.effect === "damage-all-enemies" && state.player.board.length === 0)
        && !(card.effect === "heal-hero" && state.enemy.life > 16))
      .sort((a, b) => b.card.cost - a.card.cost);
    if (!playable.length) break;
    playCard("enemy", playable[0].i);
    await sleep(720);
    if (state.over) return;
  }
}

async function wardenAttacks() {
  for (const creature of [...state.enemy.board]) {
    if (state.over) return;
    if (!creature.ready || !state.enemy.board.includes(creature)) continue;
    const guards = guardsOf(state.player);
    let targetUid = "hero";
    if (guards.length) {
      targetUid = guards.sort((a, b) => a.hpNow - b.hpNow)[0].uid;
    } else {
      // Trade up: remove a dangerous creature when the Warden's survives.
      const prey = state.player.board
        .filter((c) => c.atk >= 3 && creature.atk >= c.hpNow && creature.hpNow > c.atk)
        .sort((a, b) => b.atk - a.atk)[0];
      if (prey) targetUid = prey.uid;
    }
    attack("enemy", creature.uid, targetUid);
    await sleep(720);
  }
}

function checkGameOver() {
  if (state.over) return;
  if (state.enemy.life <= 0) finishGame(true);
  else if (state.player.life <= 0) finishGame(false);
}

function finishGame(won) {
  state.over = true;
  state.busy = false;
  render();
  showOverlay(won ? "win" : "loss");
  if (won) sfx.win(); else sfx.lose();
}

// ---------- rendering ----------

function cardElement(card, mode) {
  const el = document.createElement("div");
  el.className = "card" + (mode === "board" ? " board-card" : "");
  const suit = SUITS[card.suit];
  const stats = card.kind === "creature"
    ? `<div class="stats"><span class="stat atk">⚔ ${card.atk}</span>
       <span class="stat hp${mode === "board" && card.hpNow < card.hp ? " hurt" : ""}">♥ ${mode === "board" ? card.hpNow : card.hp}</span></div>`
    : `<div class="stats"><span class="spell-tag">✦ Spell</span><span class="spell-tag">${suit.glyph}</span></div>`;
  el.innerHTML = `
    <div class="cost">${card.cost}</div>
    ${mode === "hand" ? `<div class="suit-tag">${suit.glyph} ${suit.label}</div>` : ""}
    <div class="card-name">${card.name}</div>
    <div class="art ${card.suit}">${card.art}</div>
    <div class="card-text">${card.text}</div>
    ${stats}`;
  return el;
}

function renderHand() {
  els.playerHand.innerHTML = "";
  const n = state.player.hand.length;
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card, "hand");
    const mid = (n - 1) / 2;
    el.style.setProperty("--tilt", `${(i - mid) * 3.2}deg`);
    el.style.setProperty("--lift", `${Math.abs(i - mid) * 5 - 8}px`);
    const playable = state.started && !state.over && !state.busy
      && state.turn === "player" && canPlay(state.player, card);
    el.classList.add(playable ? "playable" : "unaffordable");
    el.title = `${card.name} — cost ◆${card.cost} (key ${i + 1})`;
    el.addEventListener("click", () => onHandCard(i));
    els.playerHand.appendChild(el);
  });
  els.enemyHand.innerHTML = "";
  const m = state.enemy.hand.length;
  state.enemy.hand.forEach((_, i) => {
    const back = document.createElement("div");
    back.className = "card-back";
    const mid = (m - 1) / 2;
    back.style.setProperty("--tilt", `${(i - mid) * -3}deg`);
    back.style.setProperty("--lift", `${Math.abs(i - mid) * 4}px`);
    back.textContent = "✦";
    els.enemyHand.appendChild(back);
  });
}

function renderBoard() {
  const fill = (container, side, who) => {
    container.innerHTML = "";
    if (!side.board.length) {
      const slot = document.createElement("div");
      slot.className = "empty-slot";
      slot.textContent = who === "player" ? "✦" : "☾";
      container.appendChild(slot);
      return;
    }
    for (const creature of side.board) {
      const el = cardElement(creature, "board");
      if (creature.fresh) { el.classList.add("pop-in"); creature.fresh = false; }
      if (creature.guard) el.classList.add("guard-card");
      if (who === "player" && creature.ready && state.turn === "player" && !state.busy && state.started && !state.over) {
        el.classList.add("ready");
      }
      if (who === "player" && !creature.ready) {
        el.classList.add("sleeping");
        const mark = document.createElement("div");
        mark.className = "sleep-mark";
        mark.textContent = creature.justPlayed ? "💤" : "✓";
        el.appendChild(mark);
      }
      if (state.selected === creature.uid) el.classList.add("selected");
      if (who === "enemy" && state.selected !== null) {
        const guards = guardsOf(state.enemy);
        if (!guards.length || creature.guard) el.classList.add("targetable");
      }
      el.addEventListener("click", () => onBoardCard(who, creature.uid));
      container.appendChild(el);
    }
  };
  fill(els.enemyBoard, state.enemy, "enemy");
  fill(els.playerBoard, state.player, "player");
}

function render() {
  if (!state) return;
  els.enemyLife.textContent = Math.max(0, state.enemy.life);
  els.playerLife.textContent = Math.max(0, state.player.life);
  els.enemyMana.textContent = `◆ ${state.enemy.mana}/${state.enemy.maxMana}`;
  els.playerMana.textContent = `◆ ${state.player.mana}/${state.player.maxMana}`;
  els.enemyDeck.textContent = state.enemy.deck.length;
  els.playerDeck.textContent = state.player.deck.length;
  els.banner.textContent = state.over
    ? (state.enemy.life <= 0 ? "Victory" : "Defeat")
    : state.turn === "player" ? `Your turn · ${state.turnNumber}` : "Warden's turn";
  els.endBtn.disabled = !state.started || state.over || state.busy || state.turn !== "player";
  els.enemyHero.classList.toggle("targetable",
    state.selected !== null && guardsOf(state.enemy).length === 0);
  const readyCount = state.player.board.filter((c) => c.ready).length;
  els.hint.textContent = state.selected !== null
    ? "Now click an enemy creature — or the Warden"
    : readyCount && state.turn === "player"
      ? `${readyCount} creature${readyCount > 1 ? "s" : ""} ready to attack`
      : "Click a glowing card to play it";
  renderHand();
  renderBoard();
}

// ---------- input ----------

function onHandCard(index) {
  if (!state.started || state.over || state.busy || state.turn !== "player") return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.mana) { deny(`Not enough mana — ${card.name} costs ◆${card.cost}.`); return; }
  if (card.kind === "creature" && state.player.board.length >= MAX_BOARD) {
    deny("Your row is full (4 creatures)."); return;
  }
  state.selected = null;
  playCard("player", index);
}

function onBoardCard(who, uid) {
  if (!state.started || state.over || state.busy || state.turn !== "player") return;
  if (who === "player") {
    const creature = state.player.board.find((c) => c.uid === uid);
    if (!creature) return;
    if (!creature.ready) {
      deny(creature.justPlayed ? `${creature.name} just arrived — it attacks next turn.` : `${creature.name} has already attacked.`);
      return;
    }
    state.selected = state.selected === uid ? null : uid;
    if (state.selected !== null) setLog(`${creature.name} readies ⚔${creature.atk}. Choose a target.`);
    render();
  } else if (state.selected !== null) {
    attack("player", state.selected, uid);
  }
}

els.enemyHero.addEventListener("click", () => {
  if (state && state.selected !== null && state.turn === "player" && !state.busy) {
    attack("player", state.selected, "hero");
  }
});
els.endBtn.addEventListener("click", endPlayerTurn);
$("btn-restart").addEventListener("click", () => { hideOverlay(); newGame(); state.started = true; render(); toast("A fresh duel begins"); });
$("btn-help").addEventListener("click", () => { els.help.hidden = false; });
$("btn-how").addEventListener("click", () => { els.help.hidden = false; });
$("btn-close-help").addEventListener("click", () => { els.help.hidden = true; });
$("btn-sound").addEventListener("click", (e) => {
  setMuted(!isMuted());
  e.currentTarget.textContent = isMuted() ? "♪ Sound off" : "♪ Sound on";
});
els.playBtn.addEventListener("click", () => {
  hideOverlay();
  if (state.over || !state.started) { newGame(); }
  state.started = true;
  render();
  toast("Your turn — play a glowing card");
});

document.addEventListener("keydown", (e) => {
  if (!state) return;
  const key = e.key.toLowerCase();
  if (key >= "1" && key <= "7") onHandCard(Number(key) - 1);
  else if (key === "e" || key === "enter") {
    if (!els.overlay.hidden) els.playBtn.click(); else endPlayerTurn();
  } else if (key === "escape") {
    els.help.hidden = true;
    state.selected = null;
    render();
  } else if (key === "r") $("btn-restart").click();
  else if (key === "m") $("btn-sound").click();
  else if (key === "h") els.help.hidden = !els.help.hidden;
});

// ---------- overlays & screenshot scenes ----------

function showcase(ids) {
  els.overlayCards.innerHTML = "";
  ids.forEach((id, i) => {
    const el = cardElement(cardById(id), "hand");
    el.style.setProperty("--tilt", `${(i - 1) * 5}deg`);
    els.overlayCards.appendChild(el);
  });
}

function showOverlay(kind) {
  els.overlayTitle.style.fontSize = "";
  if (kind === "title") {
    els.overlayKicker.textContent = "A CARD GAME OF EMBERS & TIDES";
    els.overlayTitle.innerHTML = "EMBERFALL<br><span>DUEL</span>";
    els.overlayText.textContent = "Outwit the Ash Warden. Spend ember mana on foxes, serpents and storm-spells, guard your hearth, and bring the Warden's 20 life to zero before your own flame goes out.";
    els.playBtn.innerHTML = "▶ &nbsp;Start the duel";
    showcase(["ember-fox", "tide-serpent", "void-dragon"]);
  } else if (kind === "win") {
    els.overlayKicker.textContent = "THE HEARTH BURNS BRIGHT";
    els.overlayTitle.innerHTML = 'VICTORY<br><span style="font-size:42px">★ ★ ★</span>';
    els.overlayText.textContent = "The Ash Warden bows and scatters into harmless cinders. Your flame endures — the table is yours.";
    els.playBtn.innerHTML = "▶ &nbsp;Play again";
    showcase(["ash-phoenix", "comet-knight", "star-owl"]);
  } else {
    els.overlayKicker.textContent = "THE COLD CREEPS IN";
    els.overlayTitle.innerHTML = 'DEFEAT<br><span style="font-size:42px">☾ ☾ ☾</span>';
    els.overlayTitle.style.fontSize = "84px";
    els.overlayText.textContent = "Your hearth gutters and goes dark, but every ember remembers how to burn. Shuffle up and duel again.";
    els.playBtn.innerHTML = "▶ &nbsp;Try again";
    showcase(["hearth-golem", "healing-rain", "elder-treant"]);
  }
  els.overlay.hidden = false;
}

function hideOverlay() { els.overlay.hidden = true; }

function presetCreature(id, hpNow, ready) {
  const base = cardById(id);
  return { ...base, uid: Math.floor(rng() * 1e9), hpNow: hpNow ?? base.hp, ready, justPlayed: !ready, fresh: false };
}

function setupShotScene(shot) {
  newGame();
  state.started = true;
  state.turnNumber = 6;
  state.player.life = 14;
  state.enemy.life = 11;
  state.player.maxMana = 6; state.player.mana = 5;
  state.enemy.maxMana = 6; state.enemy.mana = 1;
  state.player.board = [
    presetCreature("hearth-golem", 4, true),
    presetCreature("thorn-wolf", 2, true),
    presetCreature("star-owl", 3, false),
  ];
  state.enemy.board = [
    presetCreature("pearl-turtle", 3, false),
    presetCreature("mist-rogue", 2, false),
    presetCreature("briar-bear", 6, false),
  ];
  state.player.hand = ["ember-fox", "spark-bolt", "tide-serpent", "healing-rain", "comet-knight"]
    .map((id) => ({ ...cardById(id), uid: Math.floor(rng() * 1e9) }));
  state.enemy.hand = state.enemy.hand.slice(0, 4);
  setLog("Turn 6 — your wolf and golem are ready. The Warden's Guard blocks the way.");
  if (shot === "title") { render(); showOverlay("title"); }
  else if (shot === "win") { state.enemy.life = 0; state.over = true; render(); showOverlay("win"); }
  else if (shot === "loss") { state.player.life = 0; state.over = true; render(); showOverlay("loss"); }
  else { hideOverlay(); render(); }
}

const shot = params.get("shot");
if (shot) {
  setupShotScene(shot);
} else {
  newGame();
  render();
  showOverlay("title");
}
