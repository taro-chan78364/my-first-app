"use strict";

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const livesElement = document.getElementById("lives");
const scoreElement = document.getElementById("score");
const overlay = document.getElementById("overlay");
const messageElement = document.getElementById("message");
const startButton = document.getElementById("start-button");

const worldWidth = 2600;
const gravity = 0.75;
const keys = { left: false, right: false };

const platforms = [
    { x: 0, y: 470, width: 700, height: 70 },
    { x: 760, y: 470, width: 500, height: 70 },
    { x: 1320, y: 470, width: 470, height: 70 },
    { x: 1850, y: 470, width: 750, height: 70 },
    { x: 420, y: 350, width: 180, height: 24 },
    { x: 930, y: 330, width: 200, height: 24 },
    { x: 1500, y: 350, width: 180, height: 24 },
];

const coins = [
    { x: 480, y: 300, collected: false },
    { x: 540, y: 300, collected: false },
    { x: 990, y: 280, collected: false },
    { x: 1050, y: 280, collected: false },
    { x: 1560, y: 300, collected: false },
    { x: 1620, y: 300, collected: false },
];

const enemies = [
    { x: 820, y: 430, width: 40, height: 40, startX: 820, endX: 1180, speed: 1.2, direction: 1 },
    { x: 1380, y: 430, width: 40, height: 40, startX: 1380, endX: 1690, speed: 1.4, direction: 1 },
];

const player = {
    x: 80,
    y: 400,
    width: 42,
    height: 54,
    velocityX: 0,
    velocityY: 0,
    speed: 5,
    jumpPower: 14,
    grounded: false,
};

let cameraX = 0;
let lives = 3;
let score = 0;
let gameState = "ready";

function resetPlayer() {
    player.x = 80;
    player.y = 400;
    player.velocityX = 0;
    player.velocityY = 0;
}

function resetGame() {
    lives = 3;
    score = 0;
    cameraX = 0;
    resetPlayer();
    coins.forEach((coin) => {
        coin.collected = false;
    });
    enemies.forEach((enemy, index) => {
        enemy.x = index === 0 ? 820 : 1380;
        enemy.direction = 1;
    });
    updateStatus();
}

function updateStatus() {
    livesElement.textContent = lives;
    scoreElement.textContent = score;
}

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function jump() {
    if (gameState === "playing" && player.grounded) {
        player.velocityY = -player.jumpPower;
        player.grounded = false;
    }
}

function loseLife() {
    lives -= 1;
    updateStatus();

    if (lives <= 0) {
        gameState = "gameover";
        messageElement.textContent = "ゲームオーバー";
        startButton.textContent = "もう一度";
        overlay.classList.remove("hidden");
        return;
    }

    resetPlayer();
}

function update() {
    if (gameState !== "playing") {
        return;
    }

    if (keys.left) {
        player.velocityX = -player.speed;
    } else if (keys.right) {
        player.velocityX = player.speed;
    } else {
        player.velocityX = 0;
    }

    player.velocityY += gravity;
    player.x += player.velocityX;
    player.y += player.velocityY;
    player.grounded = false;

    player.x = Math.max(0, Math.min(worldWidth - player.width, player.x));

    for (const platform of platforms) {
        if (!rectsOverlap(player, platform)) {
            continue;
        }

        const previousBottom = player.y + player.height - player.velocityY;
        if (player.velocityY >= 0 && previousBottom <= platform.y) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.grounded = true;
        } else if (player.velocityY < 0) {
            player.y = platform.y + platform.height;
            player.velocityY = 0;
        }
    }

    if (player.y > canvas.height + 100) {
        loseLife();
    }

    for (const enemy of enemies) {
        enemy.x += enemy.speed * enemy.direction;
        if (enemy.x <= enemy.startX || enemy.x + enemy.width >= enemy.endX) {
            enemy.direction *= -1;
        }

        if (rectsOverlap(player, enemy)) {
            loseLife();
            break;
        }
    }

    for (const coin of coins) {
        if (!coin.collected && rectsOverlap(player, { x: coin.x, y: coin.y, width: 24, height: 24 })) {
            coin.collected = true;
            score += 100;
            updateStatus();
        }
    }

    if (player.x >= worldWidth - 90) {
        gameState = "clear";
        messageElement.textContent = "ゴール！";
        startButton.textContent = "もう一度";
        overlay.classList.remove("hidden");
    }

    const targetCameraX = player.x - canvas.width * 0.4;
    cameraX += (targetCameraX - cameraX) * 0.1;
    cameraX = Math.max(0, Math.min(worldWidth - canvas.width, cameraX));
}

