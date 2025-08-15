// عناصر UI
const boardEl = document.getElementById('game-board');
const bottomDrawMsgEl = document.getElementById('bottom-draw-msg');
const restartBtn = document.getElementById('restart-btn');

const centerOverlay = document.getElementById('center-overlay');
const overlayText = document.getElementById('overlay-text');
const overlayAction = document.getElementById('overlay-action');

// گلدان AR
const plantAImg = document.getElementById('plant'); // a-image در صحنه
const pkgTarget = document.getElementById('pkg-target');

// وضعیت بازی
let board = Array(9).fill("");
let player = "X"; // بازیکن همیشه X
let gameOver = false;
let plantStage = 1; // 1..4

// الگوهای برد
const winPatterns = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

// ساخت خانه‌ها
function renderBoard(){
  boardEl.innerHTML = "";
  board.forEach((cell, i) => {
    const el = document.createElement('div');
    el.className = 'cell';
    el.textContent = cell;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `خانه ${i+1}`);
    el.addEventListener('click', () => onPlayerMove(i), { passive: true });
    boardEl.appendChild(el);
  });

  // تضمین مربع بودن برای مرورگرهای بدون aspect-ratio
  forceSquareCells();
}

// قفل/باز کردن کلیک‌ها
function setBoardEnabled(enabled){
  [...boardEl.children].forEach(c => {
    if (enabled) c.classList.remove('disabled');
    else c.classList.add('disabled');
  });
}

// بررسی برد/مساوی
function checkWin(b, p){
  return winPatterns.some(pat => pat.every(idx => b[idx] === p));
}
function isFull(b){ return b.every(c => c); }

// رشد گلدان فقط در برد بازیکن
function growPlant(){
  if (plantStage < 4){
    plantStage++;
    plantAImg.setAttribute('src', `#pot${plantStage}`);
  }
}

// اورلی وسط
function showOverlay(text, btnLabel, onClick){
  overlayText.textContent = text;
  overlayAction.textContent = btnLabel;
  overlayAction.onclick = onClick;
  centerOverlay.classList.remove('hidden');
}
function hideOverlay(){
  centerOverlay.classList.add('hidden');
}

// ریست برد (بدون تغییر مرحله)
function resetBoard(){
  board = Array(9).fill("");
  gameOver = false;
  player = "X";
  bottomDrawMsgEl.textContent = "";
  hideOverlay();
  renderBoard();
  setBoardEnabled(true);
}

// ——— هوش مصنوعی «پیچیده + کمی تصادفی» ———
function aiBestMove(){
  const me = "O", hu = "X";

  function scoreState(b, depth){
    if (checkWin(b, me)) return 10 - depth;
    if (checkWin(b, hu)) return depth - 10;
    return 0;
  }
  const center = [4];
  const corners = [0,2,6,8];
  const edges = [1,3,5,7];
  function heuristicIndexBonus(i){
    if (center.includes(i)) return 3;
    if (corners.includes(i)) return 2;
    if (edges.includes(i)) return 1;
    return 0;
  }
  function minimax(b, depth, isMax){
    if (checkWin(b, me) || checkWin(b, hu) || isFull(b)) {
      return { score: scoreState(b, depth), move: -1 };
    }
    const avail = b.map((v, i) => v === "" ? i : null).filter(v => v !== null);
    if (isMax){
      let best = { score: -Infinity, move: -1 };
      for (const i of avail){
        b[i] = me;
        const res = minimax(b, depth + 1, false);
        b[i] = "";
        let candidateScore = res.score + 0.05 * heuristicIndexBonus(i);
        if (candidateScore > best.score){
          best = { score: candidateScore, move: i };
        }
      }
      return best;
    } else {
      let best = { score: Infinity, move: -1 };
      for (const i of avail){
        b[i] = hu;
        const res = minimax(b, depth + 1, true);
        b[i] = "";
        let candidateScore = res.score - 0.05 * heuristicIndexBonus(i);
        if (candidateScore < best.score){
          best = { score: candidateScore, move: i };
        }
      }
      return best;
    }
  }

  const avail = board.map((v, i) => v === "" ? i : null).filter(v => v !== null);
  if (avail.length === 0) return null;
  let ranked = [];
  for (const i of avail){
    const clone = board.slice();
    clone[i] = "O";
    const res = minimax(clone, 0, false);
    ranked.push({ move: i, score: res.score });
  }
  ranked.sort((a,b) => b.score - a.score);
  const rnd = Math.random();
  if (ranked.length > 1 && rnd < 0.25) {
    return ranked[Math.random() < 0.5 ? 0 : 1].move;
  }
  return ranked[0].move;
}

// حرکت بازیکن
function onPlayerMove(i){
  if (gameOver || board[i]) return;
  board[i] = "X";
  renderBoard();

  if (checkWin(board, "X")){
    gameOver = true;
    setBoardEnabled(false);
    growPlant();
    showOverlay("بردی! عالی بود 🌱", "مرحله بعد", () => resetBoard());
    return;
  }
  if (isFull(board)){
    gameOver = true;
    setBoardEnabled(false);
    bottomDrawMsgEl.textContent = "مساوی شدید";
    showOverlay("دوباره امتحان کنید", "شروع مجدد", () => resetBoard());
    return;
  }

  setBoardEnabled(false);
  setTimeout(() => {
    const aiMove = aiBestMove();
    if (aiMove !== null){
      board[aiMove] = "O";
      renderBoard();
    }
    if (checkWin(board, "O")){
      gameOver = true;
      showOverlay("باختی! دوباره امتحان کنید", "دوباره امتحان کنید", () => resetBoard());
      return;
    }
    if (isFull(board)){
      gameOver = true;
      bottomDrawMsgEl.textContent = "مساوی شدید";
      showOverlay("دوباره امتحان کنید", "شروع مجدد", () => resetBoard());
      return;
    }
    setBoardEnabled(true);
  }, 220);
}

// دکمه‌های کنترلی
restartBtn.addEventListener('click', () => {
  resetBoard();
});

// اتصال به رویدادهای MindAR
(function bindMindAR(){
  pkgTarget.addEventListener('targetFound', () => {
    plantAImg.setAttribute('visible', 'true');
    boardEl.classList.remove('disabled');
  });
  pkgTarget.addEventListener('targetLost', () => {
    plantAImg.setAttribute('visible', 'false');
  });
})();

// تضمین مربع بودن در همه مرورگرها
function forceSquareCells(){
  const cells = boardEl.querySelectorAll('.cell');
  if (!cells.length) return;
  cells.forEach(cell => {
    const w = cell.offsetWidth;
    cell.style.height = w + 'px';
  });
}

// واکنش به تغییر اندازه
window.addEventListener('resize', () => {
  forceSquareCells();
});

// مقداردهی اولیه
renderBoard();
setBoardEnabled(true);
hideOverlay();
