const facts = [
  [3, 8], [5, 7], [2, 8], [5, 8], [6, 9],
  [7, 9], [8, 9], [10, 10], [4, 10],
];
const decoder = new Map([
  [16, "A"], [24, "S"], [35, "T"], [40, "R"],
  [54, "P"], [63, "O"], [72, "W"], [100, "E"],
]);
const launchCode = facts.map(([left, right]) => decoder.get(left * right)).join("");
const get = (id) => document.getElementById(id);
const answer = get("answer");
const factFeedback = get("fact-feedback");
const codeAnswer = get("code-answer");
const bonusForm = get("bonus-form");
let solved = 0;
let awaitingNext = false;

const letterTiles = facts.map((_, index) => {
  const tile = document.createElement("span");
  tile.className = "letter";
  get("code-letters").append(tile);
  if (index === 3) {
    const gap = document.createElement("span");
    gap.className = "word-gap";
    gap.setAttribute("aria-hidden", "true");
    get("code-letters").append(gap);
  }
  return tile;
});

for (const [product, letter] of decoder) {
  const pair = document.createElement("div");
  const term = document.createElement("dt");
  const definition = document.createElement("dd");
  term.textContent = product;
  definition.textContent = letter;
  pair.append(term, definition);
  get("decoder").append(pair);
}

function setFeedback(element, message, correct = false) {
  element.textContent = message;
  element.classList.toggle("correct", correct);
}

function showFact() {
  const [left, right] = facts[solved];
  get("problem-title").textContent = `Fact ${solved + 1} of ${facts.length}`;
  get("equation").textContent = `${left} × ${right}`;
  answer.value = "";
  answer.readOnly = false;
  answer.required = true;
  awaitingNext = false;
  get("fact-button").firstChild.textContent = "Check answer ";
  setFeedback(factFeedback, "");
}

function updateProgress() {
  get("progress-count").textContent = `${solved} solved`;
  get("mission-progress").value = solved;
  letterTiles.forEach((tile, index) => {
    const letter = index < solved ? launchCode[index] : "";
    tile.textContent = letter || "·";
    tile.classList.toggle("collected", Boolean(letter));
    tile.setAttribute("aria-label", letter ? `Letter ${index + 1}: ${letter}` : `Letter ${index + 1}: locked`);
  });
}

function readNumber(input) {
  const value = input.value.trim();
  return /^\d+$/.test(value) ? Number(value) : NaN;
}

get("fact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (awaitingNext) {
    if (solved === facts.length) {
      get("fact-stage").hidden = true;
      get("problem-title").textContent = "All facts solved";
      setFeedback(factFeedback, "");
      get("code-stage").hidden = false;
      get("code-title").focus();
    } else {
      showFact();
      answer.focus();
    }
    return;
  }

  const [left, right] = facts[solved];
  const product = readNumber(answer);
  if (product !== left * right) {
    setFeedback(factFeedback, Number.isNaN(product)
      ? "Enter a whole number."
      : `Try again. Think of ${left} groups of ${right}.`);
    answer.focus();
    answer.select();
    return;
  }

  solved += 1;
  awaitingNext = true;
  answer.readOnly = true;
  answer.required = false;
  updateProgress();
  setFeedback(factFeedback, `Correct! ${product} unlocks the letter ${decoder.get(product)}.`, true);
  get("fact-button").firstChild.textContent = solved === facts.length ? "Decode message " : "Next fact ";
  get("fact-button").focus();
});

get("code-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (codeAnswer.value.replace(/\s/g, "").toUpperCase() !== launchCode) {
    setFeedback(get("code-feedback"), "Check the collected letters and read them from left to right.");
    codeAnswer.focus();
    codeAnswer.select();
    return;
  }
  get("code-stage").hidden = true;
  get("success-stage").hidden = false;
  get("bonus").hidden = false;
  document.body.classList.add("launched");
  get("success-title").focus();
});

bonusForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const factors = Array.from(bonusForm.querySelectorAll("input"), readNumber);
  const [a, b, c, d] = factors;
  const feedback = get("bonus-feedback");

  if (factors.some((factor) => !Number.isInteger(factor) || factor < 2 || factor > 10)) {
    setFeedback(feedback, "Use whole numbers from 2 through 10.");
  } else if (a * b !== 36 || c * d !== 36) {
    setFeedback(feedback, "Both facts need a product of 36. Check your multiplication.");
  } else if ((a === c && b === d) || (a === d && b === c)) {
    setFeedback(feedback, "You found one fact! Try a different pair of factors for the second.");
  } else {
    setFeedback(feedback, "Bonus complete! You found both facts.", true);
  }
});

get("restart").addEventListener("click", () => {
  solved = 0;
  document.body.classList.remove("launched");
  get("success-stage").hidden = true;
  get("bonus").hidden = true;
  get("code-form").reset();
  bonusForm.reset();
  setFeedback(get("code-feedback"), "");
  setFeedback(get("bonus-feedback"), "");
  get("fact-stage").hidden = false;
  showFact();
  updateProgress();
  answer.focus();
});

showFact();
updateProgress();