function drawBackground() {
    context.fillStyle = "#78c8ef";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "#eefaff";
    context.beginPath();
    context.arc(170 - cameraX * 0.08, 110, 55, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#4e9f75";
    context.fillRect(0, 430, canvas.width, 110);

    context.fillStyle = "#6fbd86";
    for (let x = -100; x < canvas.width + 100; x += 160) {
        const hillX = x - (cameraX * 0.15) % 160;
        context.beginPath();
        context.moveTo(hillX, 430);
        context.lineTo(hillX + 80, 320);
        context.lineTo(hillX + 160, 430);
        context.fill();
    }
}

function drawWorld() {
    context.save();
    context.translate(-cameraX, 0);

    for (const platform of platforms) {
        context.fillStyle = "#6f4e37";
        context.fillRect(platform.x, platform.y, platform.width, platform.height);
        context.fillStyle = "#74b72e";
        context.fillRect(platform.x, platform.y, platform.width, 10);
    }

    for (const coin of coins) {
        if (coin.collected) {
            continue;
        }
        context.fillStyle = "#ffd84a";
        context.beginPath();
        context.arc(coin.x + 12, coin.y + 12, 12, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "#c58b20";
        context.lineWidth = 3;
        context.stroke();
    }

    for (const enemy of enemies) {
        context.fillStyle = "#d84a4a";
        context.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
        context.fillStyle = "#fff";
        context.fillRect(enemy.x + 8, enemy.y + 10, 8, 8);
        context.fillRect(enemy.x + 24, enemy.y + 10, 8, 8);
    }

    context.fillStyle = "#f3f3f3";
    context.fillRect(worldWidth - 90, 330, 12, 140);
    context.fillStyle = "#ef3f55";
    context.beginPath();
    context.moveTo(worldWidth - 78, 330);
    context.lineTo(worldWidth - 25, 350);
    context.lineTo(worldWidth - 78, 370);
    context.fill();

    context.fillStyle = "#2459a6";
    context.fillRect(player.x, player.y, player.width, player.height);
    context.fillStyle = "#f3c79a";
    context.fillRect(player.x + 8, player.y + 8, 26, 18);

    context.restore();
}

function draw() {
    drawBackground();
    drawWorld();
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

function setMove(direction, isPressed) {
    keys[direction] = isPressed;
}

function bindButton(buttonId, direction) {
    const button = document.getElementById(buttonId);
    button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        setMove(direction, true);
    });
    button.addEventListener("pointerup", () => setMove(direction, false));
    button.addEventListener("pointercancel", () => setMove(direction, false));
    button.addEventListener("pointerleave", () => setMove(direction, false));
}

window.addEventListener("keydown", (event) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", " ", "a", "d", "A", "D"].includes(event.key)) {
        event.preventDefault();
    }

    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        keys.left = true;
    }
    if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
        keys.right = true;
    }
    if (event.key === "ArrowUp" || event.key === " ") {
        jump();
    }
});

window.addEventListener("keyup", (event) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        keys.left = false;
    }
    if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
        keys.right = false;
    }
});

bindButton("left-button", "left");
bindButton("right-button", "right");
document.getElementById("jump-button").addEventListener("pointerdown", (event) => {
    event.preventDefault();
    jump();
});

startButton.addEventListener("click", () => {
    resetGame();
    gameState = "playing";
    overlay.classList.add("hidden");
});

updateStatus();
gameLoop();
