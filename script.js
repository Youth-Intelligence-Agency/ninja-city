const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const healthEl = document.getElementById('health');
const weaponNameEl = document.getElementById('weaponName');
const policeCountEl = document.getElementById('policeCount');
const statusTextEl = document.getElementById('statusText');
const timerEl = document.getElementById('timer');
const actionHintEl = document.getElementById('actionHint');
const movementButtons = document.querySelectorAll('[data-move]');
const coinsEl = document.getElementById('coins');
const shopDialog = document.getElementById('shopDialog');
const shopBtn = document.getElementById('shopBtn');
const closeShopBtn = document.getElementById('closeShopBtn');
const shopCoinsEl = document.getElementById('shopCoins');
const shopMessageEl = document.getElementById('shopMessage');
const shopBuyButtons = document.querySelectorAll('[data-buy]');
const shopQuantityInputs = document.querySelectorAll('[data-quantity]');
const deathScreen = document.getElementById('deathScreen');
const deathRestartBtn = document.getElementById('deathRestartBtn');
const winScreen = document.getElementById('winScreen');
const winRestartBtn = document.getElementById('winRestartBtn');
const winPoliceDefeatedEl = document.getElementById('winPoliceDefeated');
const winCoinsEl = document.getElementById('winCoins');
const winStarsEl = document.getElementById('winStars');
const winTimeEl = document.getElementById('winTime');
const finalPoliceDefeatedEl = document.getElementById('finalPoliceDefeated');
const finalCoinsEl = document.getElementById('finalCoins');
const finalStarsEl = document.getElementById('finalStars');
const finalTimeEl = document.getElementById('finalTime');
const attackButton = document.querySelector('[data-action="attack"]');
const WORLD_WIDTH = 2400;
const WORLD_HEIGHT = 1400;
const REGION_WIDTH = 1200;
const REGION_HEIGHT = 700;
const DISTRICTS = [
  [0, 0],
  [REGION_WIDTH, 0],
  [0, REGION_HEIGHT],
  [REGION_WIDTH, REGION_HEIGHT],
];
const camera = { x: 0, y: 0 };

const game = {
  running: false,
  gameOver: false,
  won: false,
  keys: {},
  buildings: [],
  police: [],
  weapons: [],
  star: { x: 0, y: 0 },
  coins: 0,
  starBonus: 0,
  smokeUntil: 0,
  policeDefeated: 0,
  starsCollected: 0,
  roundStartedAt: 0,
  fireTrail: [],
  bossSpawned: false,
  bossMusic: null,
  bossMusicTimer: null,
  attackUntil: 0,
  roundTimeLimit: 300,
  copsStunnedUntil: 0,
  coinMultiplier: 1,
};

const player = {
  x: 120,
  y: 120,
  vx: 0,
  vy: 0,
  facingX: 0.8,
  facingY: 0.6,
  radius: 16,
  speed: 5.7,
  health: 150,
  maxHealth: 150,
  damage: 50,
  attackRange: 300,
  armor: 0.15,
  dragonUpgrades: 0,
  critChance: 0,
  healOnKill: 0,
  weaponName: 'Kunai',
  hidden: false,
  inBuilding: null,
  attackCooldown: 0,
  hitFlash: 0,
};

const weaponLevels = [
  { name: 'Kunai', damage: 50 },
  { name: 'Shuriken', damage: 22 },
  { name: 'Katana', damage: 30 },
  { name: 'Ninja-Stern', damage: 42 },
];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function buildCity() {
  const districtBuildings = [
    { x: 120, y: 110, w: 150, h: 140, doorX: 195, doorY: 250 },
    { x: 330, y: 90, w: 180, h: 160, doorX: 420, doorY: 250 },
    { x: 590, y: 90, w: 170, h: 150, doorX: 675, doorY: 240 },
    { x: 835, y: 95, w: 210, h: 165, doorX: 940, doorY: 260 },
    { x: 120, y: 320, w: 220, h: 130, doorX: 230, doorY: 450 },
    { x: 430, y: 300, w: 180, h: 150, doorX: 520, doorY: 450 },
    { x: 705, y: 315, w: 220, h: 150, doorX: 815, doorY: 465 },
    { x: 260, y: 520, w: 180, h: 100, doorX: 350, doorY: 620 },
    { x: 560, y: 530, w: 200, h: 105, doorX: 660, doorY: 635 },
    { x: 860, y: 520, w: 200, h: 110, doorX: 960, doorY: 630 },
  ];

  game.buildings = DISTRICTS.flatMap(([offsetX, offsetY]) => districtBuildings.map((building) => ({
    ...building,
    x: building.x + offsetX,
    y: building.y + offsetY,
    doorX: building.doorX + offsetX,
    doorY: building.doorY + offsetY,
  })));

  const districtWeapons = [
    { x: 290, y: 190, name: 'Shuriken', damage: 22 },
    { x: 930, y: 315, name: 'Katana', damage: 30 },
    { x: 620, y: 570, name: 'Ninja-Stern', damage: 42 },
  ];
  game.weapons = DISTRICTS.flatMap(([offsetX, offsetY]) => districtWeapons.map((weapon) => ({
    ...weapon,
    x: weapon.x + offsetX,
    y: weapon.y + offsetY,
  })));

  game.star.x = 70;
  game.star.y = 410;
}

function isBlockedAt(x, y, radius = 0) {
  for (const building of game.buildings) {
    const insideX = x + radius > building.x && x - radius < building.x + building.w;
    const insideY = y + radius > building.y && y - radius < building.y + building.h;
    if (insideX && insideY) {
      return true;
    }
  }
  return false;
}

function getRandomPatrolPoint(originX = 0, originY = 0) {
  const offsetX = Math.floor(originX / REGION_WIDTH) * REGION_WIDTH;
  const offsetY = Math.floor(originY / REGION_HEIGHT) * REGION_HEIGHT;
  const points = [
    { x: 90, y: 140 },
    { x: 260, y: 40 },
    { x: 470, y: 80 },
    { x: 780, y: 120 },
    { x: 1080, y: 220 },
    { x: 980, y: 520 },
    { x: 700, y: 620 },
    { x: 430, y: 620 },
    { x: 150, y: 500 },
    { x: 200, y: 330 },
    { x: 600, y: 340 },
    { x: 1040, y: 120 },
  ].map((point) => ({ x: point.x + offsetX, y: point.y + offsetY }))
    .filter((point) => !isBlockedAt(point.x, point.y, 16));
  return points[Math.floor(Math.random() * points.length)] || { x: offsetX + 60, y: offsetY + 240 };
}

