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
const actionHintEl = document.getElementById('actionHint');

const game = {
  running: false,
  gameOver: false,
  won: false,
  keys: {},
  buildings: [],
  police: [],
  weapons: [],
  star: { x: 0, y: 0 },
};

const player = {
  x: 120,
  y: 120,
  radius: 16,
  speed: 2.8,
  health: 100,
  damage: 15,
  weaponName: 'Kunai',
  hidden: false,
  inBuilding: null,
  attackCooldown: 0,
};

const weaponLevels = [
  { name: 'Kunai', damage: 15 },
  { name: 'Shuriken', damage: 22 },
  { name: 'Katana', damage: 30 },
  { name: 'Ninja-Stern', damage: 42 },
];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function buildCity() {
  game.buildings = [
    { x: 110, y: 90, w: 120, h: 120, doorX: 170, doorY: 210 },
    { x: 280, y: 90, w: 150, h: 120, doorX: 355, doorY: 210 },
    { x: 520, y: 90, w: 130, h: 120, doorX: 585, doorY: 210 },
    { x: 700, y: 90, w: 100, h: 130, doorX: 750, doorY: 220 },
    { x: 110, y: 260, w: 180, h: 110, doorX: 200, doorY: 370 },
    { x: 360, y: 260, w: 150, h: 130, doorX: 435, doorY: 390 },
    { x: 600, y: 260, w: 190, h: 120, doorX: 695, doorY: 380 },
    { x: 230, y: 430, w: 150, h: 85, doorX: 305, doorY: 515 },
    { x: 470, y: 430, w: 160, h: 90, doorX: 550, doorY: 520 },
  ];

  game.weapons = [
    { x: 260, y: 165, name: 'Shuriken', damage: 22 },
    { x: 750, y: 255, name: 'Katana', damage: 30 },
    { x: 515, y: 470, name: 'Ninja-Stern', damage: 42 },
  ];

  game.star.x = 820;
  game.star.y = 500;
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

function getRandomPatrolPoint() {
  const points = [
    { x: 80, y: 120 },
    { x: 220, y: 30 },
    { x: 420, y: 70 },
    { x: 720, y: 120 },
    { x: 835, y: 250 },
    { x: 760, y: 470 },
    { x: 420, y: 500 },
    { x: 150, y: 470 },
    { x: 200, y: 320 },
    { x: 590, y: 330 },
  ];
  return points[Math.floor(Math.random() * points.length)];
}

function spawnPolice(amount = 7) {
  const startPoints = [
    { x: 90, y: 260 },
    { x: 250, y: 25 },
    { x: 650, y: 25 },
    { x: 850, y: 260 },
    { x: 310, y: 500 },
    { x: 770, y: 440 },
    { x: 490, y: 220 },
  ];

  game.police = startPoints.slice(0, amount).map((p, index) => ({
    x: p.x + Math.random() * 18,
    y: p.y + Math.random() * 18,
    baseX: p.x,
    baseY: p.y,
    radius: 14,
    speed: 1.1 + index * 0.08,
    patrolAngle: Math.random() * Math.PI * 2,
    mode: 'patrol',
    phase: Math.random() * Math.PI,
    alert: false,
    health: 30,
    patrolTarget: getRandomPatrolPoint(),
  }));
}

function startGame() {
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  game.running = true;
  game.gameOver = false;
  game.won = false;

  player.x = 60;
  player.y = 60;
  player.health = 100;
  player.hidden = false;
  player.inBuilding = null;
  player.weaponName = 'Kunai';
  player.damage = weaponLevels[0].damage;
  player.attackCooldown = 0;

  buildCity();
  spawnPolice(7);
  updateHud();
}

function resetGame() {
  game.running = false;
  game.gameOver = false;
  game.won = false;
  startScreen.classList.remove('hidden');
  gameScreen.classList.add('hidden');
  statusTextEl.textContent = 'Mission aktiv';
  actionHintEl.textContent = 'Drücke E in der Nähe eines Gebäudes zum Verstecken';
}

function updateHud() {
  healthEl.textContent = Math.max(0, Math.ceil(player.health));
  weaponNameEl.textContent = player.weaponName;
  policeCountEl.textContent = game.police.length;
  statusTextEl.textContent = game.won ? 'Ziel erreicht' : game.gameOver ? 'Mission fehlgeschlagen' : 'Mission aktiv';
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
      const stepX = (moveX / len) * player.speed;
      const stepY = (moveY / len) * player.speed;
      const nextX = clamp(player.x + stepX, building.x + 15, building.x + building.w - 15);
      const nextY = clamp(player.y + stepY, building.y + 15, building.y + building.h - 15);
      player.x = nextX;
      player.y = nextY;
    }
    return;
  }

  if (moveX || moveY) {
    const len = Math.hypot(moveX, moveY) || 1;
    const stepX = (moveX / len) * player.speed;
    const stepY = (moveY / len) * player.speed;

    const nextX = clamp(player.x + stepX, player.radius, canvas.width - player.radius);
    const nextY = clamp(player.y + stepY, player.radius, canvas.height - player.radius);

    if (!isBlockedAt(nextX, player.y, player.radius)) {
      player.x = nextX;
    }
    if (!isBlockedAt(player.x, nextY, player.radius)) {
      player.y = nextY;
    }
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
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const building = getBuildingByPoint(x, y);
    if (building) {
      return false;
    }
  }
  return true;
}

