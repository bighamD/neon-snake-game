class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.overlay = document.getElementById('overlay');
        this.overlayTitle = document.getElementById('overlayTitle');
        this.overlaySubtitle = document.getElementById('overlaySubtitle');
        this.startBtn = document.getElementById('startBtn');
        this.currentScoreEl = document.getElementById('currentScore');
        this.highScoreEl = document.getElementById('highScore');

        this.gridSize = 20;
        this.canvasSize = this.calculateCanvasSize();
        this.canvas.width = this.canvasSize;
        this.canvas.height = this.canvasSize;

        this.snake = [];
        this.food = null;
        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.gameRunning = false;
        this.gamePaused = false;
        this.gameSpeed = 120;
        this.lastTime = 0;
        this.accumulator = 0;

        this.init();
    }

    calculateCanvasSize() {
        const maxWidth = Math.min(window.innerWidth - 40, 600);
        const maxHeight = Math.min(window.innerHeight - 280, 600);
        const size = Math.floor(Math.min(maxWidth, maxHeight) / this.gridSize) * this.gridSize;
        return Math.max(size, 200);
    }

    init() {
        this.setupEventListeners();
        this.updateHighScoreDisplay();
        this.resetGame();
        this.draw();
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        this.startBtn.addEventListener('click', () => this.startGame());

        // Touch controls
        document.getElementById('upBtn').addEventListener('click', () => this.changeDirection('up'));
        document.getElementById('downBtn').addEventListener('click', () => this.changeDirection('down'));
        document.getElementById('leftBtn').addEventListener('click', () => this.changeDirection('left'));
        document.getElementById('rightBtn').addEventListener('click', () => this.changeDirection('right'));

        // Window resize
        window.addEventListener('resize', () => this.handleResize());
    }

    handleResize() {
        this.canvasSize = this.calculateCanvasSize();
        this.canvas.width = this.canvasSize;
        this.canvas.height = this.canvasSize;
        if (!this.gameRunning) {
            this.resetGame();
            this.draw();
        }
    }

    handleKeyDown(e) {
        const key = e.key.toLowerCase();

        if ((key === ' ' || key === 'enter') && !this.gameRunning) {
            e.preventDefault();
            this.startGame();
            return;
        }

        if (key === ' ') {
            e.preventDefault();
            this.togglePause();
            return;
        }

        const directionMap = {
            'arrowup': 'up',
            'w': 'up',
            'arrowdown': 'down',
            's': 'down',
            'arrowleft': 'left',
            'a': 'left',
            'arrowright': 'right',
            'd': 'right'
        };

        if (directionMap[key]) {
            e.preventDefault();
            this.changeDirection(directionMap[key]);
        }
    }

    changeDirection(newDirection) {
        const opposites = {
            'up': 'down',
            'down': 'up',
            'left': 'right',
            'right': 'left'
        };

        if (opposites[newDirection] !== this.direction) {
            this.nextDirection = newDirection;
        }
    }

    startGame() {
        this.overlay.classList.add('hidden');
        if (!this.gameRunning) {
            this.resetGame();
            this.gameRunning = true;
            this.gamePaused = false;
            this.lastTime = performance.now();
            this.gameLoop(this.lastTime);
        }
    }

    togglePause() {
        if (this.gameRunning) {
            this.gamePaused = !this.gamePaused;
            if (!this.gamePaused) {
                this.lastTime = performance.now();
                this.gameLoop(this.lastTime);
            }
        }
    }

    resetGame() {
        const startX = Math.floor(this.canvasSize / this.gridSize / 2);
        const startY = Math.floor(this.canvasSize / this.gridSize / 2);

        this.snake = [
            { x: startX, y: startY },
            { x: startX - 1, y: startY },
            { x: startX - 2, y: startY }
        ];

        this.direction = 'right';
        this.nextDirection = 'right';
        this.score = 0;
        this.updateScoreDisplay();
        this.spawnFood();
    }

    spawnFood() {
        const gridWidth = this.canvasSize / this.gridSize;
        const gridHeight = this.canvasSize / this.gridSize;

        do {
            this.food = {
                x: Math.floor(Math.random() * gridWidth),
                y: Math.floor(Math.random() * gridHeight)
            };
        } while (this.isSnakeOnPosition(this.food.x, this.food.y));
    }

    isSnakeOnPosition(x, y) {
        return this.snake.some(segment => segment.x === x && segment.y === y);
    }

    gameLoop(currentTime) {
        if (!this.gameRunning || this.gamePaused) return;

        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        this.accumulator += deltaTime;

        while (this.accumulator >= this.gameSpeed) {
            this.update();
            this.accumulator -= this.gameSpeed;
        }

        this.draw();
        requestAnimationFrame((time) => this.gameLoop(time));
    }

    update() {
        this.direction = this.nextDirection;

        const head = { ...this.snake[0] };

        switch (this.direction) {
            case 'up':
                head.y--;
                break;
            case 'down':
                head.y++;
                break;
            case 'left':
                head.x--;
                break;
            case 'right':
                head.x++;
                break;
        }

        // Check wall collision
        const gridWidth = this.canvasSize / this.gridSize;
        const gridHeight = this.canvasSize / this.gridSize;

        if (head.x < 0 || head.x >= gridWidth || head.y < 0 || head.y >= gridHeight) {
            this.gameOver();
            return;
        }

        // Check self collision
        if (this.isSnakeOnPosition(head.x, head.y)) {
            this.gameOver();
            return;
        }

        this.snake.unshift(head);

        // Check food collision
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateScoreDisplay();
            this.spawnFood();
            this.createParticles(head.x, head.y);
        } else {
            this.snake.pop();
        }
    }

    createParticles(x, y) {
        const canvasRect = this.canvas.getBoundingClientRect();
        const centerX = x * this.gridSize + this.gridSize / 2;
        const centerY = y * this.gridSize + this.gridSize / 2;

        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = `${canvasRect.left + centerX}px`;
            particle.style.top = `${canvasRect.top + centerY}px`;

            const angle = (Math.PI * 2 * i) / 8;
            const distance = 40 + Math.random() * 20;
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;

            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);

            document.body.appendChild(particle);

            setTimeout(() => particle.remove(), 600);
        }
    }

    gameOver() {
        this.gameRunning = false;

        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
            this.updateHighScoreDisplay();
            this.overlayTitle.textContent = 'NEW HIGH SCORE!';
            this.overlayTitle.style.color = 'var(--accent-neon)';
        } else {
            this.overlayTitle.textContent = 'GAME OVER';
            this.overlayTitle.style.color = 'var(--primary-neon)';
        }

        this.overlaySubtitle.textContent = `${this.score} points • Press SPACE to restart`;
        this.startBtn.textContent = 'PLAY AGAIN';
        this.overlay.classList.remove('hidden');
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvasSize, this.canvasSize);

        // Draw grid
        this.drawGrid();

        // Draw food
        this.drawFood();

        // Draw snake
        this.drawSnake();
    }

    drawGrid() {
        this.ctx.strokeStyle = 'rgba(255, 0, 128, 0.1)';
        this.ctx.lineWidth = 1;

        for (let x = 0; x <= this.canvasSize; x += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvasSize);
            this.ctx.stroke();
        }

        for (let y = 0; y <= this.canvasSize; y += this.gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvasSize, y);
            this.ctx.stroke();
        }
    }

    drawFood() {
        const x = this.food.x * this.gridSize + this.gridSize / 2;
        const y = this.food.y * this.gridSize + this.gridSize / 2;
        const radius = this.gridSize / 2 - 2;

        // Glow effect
        const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, radius * 2);
        gradient.addColorStop(0, 'rgba(0, 255, 255, 0.8)');
        gradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius * 2, 0, Math.PI * 2);
        this.ctx.fill();

        // Food
        this.ctx.fillStyle = '#00ffff';
        this.ctx.shadowColor = '#00ffff';
        this.ctx.shadowBlur = 15;
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
    }

    drawSnake() {
        this.snake.forEach((segment, index) => {
            const x = segment.x * this.gridSize;
            const y = segment.y * this.gridSize;
            const padding = 1;

            if (index === 0) {
                // Head
                this.ctx.fillStyle = '#ff0080';
                this.ctx.shadowColor = '#ff0080';
                this.ctx.shadowBlur = 15;
            } else {
                // Body
                const alpha = 1 - (index / this.snake.length) * 0.5;
                this.ctx.fillStyle = `rgba(255, 77, 163, ${alpha})`;
                this.ctx.shadowColor = '#ff0080';
                this.ctx.shadowBlur = 8;
            }

            this.ctx.fillRect(
                x + padding,
                y + padding,
                this.gridSize - padding * 2,
                this.gridSize - padding * 2
            );
            this.ctx.shadowBlur = 0;

            // Eyes for head
            if (index === 0) {
                this.drawEyes(x, y);
            }
        });
    }

    drawEyes(x, y) {
        this.ctx.fillStyle = '#ffffff';
        const eyeSize = 3;
        const eyeOffset = 5;

        let eye1X, eye1Y, eye2X, eye2Y;

        switch (this.direction) {
            case 'up':
                eye1X = x + eyeOffset;
                eye1Y = y + eyeOffset;
                eye2X = x + this.gridSize - eyeOffset - eyeSize;
                eye2Y = y + eyeOffset;
                break;
            case 'down':
                eye1X = x + eyeOffset;
                eye1Y = y + this.gridSize - eyeOffset - eyeSize;
                eye2X = x + this.gridSize - eyeOffset - eyeSize;
                eye2Y = y + this.gridSize - eyeOffset - eyeSize;
                break;
            case 'left':
                eye1X = x + eyeOffset;
                eye1Y = y + eyeOffset;
                eye2X = x + eyeOffset;
                eye2Y = y + this.gridSize - eyeOffset - eyeSize;
                break;
            case 'right':
                eye1X = x + this.gridSize - eyeOffset - eyeSize;
                eye1Y = y + eyeOffset;
                eye2X = x + this.gridSize - eyeOffset - eyeSize;
                eye2Y = y + this.gridSize - eyeOffset - eyeSize;
                break;
        }

        this.ctx.fillRect(eye1X, eye1Y, eyeSize, eyeSize);
        this.ctx.fillRect(eye2X, eye2Y, eyeSize, eyeSize);
    }

    updateScoreDisplay() {
        this.currentScoreEl.textContent = this.score;
    }

    updateHighScoreDisplay() {
        this.highScoreEl.textContent = this.highScore;
    }

    loadHighScore() {
        return parseInt(localStorage.getItem('snakeHighScore')) || 0;
    }

    saveHighScore() {
        localStorage.setItem('snakeHighScore', this.highScore.toString());
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new SnakeGame();
});