function spawnPolice(amount = 16) {
  const districtStartPoints = [
    { x: 110, y: 270 },
    { x: 300, y: 35 },
    { x: 760, y: 30 },
    { x: 1030, y: 240 },
    { x: 340, y: 610 },
    { x: 915, y: 560 },
    { x: 550, y: 220 },
    { x: 50, y: 300 },
    { x: 1090, y: 130 },
    { x: 470, y: 640 },
  ];
  const startPoints = districtStartPoints.flatMap((point) => DISTRICTS.map(([offsetX, offsetY]) => ({
    x: point.x + offsetX,
    y: point.y + offsetY,
  }))).filter((point) => Math.hypot(point.x - 60, point.y - 60) >= 600);

  game.police = startPoints.slice(0, amount).map((p, index) => {
    const spawn = { x: p.x + Math.random() * 18, y: p.y + Math.random() * 18 };
    const health = 90;
    return {
      x: spawn.x,
      y: spawn.y,
      baseX: spawn.x,
      baseY: spawn.y,
      radius: 14,
      speed: 1.15 + index * 0.035,
      patrolAngle: Math.random() * Math.PI * 2,
      mode: 'patrol',
      phase: Math.random() * Math.PI,
      alert: false,
      health,
      maxHealth: health,
      bounty: 100,
      name: 'Polizist',
      patrolTarget: getRandomPatrolPoint(spawn.x, spawn.y),
      lastSeenAt: 0,
      searchTarget: { x: spawn.x, y: spawn.y },
    };
  });
}

function startGame() {
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  deathScreen.classList.add('hidden');
  winScreen.classList.add('hidden');
  game.running = true;
  game.gameOver = false;
  game.won = false;
  game.coins = 0;
  game.starBonus = 0;
  game.smokeUntil = 0;
  game.copsStunnedUntil = 0;
  game.coinMultiplier = 1;
  game.policeDefeated = 0;
  game.bossSpawned = false;
  stopBossMusic();
  game.starsCollected = 0;
  game.roundStartedAt = Date.now();

  player.x = 60;
  player.y = 60;
  player.facingX = 0.8;
  player.facingY = 0.6;
  player.health = 150;
  player.maxHealth = 150;
  player.hidden = false;
  player.inBuilding = null;
  player.weaponName = 'Kunai';
  player.damage = 50;
  player.attackRange = 300;
  player.armor = 0.15;
  player.dragonUpgrades = 0;
  player.critChance = 0;
  player.healOnKill = 0;
  player.attackCooldown = 0;
  player.hitFlash = 0;
  player.vx = 0;
  player.vy = 0;
  game.fireTrail.length = 0;
  camera.x = 0;
  camera.y = 0;

  buildCity();
  spawnPolice(16);
  updateHud();
  canvas.focus();
}

function stopBossMusic() {
  if (game.bossMusicTimer) {
    clearInterval(game.bossMusicTimer);
    game.bossMusicTimer = null;
  }
  if (game.bossMusic) {
    try {
      game.bossMusic.close();
    } catch (_) {}
    game.bossMusic = null;
  }
}

function startBossMusic() {
  stopBossMusic();

  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  const audio = new AudioContext();
  game.bossMusic = audio;
  const master = audio.createGain();
  master.gain.value = 0.16;
  master.connect(audio.destination);

  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.Q.value = 7;
  filter.connect(master);

  const bassNotes = [55, 55, 55, 65.41, 73.42, 65.41, 49, 49, 55, 55, 55, 65.41, 82.41, 73.42, 65.41, 49];
  const leadNotes = [220, 261.63, 246.94, 220, 196, 220, 246.94, 261.63, 220, 196, 174.61, 196, 220, 246.94, 220, 196];
  let step = 0;

  const makeOscillator = (frequency, type, volume, duration, destination = filter) => {
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  };

  const playBeat = () => {
    const beat = step % 16;
    const now = audio.currentTime;

    makeOscillator(bassNotes[beat], 'sawtooth', beat % 4 === 0 ? 0.28 : 0.19, 0.18);

    if (beat % 4 === 0) {
      makeOscillator(72, 'triangle', 0.5, 0.12, master);
    }

    if (beat % 4 === 2) {
      makeOscillator(180, 'square', 0.09, 0.055, master);
    }

    if (beat % 2 === 1) {
      makeOscillator(leadNotes[beat], 'square', 0.075, 0.11, master);
    }

    if (beat === 12) {
      makeOscillator(110, 'sawtooth', 0.13, 0.35);
      makeOscillator(146.83, 'sawtooth', 0.11, 0.35);
    }

    step += 1;
  };

  if (audio.state === 'suspended') audio.resume();
  playBeat();
  game.bossMusicTimer = setInterval(playBeat, 145);
}

function resetGame() {
  stopBossMusic();
  game.running = false;
  game.gameOver = false;
  game.won = false;
  deathScreen.classList.add('hidden');
  winScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  gameScreen.classList.add('hidden');
  statusTextEl.textContent = 'Mission aktiv';
  actionHintEl.textContent = 'Drücke E in der Nähe eines Gebäudes zum Verstecken';
}

function finishGame() {
  if (game.gameOver) return;
  game.gameOver = true;
  game.running = false;
  stopBossMusic();
  const elapsedSeconds = Math.floor((Date.now() - game.roundStartedAt) / 1000);
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = String(elapsedSeconds % 60).padStart(2, '0');

  finalPoliceDefeatedEl.textContent = game.policeDefeated;
  finalCoinsEl.textContent = game.coins;
  finalStarsEl.textContent = game.starsCollected;
  finalTimeEl.textContent = `${minutes}:${seconds}`;
  statusTextEl.textContent = 'Mission fehlgeschlagen';
  actionHintEl.textContent = 'Runde beendet';
  deathScreen.classList.remove('hidden');
}

function finishWin() {
  if (game.won) return;
  game.won = true;
  game.running = false;
  stopBossMusic();
  const elapsedSeconds = Math.floor((Date.now() - game.roundStartedAt) / 1000);
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = String(elapsedSeconds % 60).padStart(2, '0');

  winPoliceDefeatedEl.textContent = game.policeDefeated;
  winCoinsEl.textContent = game.coins;
  winStarsEl.textContent = game.starsCollected;
  winTimeEl.textContent = `${minutes}:${seconds}`;
  statusTextEl.textContent = 'Mission abgeschlossen';
  actionHintEl.textContent = 'Darwin besiegt';
  winScreen.classList.remove('hidden');
}