function updatePolice() {
  if (!game.running || game.gameOver || game.won) return;

  for (const cop of game.police) {
    const dx = player.x - cop.x;
    const dy = player.y - cop.y;
    const distance = Math.hypot(dx, dy) || 1;
    const directSight = distance < 220 && hasLineOfSight(cop, player);

    if (player.hidden && player.inBuilding) {
      cop.mode = 'patrol';
      cop.alert = false;
    } else if (directSight) {
      cop.mode = 'chase';
      cop.alert = true;
    } else if (cop.mode === 'chase' && distance > 260) {
      cop.mode = 'patrol';
      cop.alert = false;
    }

    if (cop.mode === 'chase') {
      const moveX = (dx / distance) * cop.speed * 1.6;
      const moveY = (dy / distance) * cop.speed * 1.6;
      const nextX = cop.x + moveX;
      const nextY = cop.y + moveY;

      if (!isBlockedAt(nextX, cop.y, cop.radius)) {
        cop.x = nextX;
      }
      if (!isBlockedAt(cop.x, nextY, cop.radius)) {
        cop.y = nextY;
      }

      if (distance < 28) {
        player.health -= 0.8;
      }
    } else {
      const target = cop.patrolTarget;
      const dirX = target.x - cop.x;
      const dirY = target.y - cop.y;
      const len = Math.hypot(dirX, dirY) || 1;

      if (len < 12) {
        cop.patrolTarget = getRandomPatrolPoint();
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
    game.gameOver = true;
    game.running = false;
    statusTextEl.textContent = 'Du wurdest geschnappt';
    actionHintEl.textContent = 'Starte neu und versuche es erneut';
  }
}

function handleAttack() {
  if (player.attackCooldown > 0 || !game.running) return;

  const nearPolice = game.police.find((cop) => {
    const dx = cop.x - player.x;
    const dy = cop.y - player.y;
    return Math.hypot(dx, dy) < 40;
  });

  if (!nearPolice) {
    actionHintEl.textContent = 'Kein Polizist in Reichweite';
    return;
  }

  nearPolice.health -= player.damage;
  player.attackCooldown = 0.45;

  if (nearPolice.health <= 0) {
    game.police = game.police.filter((cop) => cop !== nearPolice);
    for (const cop of game.police) {
      cop.speed *= 1.12;
    }
    actionHintEl.textContent = 'Polizist ausgeschaltet';
  } else {
    actionHintEl.textContent = 'Treffer!';
  }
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
    game.won = true;
    game.running = false;
    statusTextEl.textContent = 'Mission geschafft';
    actionHintEl.textContent = 'Du hast das goldene Ninjastern gefunden!';
  }
}

function drawBackground() {
  ctx.fillStyle = '#081a1f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#103a3a');
  sky.addColorStop(1, '#1a2d2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < canvas.width; i += 40) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(i, 0, 1, canvas.height);
  }
}

