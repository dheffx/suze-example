const facts = [
  [3, 8, "S"], [5, 7, "T"], [2, 8, "A"],
  [5, 8, "R"], [6, 9, "P"], [7, 9, "O"],
  [8, 9, "W"], [10, 10, "E"], [4, 10, "R"],
];
const launchCode = facts.map(([, , letter]) => letter).join("");
const waveSize = 3;
const get = (id) => document.getElementById(id);
const arena = get("arena");
const feedback = get("feedback");
const next = get("next");
const targets = Array.from(get("targets").querySelectorAll("button"));
const bonusForm = get("bonus-form");

const letterTiles = facts.map((_, index) => {
  const tile = document.createElement("span");
  tile.className = "letter";
  tile.setAttribute("role", "listitem");
  if (index === 4) tile.classList.add("word-start");
  get("code-letters").append(tile);
  return tile;
});

let solved = 0;
let streak = 0;
let bestStreak = 0;
let hit = false;
let missed = false;
let attempts = 0;
let replay = false;

function shuffle(values) {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [values[index], values[swap]] = [values[swap], values[index]];
  }
  return values;
}

function answerChoices(left, right) {
  const product = left * right;
  const closeFacts = new Set();
  for (const step of [-1, 1]) {
    if (left + step >= 2 && left + step <= 10) closeFacts.add((left + step) * right);
    if (right + step >= 2 && right + step <= 10) closeFacts.add(left * (right + step));
  }
  // Near the edges of the range, neighboring facts can yield only one distinct distractor.
  if (closeFacts.size < 2) {
    const nearbyFactor = left <= 8 ? left + 2 : left - 2;
    closeFacts.add(nearbyFactor * right);
  }
  return shuffle([product, ...shuffle([...closeFacts]).slice(0, 2)]);
}

function showStatus(element, message, tone = "") {
  element.textContent = message;
  element.dataset.tone = tone;
}

function updateDashboard() {
  get("streak-count").textContent = streak;
  get("progress").value = solved;
  get("cargo-count").textContent = `${solved} of ${facts.length} letters recovered`;
  letterTiles.forEach((tile, index) => {
    const letter = index < solved ? facts[index][2] : "";
    tile.textContent = letter || "·";
    tile.classList.toggle("recovered", Boolean(letter));
    tile.setAttribute("aria-label", letter || "Locked letter");
  });
}

function showRound() {
  const [left, right] = facts[solved];
  const [first, second] = replay ? [right, left] : [left, right];
  hit = false;
  missed = false;
  next.hidden = true;
  arena.removeAttribute("data-shot");
  const wave = Math.floor(solved / waveSize) + 1;
  arena.dataset.wave = wave;
  get("wave-label").textContent = `WAVE ${wave} OF ${facts.length / waveSize}`;
  get("equation").textContent = `${first} × ${second}`;
  showStatus(feedback, "");

  answerChoices(first, second).forEach((product, index) => {
    const target = targets[index];
    target.disabled = false;
    target.classList.remove("miss", "hit");
    target.dataset.product = product;
    target.querySelector(".product").textContent = product;
    target.setAttribute("aria-label", `Asteroid ${product}`);
    target.setAttribute("aria-keyshortcuts", target.dataset.key);
  });
}

function fire(target) {
  if (hit || target.disabled || get("battle").hidden) return;
  const [left, right, letter] = facts[solved];
  const product = Number(target.dataset.product);
  attempts += 1;

  if (product !== left * right) {
    missed = true;
    streak = 0;
    target.classList.add("miss");
    target.disabled = true;
    const first = replay ? right : left;
    const second = replay ? left : right;
    showStatus(feedback, `Try again. Picture ${first} groups of ${second}.`, "miss");
    updateDashboard();
    targets.find((choice) => !choice.disabled).focus();
    return;
  }

  solved += 1;
  hit = true;
  if (!missed) streak += 1;
  bestStreak = Math.max(bestStreak, streak);
  target.classList.add("hit");
  arena.dataset.shot = target.dataset.key;
  targets.forEach((choice) => { choice.disabled = true; });
  const waveCleared = solved % waveSize === 0 && solved < facts.length;
  const celebration = streak > 1 ? ` ${streak} in a row!` : "";
  showStatus(feedback, `Direct hit! Letter ${letter} recovered.${celebration}`, "hit");
  updateDashboard();

  next.firstChild.textContent = solved === facts.length ? "Decode launch code " :
    waveCleared ? "Next wave " : "Next asteroid ";
  next.hidden = false;
  next.focus();
}

targets.forEach((target) => {
  target.addEventListener("click", () => fire(target));
});

document.addEventListener("keydown", (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target.closest("input, textarea, [contenteditable]")) return;
  const target = targets.find((choice) => choice.dataset.key === event.key);
  if (target && !hit && !get("battle").hidden) {
    event.preventDefault();
    fire(target);
  }
});

next.addEventListener("click", () => {
  if (solved === facts.length) {
    get("battle").hidden = true;
    get("wave-label").textContent = "ASTEROID FIELD CLEARED";
    get("code-stage").hidden = false;
    showStatus(feedback, "");
    get("code-answer").focus();
    return;
  }
  showRound();
  // Keep the equation in the focus order so keyboard players hear the new fact.
  get("equation").focus();
});

get("code-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = get("code-answer");
  if (input.value.replace(/\s/g, "").toUpperCase() !== launchCode) {
    showStatus(feedback, "Read the recovered letters from left to right and try again.", "miss");
    input.focus();
    input.select();
    return;
  }

  get("code-stage").hidden = true;
  get("victory").hidden = false;
  get("bonus").hidden = false;
  arena.dataset.wave = "launch";
  get("wave-label").textContent = "MISSION COMPLETE";
  const accuracy = Math.round(solved / attempts * 100);
  get("victory-summary").textContent = `${solved} asteroids cleared · ${accuracy}% accuracy · Best streak: ${bestStreak}`;
  showStatus(feedback, "");
  get("victory-title").focus();
});

get("restart").addEventListener("click", () => {
  solved = 0;
  streak = 0;
  bestStreak = 0;
  attempts = 0;
  replay = !replay;
  get("victory").hidden = true;
  get("bonus").hidden = true;
  get("battle").hidden = false;
  get("code-form").reset();
  bonusForm.reset();
  showStatus(get("bonus-feedback"), "");
  showRound();
  updateDashboard();
  get("equation").focus();
});

bonusForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const factors = Array.from(bonusForm.querySelectorAll("input"), (input) => {
    const value = input.value.trim();
    return /^\d+$/.test(value) ? Number(value) : NaN;
  });
  const [a, b, c, d] = factors;
  const result = get("bonus-feedback");

  if (factors.some((factor) => !Number.isInteger(factor) || factor < 2 || factor > 10)) {
    showStatus(result, "Use whole numbers from 2 through 10.", "miss");
  } else if (a * b !== 36 || c * d !== 36) {
    showStatus(result, "Both facts need a product of 36. Check your multiplication.", "miss");
  } else if ((a === c && b === d) || (a === d && b === c)) {
    showStatus(result, "You found one fact! Try a different pair for the second.", "miss");
  } else {
    showStatus(result, "Bonus complete! You found both facts.", "hit");
  }
});

showRound();
updateDashboard();