function updateTimer() {
  if (!game.running || game.gameOver || game.won) return;

  const startedAt = Number.isFinite(game.roundStartedAt) ? game.roundStartedAt : Date.now();
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  const remainingSeconds = Math.max(0, (game.roundTimeLimit || 300) - elapsedSeconds);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = String(remainingSeconds % 60).padStart(2, '0');
  timerEl.textContent = `${minutes}:${seconds}`;

  if (remainingSeconds <= 0) {
    player.health = 0;
    actionHintEl.textContent = 'Zeit abgelaufen';
    finishGame();
  }
}

function updateHud() {
  healthEl.textContent = Math.max(0, Math.ceil(player.health));
  weaponNameEl.textContent = player.weaponName;
  coinsEl.textContent = game.coins;
  shopCoinsEl.textContent = game.coins;
  policeCountEl.textContent = game.police.length;
  statusTextEl.textContent = game.won ? 'Ziel erreicht' : game.gameOver ? 'Mission fehlgeschlagen' : 'Mission aktiv';
  for (const button of shopBuyButtons) {
    const item = button.dataset.buy;
    const quantityInput = document.querySelector(`[data-quantity="${item}"]`);
    let remaining = 99;
    if (item === 'healing') remaining = Math.ceil((player.maxHealth - player.health) / 35);
    if (item === 'speed') remaining = Math.floor((7.2 - player.speed + 0.001) / 0.5);
    if (item === 'armor') remaining = Math.max(0, Math.ceil((0.6 - player.armor - 0.001) / 0.2));
    if (item === 'dragon') remaining = 3 - player.dragonUpgrades;
    if (item === 'luck') remaining = Math.floor((75 - game.starBonus) / 25);
    if (item === 'crit') remaining = Math.floor((0.5 - player.critChance + 0.001) / 0.05);
    if (item === 'vampire') remaining = player.healOnKill > 0 ? 0 : 1;
    if (item === 'coin') remaining = Math.floor((3 - game.coinMultiplier + 0.001) / 1);

    const quantityLimit = Math.max(0, Math.min(99, remaining));
    const quantity = Math.max(1, Math.floor(Number(quantityInput.value) || 1));
    quantityInput.max = String(Math.max(1, quantityLimit));
    if (quantityLimit > 0 && quantity > quantityLimit) quantityInput.value = String(quantityLimit);
    if (quantityLimit === 0) quantityInput.value = '1';

    const selectedQuantity = Math.max(1, Math.floor(Number(quantityInput.value) || 1));
    const totalCost = Number(button.dataset.cost) * selectedQuantity;
    button.textContent = selectedQuantity > 1 ? `${totalCost} Münzen kaufen` : `${totalCost} Münzen`;
    button.disabled = quantityLimit === 0 || game.coins < totalCost;
  }
}

function findNearbyBuilding() {
  const distThreshold = 32;
  for (const building of game.buildings) {
    const dx = player.x - building.doorX;
    const dy = player.y - building.doorY;
    if (Math.hypot(dx, dy) < distThreshold) {
      return building;
    }
  }
  return null;
}

function getBuildingByPoint(x, y) {
  return game.buildings.find((building) => x > building.x && x < building.x + building.w && y > building.y && y < building.y + building.h) || null;
}

function updatePlayer() {
  if (!game.running || game.gameOver || game.won) return;

  let moveX = 0;
  let moveY = 0;

  if (game.keys.ArrowUp || game.keys.w) moveY -= 1;
  if (game.keys.ArrowDown || game.keys.s) moveY += 1;
  if (game.keys.ArrowLeft || game.keys.a) moveX -= 1;
  if (game.keys.ArrowRight || game.keys.d) moveX += 1;

  if (player.inBuilding) {
    const building = player.inBuilding;
    if (moveX || moveY) {
      const len = Math.hypot(moveX, moveY) || 1;
      const targetX = (moveX / len) * player.speed;
      const targetY = (moveY / len) * player.speed;
      player.vx += (targetX - player.vx) * 0.24;
      player.vy += (targetY - player.vy) * 0.24;
      const nextX = clamp(player.x + player.vx, building.x + 15, building.x + building.w - 15);
      const nextY = clamp(player.y + player.vy, building.y + 15, building.y + building.h - 15);
      player.x = nextX;
      player.y = nextY;
    } else {
      player.vx *= 0.75;
      player.vy *= 0.75;
      player.x = clamp(player.x + player.vx, building.x + 15, building.x + building.w - 15);
      player.y = clamp(player.y + player.vy, building.y + 15, building.y + building.h - 15);
    }
    return;
  }

  if (moveX || moveY) {
    const len = Math.hypot(moveX, moveY) || 1;
    player.vx = (moveX / len) * player.speed;
    player.vy = (moveY / len) * player.speed;
    player.facingX = moveX / len;
    player.facingY = moveY / len;
  } else {
    player.vx = 0;
    player.vy = 0;
  }

  const nextX = clamp(player.x + player.vx, player.radius, WORLD_WIDTH - player.radius);
  const nextY = clamp(player.y + player.vy, player.radius, WORLD_HEIGHT - player.radius);

  if (!isBlockedAt(nextX, player.y, player.radius)) {
    player.x = nextX;
  }
  if (!isBlockedAt(player.x, nextY, player.radius)) {
    player.y = nextY;
  }

  if (Math.hypot(player.vx, player.vy) < 0.05) {
    player.vx = 0;
    player.vy = 0;
  }
}

function enterOrExitBuilding() {
  if (!game.running) return;

  if (player.inBuilding) {
    const building = player.inBuilding;
    player.inBuilding = null;
    player.hidden = false;
    player.x = building.doorX + 10;
    player.y = building.doorY + 15;
    actionHintEl.textContent = 'Du bist wieder draußen';
    return;
  }

  const nearby = findNearbyBuilding();
  if (!nearby) {
    actionHintEl.textContent = 'Kein Gebäude in der Nähe';
    return;
  }

  player.inBuilding = nearby;
  player.hidden = true;
  player.x = nearby.x + nearby.w / 2;
  player.y = nearby.y + nearby.h / 2;
  actionHintEl.textContent = 'Versteckt im Gebäude';
}

function hasLineOfSight(a, b) {
  const steps = 22;
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  const nearbyBuildings = game.buildings.filter((building) =>
    building.x <= maxX && building.x + building.w >= minX &&
    building.y <= maxY && building.y + building.h >= minY,
  );

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (nearbyBuildings.some((building) =>
      x > building.x && x < building.x + building.w &&
      y > building.y && y < building.y + building.h,
    )) {
      return false;
    }
  }
  return true;
}