function drawStreet() {
  ctx.fillStyle = '#2f3b3d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#4b5563';
  ctx.fillRect(0, 200, canvas.width, 30);
  ctx.fillRect(0, 400, canvas.width, 30);

  ctx.fillStyle = '#d4d4d4';
  ctx.fillRect(230, 0, 8, 200);
  ctx.fillRect(230, 230, 8, 200);
  ctx.fillRect(230, 430, 8, 130);
  ctx.fillRect(650, 0, 8, 200);
  ctx.fillRect(650, 230, 8, 200);
  ctx.fillRect(650, 430, 8, 130);
}

function drawBuildings() {
  for (const building of game.buildings) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(building.x, building.y, building.w, building.h);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(building.x + 18, building.y + 18, building.w - 36, building.h - 34);
    ctx.fillStyle = '#111827';
    ctx.fillRect(building.doorX - 10, building.doorY, 20, 14);
  }
}

function drawWeapons() {
  for (const weapon of game.weapons) {
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(weapon.x, weapon.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.fillRect(weapon.x - 2, weapon.y - 12, 4, 24);
  }
}

function drawStar() {
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const outerX = game.star.x + Math.cos(((Math.PI * 2) / 5) * i - Math.PI / 2) * 18;
    const outerY = game.star.y + Math.sin(((Math.PI * 2) / 5) * i - Math.PI / 2) * 18;
    const innerX = game.star.x + Math.cos(((Math.PI * 2) / 5) * i + Math.PI / 5 - Math.PI / 2) * 8;
    const innerY = game.star.y + Math.sin(((Math.PI * 2) / 5) * i + Math.PI / 5 - Math.PI / 2) * 8;
    if (i === 0) ctx.moveTo(outerX, outerY);
    ctx.lineTo(innerX, innerY);
  }
  ctx.closePath();
  ctx.fill();
}

function drawPlayer() {
  ctx.fillStyle = player.hidden ? '#a78bfa' : '#22c55e';
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.fillRect(player.x - 4, player.y - 15, 8, 14);
}

function drawPolice() {
  for (const cop of game.police) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cop.x, cop.y, cop.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cop.x - 3, cop.y - 15, 6, 12);
  }
}

function drawHint() {
  const nearby = findNearbyBuilding();
  if (player.inBuilding) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px Arial';
    ctx.fillText('Versteckt im Gebäude – E zum Aussteigen', 22, canvas.height - 20);
    return;
  }

  if (nearby) {
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px Arial';
    ctx.fillText('E zum Verstecken', 22, canvas.height - 20);
  }
}

function render() {
  drawBackground();
  drawStreet();
  drawBuildings();
  drawWeapons();
  drawStar();
  drawPolice();
  drawPlayer();
  drawHint();
}

function gameLoop() {
  if (game.running) {
    updatePlayer();
    updatePolice();
    collectWeapon();
    checkWinCondition();
    updateHud();
    if (player.attackCooldown > 0) player.attackCooldown -= 0.016;
  }

  render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  game.keys[key] = true;

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
    event.preventDefault();
  }

  if (key === 'e') {
    enterOrExitBuilding();
  }

  if (key === ' ') {
    handleAttack();
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  game.keys[key] = false;
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', () => {
  startGame();
});

resetGame();
requestAnimationFrame(gameLoop);
