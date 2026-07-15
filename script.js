const SIZE = 4;

const tilesEl = document.getElementById("tiles");
const gridBg = document.getElementById("gridBg");
const scoreValue = document.getElementById("scoreValue");
const bestValue = document.getElementById("bestValue");
const overlay = document.getElementById("overlay");
const overlayText = document.getElementById("overlayText");
const restartBtn = document.getElementById("restartBtn");
const overlayRestartBtn = document.getElementById("overlayRestartBtn");

let grid, score, best, gameOver, won, keepPlaying;

function init() {
  grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  score = 0;
  gameOver = false;
  won = false;
  keepPlaying = false;
  best = Number(localStorage.getItem("2048-best")) || 0;

  gridBg.innerHTML = "";
  for (let i = 0; i < SIZE * SIZE; i++) {
    const cell = document.createElement("div");
    cell.className = "cell-bg";
    gridBg.appendChild(cell);
  }

  spawnTile();
  spawnTile();
  render();
  overlay.hidden = true;
}

function emptyCells() {
  const cells = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

function spawnTile() {
  const empties = emptyCells();
  if (!empties.length) return;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  grid[r][c] = Math.random() < 0.9 ? 2 : 4;
}

function render() {
  tilesEl.innerHTML = "";
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const value = grid[r][c];
      if (!value) continue;
      const tile = document.createElement("div");
      tile.className = `tile tile-${value}`;
      tile.style.gridRowStart = r + 1;
      tile.style.gridColumnStart = c + 1;
      tile.textContent = value;
      tilesEl.appendChild(tile);
    }
  }
  scoreValue.textContent = score;
  bestValue.textContent = best;
}

function slideLine(line) {
  const compacted = line.filter((v) => v !== 0);
  let gained = 0;

  for (let i = 0; i < compacted.length - 1; i++) {
    if (compacted[i] === compacted[i + 1]) {
      compacted[i] *= 2;
      gained += compacted[i];
      compacted.splice(i + 1, 1);
    }
  }

  while (compacted.length < SIZE) compacted.push(0);
  return { line: compacted, gained };
}

function getLine(dir, index) {
  const line = [];
  for (let i = 0; i < SIZE; i++) {
    if (dir === "left" || dir === "right") line.push(grid[index][i]);
    else line.push(grid[i][index]);
  }
  return dir === "right" || dir === "down" ? line.reverse() : line;
}

function setLine(dir, index, line) {
  const ordered = dir === "right" || dir === "down" ? [...line].reverse() : line;
  for (let i = 0; i < SIZE; i++) {
    if (dir === "left" || dir === "right") grid[index][i] = ordered[i];
    else grid[i][index] = ordered[i];
  }
}

function move(dir) {
  if (gameOver && !keepPlaying) return;
  let moved = false;
  let gainedTotal = 0;

  for (let i = 0; i < SIZE; i++) {
    const original = getLine(dir, i);
    const { line, gained } = slideLine(original);
    if (line.some((v, idx) => v !== original[idx])) moved = true;
    gainedTotal += gained;
    setLine(dir, i, line);
  }

  if (!moved) return;

  score += gainedTotal;
  if (score > best) {
    best = score;
    localStorage.setItem("2048-best", String(best));
  }

  spawnTile();
  render();
  checkEndState();
}

function checkEndState() {
  if (!won && !keepPlaying) {
    const hasWinTile = grid.some((row) => row.some((v) => v >= 2048));
    if (hasWinTile) {
      won = true;
      showOverlay("Du hast 2048 erreicht! 🎉");
      return;
    }
  }

  if (emptyCells().length > 0) return;

  const canMerge = ["left", "right"].some((dir) =>
    Array.from({ length: SIZE }, (_, i) => getLine(dir, i)).some((line) =>
      line.some((v, idx) => idx < SIZE - 1 && v === line[idx + 1])
    )
  );

  if (!canMerge) {
    gameOver = true;
    showOverlay(`Game Over — ${score} Punkte`);
  }
}

function showOverlay(text) {
  overlayText.textContent = text;
  overlay.hidden = false;
}

const KEY_MAP = {
  ArrowLeft: "left", a: "left", A: "left",
  ArrowRight: "right", d: "right", D: "right",
  ArrowUp: "up", w: "up", W: "up",
  ArrowDown: "down", s: "down", S: "down",
};

document.addEventListener("keydown", (e) => {
  const dir = KEY_MAP[e.key];
  if (!dir) return;
  e.preventDefault();
  if (won && !keepPlaying) {
    keepPlaying = true;
    overlay.hidden = true;
  }
  move(dir);
});

let touchStartX = 0;
let touchStartY = 0;
document.addEventListener("touchstart", (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
});
document.addEventListener("touchend", (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
  if (won && !keepPlaying) {
    keepPlaying = true;
    overlay.hidden = true;
  }
  if (Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? "right" : "left");
  } else {
    move(dy > 0 ? "down" : "up");
  }
});

restartBtn.addEventListener("click", init);
overlayRestartBtn.addEventListener("click", init);

init();