function updatePolice() {
  if (!game.running || game.gameOver || game.won) return;

  if (Date.now() < game.copsStunnedUntil) {
    for (const cop of game.police) {
      cop.mode = 'patrol';
      cop.alert = false;
    }
  }

  for (const cop of game.police) {
    const dx = player.x - cop.x;
    const dy = player.y - cop.y;
    const distance = Math.hypot(dx, dy) || 1;
    const smokeActive = Date.now() < game.smokeUntil;
    const directSight = !smokeActive && distance < (cop.isBoss ? 520 : 430) && hasLineOfSight(cop, player);

    if (directSight) {
      cop.lastSeenAt = Date.now();
      cop.searchTarget = { x: player.x, y: player.y };
    }

    if ((player.hidden && player.inBuilding) || smokeActive) {
      cop.mode = 'patrol';
      cop.alert = false;
    } else if (directSight) {
      cop.mode = 'chase';
      cop.alert = true;
    } else if (cop.mode === 'chase' && Date.now() - cop.lastSeenAt > 1800) {
      cop.mode = 'search';
      cop.alert = true;
    } else if (cop.mode === 'search' && distance > 420) {
      cop.mode = 'patrol';
      cop.alert = false;
    }

    if (cop.mode === 'chase') {
      const moveX = (dx / distance) * cop.speed * (cop.isBoss ? 1 : 1);
      const moveY = (dy / distance) * cop.speed * (cop.isBoss ? 1 : 1);
      const nextX = cop.x + moveX;
      const nextY = cop.y + moveY;

      if (!isBlockedAt(nextX, cop.y, cop.radius)) {
        cop.x = nextX;
      }
      if (!isBlockedAt(cop.x, nextY, cop.radius)) {
        cop.y = nextY;
      }

      if (distance < 28) {
        const bossDamage = cop.isBoss ? 10 : 3.2;
        player.health -= bossDamage * (1 - player.armor);
        player.hitFlash = 0.5;
      }
    } else if (cop.mode === 'search') {
      const dirX = cop.searchTarget.x - cop.x;
      const dirY = cop.searchTarget.y - cop.y;
      const len = Math.hypot(dirX, dirY) || 1;
      const moveX = (dirX / len) * cop.speed * 1.15;
      const moveY = (dirY / len) * cop.speed * 1.15;
      const nextX = cop.x + moveX;
      const nextY = cop.y + moveY;

      if (!isBlockedAt(nextX, cop.y, cop.radius)) {
        cop.x = nextX;
      }
      if (!isBlockedAt(cop.x, nextY, cop.radius)) {
        cop.y = nextY;
      }

      if (len < 22) {
        cop.mode = 'patrol';
      }
    } else {
      const target = cop.patrolTarget;
      const dirX = target.x - cop.x;
      const dirY = target.y - cop.y;
      const len = Math.hypot(dirX, dirY) || 1;

      if (len < 12) {
        cop.patrolTarget = getRandomPatrolPoint(cop.x, cop.y);
      } else {
        const moveX = (dirX / len) * cop.speed;
        const moveY = (dirY / len) * cop.speed;
        const nextX = cop.x + moveX;
        const nextY = cop.y + moveY;

        if (!isBlockedAt(nextX, cop.y, cop.radius)) {
          cop.x = nextX;
        }
        if (!isBlockedAt(cop.x, nextY, cop.radius)) {
          cop.y = nextY;
        }
      }
    }
  }

  if (player.health <= 0) {
    finishGame();
  }
}

function handleAttack() {
  if (player.attackCooldown > 0 || !game.running) return;

  const nearPolice = game.police.filter((cop) => {
    const dx = cop.x - player.x;
    const dy = cop.y - player.y;
    return Math.hypot(dx, dy) < player.attackRange;
  });

  if (nearPolice.length === 0) {
    actionHintEl.textContent = 'Kein Polizist in Reichweite';
    return;
  }

  player.attackCooldown = 0.05;
  player.hitFlash = 0.18;
  game.attackUntil = Date.now() + 180;

  for (const cop of nearPolice) {
    const criticalHit = Math.random() < player.critChance;
    cop.health -= criticalHit ? player.damage * 2 : player.damage;

    if (cop.health <= 0) {
      game.police = game.police.filter((remaining) => remaining !== cop);
      game.coins += cop.bounty * game.coinMultiplier;
      game.policeDefeated += 1;
      player.health = Math.min(player.maxHealth, player.health + player.healOnKill);
      actionHintEl.textContent = cop.isBoss
        ? 'Darwin ausgeschaltet: +500 Münzen'
        : 'Polizist ausgeschaltet: +100 Münzen';
      if (cop.isBoss) {
        finishWin();
      }
    } else {
      actionHintEl.textContent = criticalHit ? 'Kritischer Treffer!' : 'Treffer!';
    }
  }

  if (game.police.length === 0 && !game.bossSpawned) {
    const bossSpawnPoints = [
      { x: 2250, y: 1280 },
      { x: 2250, y: 120 },
      { x: 130, y: 1280 },
      { x: 2250, y: 700 },
    ].filter((point) => !isBlockedAt(point.x, point.y, 22) &&
      Math.hypot(point.x - player.x, point.y - player.y) > 600);
    const bossSpawn = bossSpawnPoints[Math.floor(Math.random() * bossSpawnPoints.length)] ||
      { x: 2250, y: 1280 };

    game.police.push({
      x: bossSpawn.x,
      y: bossSpawn.y,
      baseX: bossSpawn.x,
      baseY: bossSpawn.y,
      radius: 24,
      speed: 0.8,
      patrolAngle: 0,
      mode: 'patrol',
      phase: 0,
      alert: true,
      health: 100,
      maxHealth: 100,
      bounty: 500,
      name: 'Darwin',
      isBoss: true,
      patrolTarget: getRandomPatrolPoint(bossSpawn.x, bossSpawn.y),
      lastSeenAt: 0,
      searchTarget: { x: bossSpawn.x, y: bossSpawn.y },
    });
    game.bossSpawned = true;
    startBossMusic();
    actionHintEl.textContent = 'Alle Polizisten besiegt - Darwin erscheint!';
  }

  updateHud();
}

function collectWeapon() {
  for (let i = game.weapons.length - 1; i >= 0; i--) {
    const weapon = game.weapons[i];
    const dx = weapon.x - player.x;
    const dy = weapon.y - player.y;
    if (Math.hypot(dx, dy) < 20) {
      const selected = weaponLevels.find((item) => item.name === weapon.name);
      if (selected) {
        player.weaponName = selected.name;
        player.damage = selected.damage;
      }
      game.weapons.splice(i, 1);
      actionHintEl.textContent = `Neue Waffe: ${weapon.name}!`;
    }
  }
}

function checkWinCondition() {
  const dx = game.star.x - player.x;
  const dy = game.star.y - player.y;
  if (Math.hypot(dx, dy) < 22) {
    const starReward = 100 + game.starBonus;
    game.coins += starReward;
    game.starsCollected += 1;
    const districtStarLocations = [
      { x: 820, y: 500 },
      { x: 850, y: 240 },
      { x: 80, y: 220 },
      { x: 450, y: 220 },
      { x: 800, y: 420 },
      { x: 70, y: 410 },
    ];
    const starLocations = DISTRICTS.flatMap(([offsetX, offsetY]) => districtStarLocations.map((location) => ({
      x: location.x + offsetX,
      y: location.y + offsetY,
    }))).filter((location) => !isBlockedAt(location.x, location.y, 15) && Math.hypot(location.x - player.x, location.y - player.y) > 100);
    const nextStar = starLocations[Math.floor(Math.random() * starLocations.length)];
    game.star.x = nextStar.x;
    game.star.y = nextStar.y;
    actionHintEl.textContent = `Goldenes Ninjastern gefunden: +${starReward} Münzen`;
    updateHud();
    shopMessageEl.textContent = `Stern-Belohnung erhalten: ${starReward} Münzen.`;
    if (!shopDialog.open) shopDialog.showModal();
  }
}

function getCameraCoordinates(x, y) {
  const relativeX = x - player.x;
  const relativeY = y - player.y;
  return {
    depth: relativeX * player.facingX + relativeY * player.facingY,
    side: relativeX * -player.facingY + relativeY * player.facingX,
  };
}

function projectPoint(x, y) {
  const camera = getCameraCoordinates(x, y);
  const depth = Math.max(camera.depth, 12);
  const focalLength = canvas.width * 0.72;
  const horizon = canvas.height * 0.39;
  const scale = focalLength / depth;
  return {
    x: canvas.width / 2 + camera.side * scale,
    y: horizon + 24 * scale,
    scale,
    depth: camera.depth,
  };
}

function drawFirstPersonBackground() {
  const horizon = canvas.height * 0.39;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#142b42');
  sky.addColorStop(1, '#e49a66');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, horizon);

  ctx.fillStyle = '#34463f';
  ctx.fillRect(0, horizon, canvas.width, canvas.height - horizon);

  const roadNear = canvas.width * 0.44;
  ctx.fillStyle = '#30363c';
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2 - 5, horizon);
  ctx.lineTo(canvas.width / 2 + 5, horizon);
  ctx.lineTo(canvas.width / 2 + roadNear, canvas.height);
  ctx.lineTo(canvas.width / 2 - roadNear, canvas.height);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 232, 166, 0.7)';
  ctx.lineWidth = Math.max(2, canvas.width * 0.004);
  ctx.setLineDash([canvas.height * 0.045, canvas.height * 0.04]);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, horizon + 10);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(14, 25, 35, 0.5)';
  ctx.fillRect(0, horizon - 2, canvas.width, 4);
}

function drawPerspectiveBuildings() {
  const visibleBuildings = game.buildings
    .map((building) => ({ building, ...getCameraCoordinates(building.x + building.w / 2, building.y + building.h / 2) }))
    .filter((entry) => entry.depth > 18 && entry.depth < 650)
    .sort((a, b) => b.depth - a.depth);

  for (const { building } of visibleBuildings) {
    const corners = [
      [building.x, building.y],
      [building.x + building.w, building.y],
      [building.x + building.w, building.y + building.h],
      [building.x, building.y + building.h],
    ].map(([x, y]) => {
      const point = projectPoint(x, y);
      const topY = point.y - 48 * point.scale;
      return { x: point.x, y: point.y, topY, depth: point.depth };
    });

    for (let i = 0; i < corners.length; i++) {
      const first = corners[i];
      const second = corners[(i + 1) % corners.length];
      if (first.depth < 12 && second.depth < 12) continue;
      ctx.fillStyle = i % 2 === 0 ? '#714a3b' : '#8a5943';
      ctx.strokeStyle = '#332d32';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      ctx.lineTo(second.x, second.y);
      ctx.lineTo(second.x, second.topY);
      ctx.lineTo(first.x, first.topY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#a87551';
    ctx.beginPath();
    corners.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.topY);
      else ctx.lineTo(point.x, point.topY);
    });
    ctx.closePath();
    ctx.fill();

    const door = projectPoint(building.doorX, building.doorY);
    if (door.depth > 12 && door.depth < 420 && Math.abs(door.x - canvas.width / 2) < canvas.width * 0.65) {
      const doorWidth = Math.max(4, door.scale * 9);
      const doorHeight = Math.max(8, door.scale * 18);
      ctx.fillStyle = '#18202a';
      ctx.fillRect(door.x - doorWidth / 2, door.y - doorHeight, doorWidth, doorHeight);
    }
  }
}

function drawPerspectivePerson(person, isPolice = false) {
  const point = projectPoint(person.x, person.y);
  if (point.depth < 12 || point.depth > 500 || point.x < -100 || point.x > canvas.width + 100) return;

  const height = clamp(point.scale * 32, 5, canvas.height * 0.65);
  const width = height * 0.42;
  const headRadius = width * 0.31;
  const groundY = point.y;
  const bodyTop = groundY - height * 0.72;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(point.x, groundY, width * 0.7, Math.max(2, width * 0.2), 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isPolice ? '#1d4ed8' : '#111827';
  ctx.fillRect(point.x - width / 2, bodyTop, width, height * 0.55);
  ctx.fillStyle = isPolice ? '#e8c7a4' : '#111827';
  ctx.beginPath();
  ctx.arc(point.x, bodyTop - headRadius * 0.15, headRadius, 0, Math.PI * 2);
  ctx.fill();

  if (isPolice) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(point.x - width * 0.42, bodyTop + height * 0.16, width * 0.84, Math.max(2, height * 0.1));
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(point.x - headRadius, bodyTop - headRadius * 1.15, headRadius * 2, Math.max(2, headRadius * 0.45));
  } else {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(point.x - width * 0.45, bodyTop + height * 0.2, width * 0.9, Math.max(2, height * 0.12));
  }
}

function drawPerspectivePickup(item, isStar = false) {
  const point = projectPoint(item.x, item.y);
  if (point.depth < 12 || point.depth > 450 || Math.abs(point.x - canvas.width / 2) > canvas.width * 0.6) return;
  const size = clamp(point.scale * (isStar ? 7 : 4), 3, 54);
  const y = point.y - size;

  ctx.save();
  ctx.translate(point.x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = isStar ? '#facc15' : '#fca5a5';
  ctx.shadowColor = isStar ? '#facc15' : '#fb7185';
  ctx.shadowBlur = size * 1.4;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.restore();
}

function drawFirstPersonArms() {
  const bottom = canvas.height;
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.34, bottom);
  ctx.lineTo(canvas.width * 0.41, bottom - canvas.height * 0.16);
  ctx.lineTo(canvas.width * 0.47, bottom - canvas.height * 0.12);
  ctx.lineTo(canvas.width * 0.47, bottom);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(canvas.width * 0.66, bottom);
  ctx.lineTo(canvas.width * 0.59, bottom - canvas.height * 0.16);
  ctx.lineTo(canvas.width * 0.53, bottom - canvas.height * 0.12);
  ctx.lineTo(canvas.width * 0.53, bottom);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14532d';
  ctx.fillRect(canvas.width * 0.405, bottom - canvas.height * 0.17, canvas.width * 0.07, canvas.height * 0.08);
  ctx.fillRect(canvas.width * 0.525, bottom - canvas.height * 0.17, canvas.width * 0.07, canvas.height * 0.08);
}

function drawInterior() {
  const wall = ctx.createLinearGradient(0, 0, 0, canvas.height);
  wall.addColorStop(0, '#192b36');
  wall.addColorStop(1, '#604b3d');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#332a28';
  ctx.beginPath();
  ctx.moveTo(0, canvas.height * 0.68);
  ctx.lineTo(canvas.width, canvas.height * 0.68);
  ctx.lineTo(canvas.width, canvas.height);
  ctx.lineTo(0, canvas.height);
  ctx.fill();
  ctx.fillStyle = '#080d14';
  ctx.fillRect(canvas.width * 0.4, canvas.height * 0.19, canvas.width * 0.2, canvas.height * 0.5);
  ctx.fillStyle = '#d7a65b';
  ctx.fillRect(canvas.width * 0.4, canvas.height * 0.19, canvas.width * 0.2, 8);
  ctx.fillStyle = '#f5d28b';
  ctx.font = 'bold 20px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('AUSGANG  ·  E', canvas.width / 2, canvas.height * 0.78);
  ctx.textAlign = 'start';
  drawFirstPersonArms();
}

function drawHint() {
  ctx.fillStyle = 'rgba(3, 7, 18, 0.68)';
  ctx.fillRect(16, canvas.height - 48, 390, 32);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '16px Arial';
  const nearby = findNearbyBuilding();
  const hint = player.inBuilding ? 'Versteckt · E zum Aussteigen' : nearby ? 'E zum Gebäude betreten' : 'WASD / Pfeile bewegen · Leertaste angreifen';
  ctx.fillText(hint, 28, canvas.height - 27);
}

function drawOverheadView() {
  ctx.fillStyle = '#64785f';
  ctx.fillRect(camera.x, camera.y, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(207, 211, 186, 0.13)';
  const firstGridY = Math.floor((camera.y - 60) / 80) * 80 + 60;
  for (let y = firstGridY; y < camera.y + canvas.height; y += 80) {
    ctx.fillRect(camera.x, y, canvas.width, 3);
  }
  const firstGridX = Math.floor((camera.x - 120) / 120) * 120 + 120;
  for (let x = firstGridX; x < camera.x + canvas.width; x += 120) {
    ctx.fillRect(x, camera.y, 3, canvas.height);
  }

  for (const [offsetX, offsetY] of DISTRICTS) {
    ctx.fillStyle = '#555b59';
    ctx.fillRect(offsetX, offsetY + 220, REGION_WIDTH, 28);
    ctx.fillRect(offsetX, offsetY + 415, REGION_WIDTH, 28);
    ctx.fillRect(offsetX + 245, offsetY, 28, REGION_HEIGHT);
    ctx.fillRect(offsetX + 665, offsetY, 28, REGION_HEIGHT);

    ctx.strokeStyle = 'rgba(245, 225, 160, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(offsetX, offsetY + 234);
    ctx.lineTo(offsetX + REGION_WIDTH, offsetY + 234);
    ctx.moveTo(offsetX, offsetY + 429);
    ctx.lineTo(offsetX + REGION_WIDTH, offsetY + 429);
    ctx.moveTo(offsetX + 259, offsetY);
    ctx.lineTo(offsetX + 259, offsetY + REGION_HEIGHT);
    ctx.moveTo(offsetX + 679, offsetY);
    ctx.lineTo(offsetX + 679, offsetY + REGION_HEIGHT);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(25, 30, 30, 0.22)';
    for (const mark of [
      { x: 360, y: 233, w: 42, h: 2 },
      { x: 748, y: 428, w: 34, h: 2 },
      { x: 258, y: 300, w: 2, h: 32 },
      { x: 679, y: 500, w: 2, h: 38 },
    ]) {
      ctx.fillRect(offsetX + mark.x, offsetY + mark.y, mark.w, mark.h);
    }
  }

  const roofColors = ['#77796f', '#696e70', '#817b6e', '#626a68'];
  for (const [index, building] of game.buildings.entries()) {
    if (building.x + building.w < camera.x - 40 || building.x > camera.x + canvas.width + 40 ||
      building.y + building.h < camera.y - 40 || building.y > camera.y + canvas.height + 40) continue;

    ctx.fillStyle = 'rgba(7, 10, 14, 0.42)';
    ctx.fillRect(building.x + 12, building.y + 12, building.w, building.h);
    ctx.fillStyle = '#343b3c';
    ctx.fillRect(building.x, building.y, building.w, building.h);
    ctx.fillStyle = roofColors[index % roofColors.length];
    ctx.fillRect(building.x + 8, building.y + 8, building.w - 16, building.h - 16);
    ctx.strokeStyle = 'rgba(222, 220, 202, 0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(building.x + 9, building.y + 9, building.w - 18, building.h - 18);

    const unitX = building.x + building.w * 0.58;
    const unitY = building.y + building.h * 0.24;
    ctx.fillStyle = 'rgba(15, 19, 20, 0.35)';
    ctx.fillRect(unitX + 3, unitY + 4, 34, 26);
    ctx.fillStyle = '#454d4e';
    ctx.fillRect(unitX, unitY, 34, 26);
    ctx.strokeStyle = 'rgba(205, 211, 199, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(unitX + 2, unitY + 2, 30, 22);
    ctx.strokeStyle = 'rgba(20, 25, 26, 0.8)';
    for (let ventY = unitY + 7; ventY < unitY + 21; ventY += 5) {
      ctx.beginPath();
      ctx.moveTo(unitX + 7, ventY);
      ctx.lineTo(unitX + 27, ventY);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(37, 45, 45, 0.8)';
    ctx.fillRect(building.x + building.w * 0.18, building.y + building.h * 0.62, 24, 18);
    ctx.fillStyle = 'rgba(170, 177, 161, 0.58)';
    ctx.fillRect(building.x + building.w * 0.18 + 3, building.y + building.h * 0.62 + 3, 18, 12);

    ctx.fillStyle = '#273743';
    ctx.fillRect(building.doorX - 12, building.doorY - 4, 24, 18);
  }

  for (const weapon of game.weapons) {
    if (Math.abs(weapon.x - camera.x - canvas.width / 2) > canvas.width / 2 + 20 ||
      Math.abs(weapon.y - camera.y - canvas.height / 2) > canvas.height / 2 + 20) continue;

    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(weapon.x, weapon.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff1f2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(weapon.x - 6, weapon.y - 6);
    ctx.lineTo(weapon.x + 6, weapon.y + 6);
    ctx.moveTo(weapon.x + 6, weapon.y - 6);
    ctx.lineTo(weapon.x - 6, weapon.y + 6);
    ctx.stroke();
  }

  ctx.fillStyle = '#facc15';
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 20;
  if (game.star.x >= camera.x - 20 && game.star.x <= camera.x + canvas.width + 20 &&
      game.star.y >= camera.y - 20 && game.star.y <= camera.y + canvas.height + 20) {
    ctx.beginPath();
    ctx.arc(game.star.x, game.star.y, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  for (const cop of game.police) {
    if (Math.abs(cop.x - camera.x - canvas.width / 2) > canvas.width / 2 + 50 ||
        Math.abs(cop.y - camera.y - canvas.height / 2) > canvas.height / 2 + 50) continue;

    const healthRatio = clamp(cop.health / cop.maxHealth, 0, 1);
    const barWidth = 38;
    const barHeight = 5;
    const barX = cop.x - barWidth / 2;
    const barY = cop.y - cop.radius - 17;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
    ctx.fillRect(barX - 1, barY - 1, barWidth + 2, barHeight + 2);
    ctx.fillStyle = healthRatio > 0.55 ? '#4ade80' : healthRatio > 0.25 ? '#facc15' : '#f87171';
    ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(cop.health)} HP`, cop.x, barY - 3);

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.arc(cop.x, cop.y, cop.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cop.x - 6, cop.y - 4, 12, 8);
    ctx.fillStyle = '#dbeafe';
    ctx.fillRect(cop.x - 2, cop.y + 11, 4, 9);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px Arial';
    ctx.fillText(cop.name || 'Polizist', cop.x, barY - 18);
    if (cop.mode === 'chase') {
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cop.x, cop.y, cop.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.textAlign = 'start';

  if (!player.inBuilding) {
    for (const particle of game.fireTrail) {
      if (particle.x < camera.x - 30 || particle.x > camera.x + canvas.width + 30 ||
          particle.y < camera.y - 30 || particle.y > camera.y + canvas.height + 30) continue;

      const lifeRatio = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.globalAlpha = lifeRatio * 0.95;
      ctx.fillStyle = lifeRatio > 0.5 ? '#fde68a' : lifeRatio > 0.25 ? '#fb923c' : '#ef4444';
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * lifeRatio, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  if (!player.inBuilding) {
    if (Date.now() < game.attackUntil) {
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.attackRange * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + 12, 16, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = player.hitFlash > 0 ? '#f87171' : '#22c55e';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d1fae5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(player.x + player.facingX * 22, player.y + player.facingY * 22);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
    ctx.fillRect(camera.x, camera.y, canvas.width, canvas.height);
    const building = player.inBuilding;
    const roomX = camera.x + canvas.width / 2;
    const roomY = camera.y + canvas.height / 2;
    ctx.fillStyle = '#b9825d';
    ctx.fillRect(roomX - 180, roomY - 125, 360, 250);
    ctx.fillStyle = '#273743';
    ctx.fillRect(roomX - 164, roomY - 109, 328, 218);
    ctx.fillStyle = '#17212b';
    ctx.fillRect(roomX - 28, roomY + 62, 56, 46);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(roomX, roomY + 15, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('IM GEBÄUDE · E ZUM VERLASSEN', roomX, roomY - 78);
    ctx.textAlign = 'start';
    void building;
  }

  const visionX = player.inBuilding ? camera.x + canvas.width / 2 : player.x;
  const visionY = player.inBuilding ? camera.y + canvas.height / 2 : player.y;
  const visionRadius = player.inBuilding ? 230 : 450;
  const fog = ctx.createRadialGradient(
    visionX,
    visionY,
    visionRadius * 0.62,
    visionX,
    visionY,
    visionRadius,
  );
  fog.addColorStop(0, 'rgba(0, 0, 0, 0)');
  fog.addColorStop(0.72, 'rgba(0, 0, 0, 0.02)');
  fog.addColorStop(1, 'rgba(0, 0, 0, 0.48)');
  ctx.fillStyle = fog;
  ctx.fillRect(camera.x, camera.y, canvas.width, canvas.height);
}

function render() {
  const horizontalMargin = canvas.width * 0.32;
  const verticalMargin = canvas.height * 0.32;
  const playerScreenX = player.x - camera.x;
  const playerScreenY = player.y - camera.y;

  if (playerScreenX < horizontalMargin) {
    camera.x = clamp(player.x - horizontalMargin, 0, WORLD_WIDTH - canvas.width);
  } else if (playerScreenX > canvas.width - horizontalMargin) {
    camera.x = clamp(player.x - (canvas.width - horizontalMargin), 0, WORLD_WIDTH - canvas.width);
  }

  if (playerScreenY < verticalMargin) {
    camera.y = clamp(player.y - verticalMargin, 0, WORLD_HEIGHT - canvas.height);
  } else if (playerScreenY > canvas.height - verticalMargin) {
    camera.y = clamp(player.y - (canvas.height - verticalMargin), 0, WORLD_HEIGHT - canvas.height);
  }

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawOverheadView();
  ctx.restore();
  drawHint();
}

function gameLoop() {
  if (game.running && !shopDialog.open) {
    updatePlayer();

    for (let i = game.fireTrail.length - 1; i >= 0; i--) {
      const particle = game.fireTrail[i];
      particle.life -= 0.016;
      particle.x += particle.vx;
      particle.y += particle.vy;
      if (particle.life <= 0) game.fireTrail.splice(i, 1);
    }

    const speed = Math.hypot(player.vx, player.vy);
    if (!player.inBuilding && speed > 1.2 && game.fireTrail.length < 80) {
      game.fireTrail.push({
        x: player.x - player.facingX * 14 + (Math.random() - 0.5) * 8,
        y: player.y - player.facingY * 14 + (Math.random() - 0.5) * 8,
        vx: -player.vx * 0.12 + (Math.random() - 0.5) * 0.3,
        vy: -player.vy * 0.12 + (Math.random() - 0.5) * 0.3,
        size: 7 + Math.random() * 5,
        life: 0.35 + Math.random() * 0.15,
        maxLife: 0.5,
      });
    }
    updatePolice();
    collectWeapon();
    checkWinCondition();
    updateTimer();
    updateHud();
    if (player.attackCooldown > 0) player.attackCooldown -= 0.016;
    if (player.hitFlash > 0) player.hitFlash -= 0.016;
    if (game.keys.attack) handleAttack();
  }

  render();
  requestAnimationFrame(gameLoop);
}

function normalizeKey(key) {
  return key.length === 1 ? key.toLowerCase() : key;
}

window.addEventListener('keydown', (event) => {
  if (shopDialog.open && event.key !== 'Escape') return;

  const key = normalizeKey(event.key);
  game.keys[key] = true;

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) || event.code === 'Space') {
    event.preventDefault();
  }

  if (key === 'e') {
    enterOrExitBuilding();
  }

  if (event.code === 'Space') {
    game.keys.attack = true;
    handleAttack();
  }
});

window.addEventListener('keyup', (event) => {
  const key = normalizeKey(event.key);
  game.keys[key] = false;
  if (event.code === 'Space') game.keys.attack = false;
});

window.addEventListener('blur', () => {
  game.keys = {};
});

for (const button of movementButtons) {
  const key = button.dataset.move;

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    game.keys[key] = true;
    button.setPointerCapture(event.pointerId);
    canvas.focus();
  });

  const stopMoving = () => {
    game.keys[key] = false;
  };

  button.addEventListener('pointerup', stopMoving);
  button.addEventListener('pointercancel', stopMoving);
  button.addEventListener('lostpointercapture', stopMoving);
}

attackButton.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  game.keys.attack = true;
  attackButton.setPointerCapture(event.pointerId);
  canvas.focus();
});

const stopAttacking = () => {
  game.keys.attack = false;
};

attackButton.addEventListener('pointerup', stopAttacking);
attackButton.addEventListener('pointercancel', stopAttacking);
attackButton.addEventListener('lostpointercapture', stopAttacking);

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || shopDialog.open) return;
  event.preventDefault();
  handleAttack();
});

shopBtn.addEventListener('click', () => {
  shopMessageEl.textContent = '';
  updateHud();
  shopDialog.showModal();
});

closeShopBtn.addEventListener('click', () => {
  shopDialog.close();
  canvas.focus();
});

for (const button of shopBuyButtons) {
  button.addEventListener('click', () => {
    const item = button.dataset.buy;
    const quantityInput = document.querySelector(`[data-quantity="${item}"]`);
    const quantity = Math.max(1, Math.floor(Number(quantityInput.value) || 1));
    const totalCost = Number(button.dataset.cost) * quantity;
    if (game.coins < totalCost) {
      shopMessageEl.textContent = 'Dafür hast du noch nicht genug Münzen.';
      return;
    }

    if (item === 'healing') {
      if (player.health >= player.maxHealth) {
        shopMessageEl.textContent = 'Deine Gesundheit ist bereits voll.';
        return;
      }
      player.health = Math.min(player.maxHealth, player.health + 35 * quantity);
      shopMessageEl.textContent = `${quantity} Heiltrank/Heiltränke gekauft.`;
    } else if (item === 'damage') {
      player.damage += 8 * quantity;
      shopMessageEl.textContent = `Klinge verbessert: +${8 * quantity} Angriffsschaden.`;
    } else if (item === 'speed') {
      player.speed = Math.min(7.2, player.speed + 0.5 * quantity);
      shopMessageEl.textContent = 'Schuhe gekauft: du bist schneller.';
    } else if (item === 'health') {
      player.maxHealth += 250 * quantity;
      player.health = Math.min(player.maxHealth, player.health + 250 * quantity);
      shopMessageEl.textContent = `Herz-Amulett gekauft: +${250 * quantity} maximale HP.`;
    } else if (item === 'armor') {
      player.armor = Math.min(0.6, player.armor + 0.2 * quantity);
      shopMessageEl.textContent = 'Schattenrüstung gekauft: du erleidest weniger Schaden.';
    } else if (item === 'range') {
      player.attackRange += 12 * quantity;
      shopMessageEl.textContent = `Lange Klinge gekauft: +${12 * quantity} Angriffsreichweite.`;
    } else if (item === 'smoke') {
      game.smokeUntil = Math.max(Date.now(), game.smokeUntil) + 7000 * quantity;
      for (const cop of game.police) {
        cop.mode = 'patrol';
        cop.alert = false;
      }
      shopMessageEl.textContent = `Rauchbomben gezündet: ${7 * quantity} Sekunden Ruhe.`;
    } else if (item === 'dragon') {
      player.damage += 15 * quantity;
      player.dragonUpgrades += quantity;
      shopMessageEl.textContent = `Drachenschwert verbessert (${player.dragonUpgrades}/3): +${15 * quantity} Schaden.`;
    } else if (item === 'crit') {
      player.critChance = Math.min(0.5, player.critChance + 0.05 * quantity);
      shopMessageEl.textContent = `Kritische Trefferchance erhöht: ${Math.round(player.critChance * 100)}%.`;
    } else if (item === 'vampire') {
      player.healOnKill = 10;
      shopMessageEl.textContent = 'Vampir-Klinge gekauft: besiegte Gegner geben 10 HP.';
    } else if (item === 'coin') {
      game.coinMultiplier = Math.min(3, game.coinMultiplier + quantity);
      shopMessageEl.textContent = `Münzmagnet gekauft: ${game.coinMultiplier}x Münzen pro Kill.`;
    } else if (item === 'stun') {
      game.copsStunnedUntil = Date.now() + 5000 * quantity;
      for (const cop of game.police) {
        cop.mode = 'patrol';
        cop.alert = false;
      }
      shopMessageEl.textContent = `Polizei betäubt: ${5 * quantity} Sekunden.`;
    } else if (item === 'luck') {
      game.starBonus += 25 * quantity;
      shopMessageEl.textContent = `Glücksbringer verbessert: Sterne geben jetzt ${100 + game.starBonus} Münzen.`;
    }

    game.coins -= totalCost;
    updateHud();
  });
}

for (const input of shopQuantityInputs) {
  input.addEventListener('input', updateHud);
  input.addEventListener('change', updateHud);
}

window.addEventListener('blur', () => {
  game.keys = {};
});

startBtn.addEventListener('click', startGame);
deathRestartBtn.addEventListener('click', startGame);
winRestartBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', () => {
  startGame();
});

resetGame();
requestAnimationFrame(gameLoop);
