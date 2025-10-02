// 游戏配置
const config = {
    gridSize: 50,
    cellSize: 10, // 减小单元格尺寸以适应更大的网格
    initialSnakeLength: 3,
    baseSpeed: 500, // 基础移速（毫秒/格）对应0.5秒
    speed: 500, // 移动间隔，毫秒
    winScore: 10,
    obstacleCount: 25
};

// 方向常量
const Direction = {
    UP: 'UP',
    DOWN: 'DOWN',
    LEFT: 'LEFT',
    RIGHT: 'RIGHT'
};

// 游戏状态
let gameState = {
    snake: [], // 蛇身体的坐标数组，第一个元素是头部
    foods: [], // 食物的坐标数组，可以有0-5个食物
    obstacles: [], // 障碍物坐标数组
    direction: Direction.RIGHT, // 初始方向
    nextDirection: Direction.RIGHT, // 下一步的方向
    score: 0,
    gameOver: false,
    gameWon: false,
    gameInterval: null,
    holdSameDirection: false,
    heldKey: null,
    growPending: 0,
    holdA: false
};

// DOM 元素
const gameBoard = document.getElementById('game-board');
const scoreElement = document.getElementById('score');
const gameOverElement = document.getElementById('game-over');
const restartButton = document.getElementById('restart-btn');

// 初始化游戏
function initGame() {
    // 创建游戏网格
    createGameBoard();
    
    // 初始化蛇
    initSnake();
    
    // 生成障碍物
    generateObstacles();
    
    // 生成第一个食物
    generateFood();
    
    // 更新分数显示
    updateScore();
    
    // 开始游戏循环
    startGameLoop();
    
    // 添加键盘事件监听
    addKeyboardListeners();
    
    // 添加重新开始按钮事件
    restartButton.addEventListener('click', restartGame);
    
    // 新增：添加按钮方向控制
    addButtonControls();
}

// 创建游戏网格
function createGameBoard() {
    gameBoard.innerHTML = '';
    gameBoard.style.gridTemplateColumns = `repeat(${config.gridSize}, ${config.cellSize}px)`;
    gameBoard.style.gridTemplateRows = `repeat(${config.gridSize}, ${config.cellSize}px)`;
    
    // 创建网格单元格
    for (let i = 0; i < config.gridSize * config.gridSize; i++) {
        const cell = document.createElement('div');
        cell.style.width = `${config.cellSize}px`;
        cell.style.height = `${config.cellSize}px`;
        cell.classList.add('grid-cell'); // 添加格子样式类
        gameBoard.appendChild(cell);
    }
}

// 初始化蛇
function initSnake() {
    gameState.snake = [];
    
    // 创建初始蛇身
    const startX = Math.floor(config.gridSize / 2);
    const startY = Math.floor(config.gridSize / 2);
    
    for (let i = 0; i < config.initialSnakeLength; i++) {
        gameState.snake.push({ x: startX - i, y: startY });
    }
    
    // 绘制蛇
    drawSnake();
}

// 绘制蛇
function drawSnake() {
    // 清除之前的蛇
    const cells = gameBoard.children;
    for (let i = 0; i < cells.length; i++) {
        cells[i].classList.remove('snake');
    }
    
    // 绘制新的蛇
    gameState.snake.forEach(segment => {
        const index = segment.y * config.gridSize + segment.x;
        if (index >= 0 && index < cells.length) {
            cells[index].classList.add('snake');
        }
    });
}

// 生成食物
function generateFood() {
    // 清空现有食物
    gameState.foods = [];
    
    // 固定生成5个食物
    const foodCount = 5; // 固定5个食物
    
    // 生成指定数量的食物
    for (let i = 0; i < foodCount; i++) {
        generateSingleFood();
    }
}

// 生成单个食物
function generateSingleFood() {
    let foodPosition;
    let isValidPosition;
    
    // 循环直到找到一个不与蛇身和其他食物重叠的位置
    do {
        isValidPosition = true;
        foodPosition = {
            x: Math.floor(Math.random() * config.gridSize),
            y: Math.floor(Math.random() * config.gridSize)
        };
        
        // 检查是否与蛇身重叠
        for (const segment of gameState.snake) {
            if (segment.x === foodPosition.x && segment.y === foodPosition.y) {
                isValidPosition = false;
                break;
            }
        }
        
        // 检查是否与其他食物重叠
        if (isValidPosition) {
            for (const food of gameState.foods) {
                if (food.x === foodPosition.x && food.y === foodPosition.y) {
                    isValidPosition = false;
                    break;
                }
            }
        }
        
        // 检查是否与障碍物重叠
        if (isValidPosition) {
            for (const obs of gameState.obstacles) {
                if (obs.x === foodPosition.x && obs.y === foodPosition.y) {
                    isValidPosition = false;
                    break;
                }
            }
        }
    } while (!isValidPosition);
    
    gameState.foods.push(foodPosition);
    drawFood();
}

// 绘制食物
function drawFood() {
    const cells = gameBoard.children;
    
    // 清除之前的所有食物
    for (let i = 0; i < cells.length; i++) {
        cells[i].classList.remove('food');
    }
    
    // 绘制所有食物
    for (const food of gameState.foods) {
        const index = food.y * config.gridSize + food.x;
        cells[index].classList.add('food');
    }
}

// 移动蛇
function moveSnake() {
    if (gameState.gameOver || gameState.gameWon) return;
    
    // 更新方向
    gameState.direction = gameState.nextDirection;

    // 若方向发生变化，依据当前按住的键同步是否启用按住减速逻辑
    if (gameState.heldKey) {
        const heldDir = keyToDirection(gameState.heldKey);
        const shouldHold = heldDir === gameState.direction;
        if (shouldHold !== gameState.holdSameDirection) {
            gameState.holdSameDirection = shouldHold;
            applyDynamicSpeed();
        }
    }
    
    // 获取蛇头
    const head = { ...gameState.snake[0] };
    
    // 根据方向移动蛇头
    switch (gameState.direction) {
        case Direction.UP:
            head.y -= 1;
            break;
        case Direction.DOWN:
            head.y += 1;
            break;
        case Direction.LEFT:
            head.x -= 1;
            break;
        case Direction.RIGHT:
            head.x += 1;
            break;
    }
    
    // 检查碰撞
    if (checkCollision(head)) {
        endGame(false);
        return;
    }
    
    // 将新头部添加到蛇身体前面
    gameState.snake.unshift(head);
    
    // 检查是否吃到食物
    let foodEaten = false;
    let foodIndex = -1;
    
    for (let i = 0; i < gameState.foods.length; i++) {
        const food = gameState.foods[i];
        if (head.x === food.x && head.y === food.y) {
            // 吃到食物，增加分数
            gameState.score += 1;
            updateScore();
            applyDynamicSpeed();
            
            // 记录吃到的食物索引
            foodEaten = true;
            foodIndex = i;
            break;
        }
    }
    
    if (foodEaten) {
        // 增长两格
        gameState.growPending = (gameState.growPending || 0) + 2;

        // 移除被吃掉的食物
        gameState.foods.splice(foodIndex, 1);
        
        // 检查是否获胜
        if (gameState.score >= config.winScore) {
            endGame(true);
            return;
        }
        
        // 立即生成一个新的食物替代被吃掉的食物，保持5个食物
        generateSingleFood();
    }
    
    // 根据增长计数决定是否移除尾部
    if (gameState.growPending > 0) {
        gameState.growPending -= 1;
    } else {
        gameState.snake.pop();
    }
    
    // 重新绘制蛇
    drawSnake();
}

// 检查碰撞
function checkCollision(head) {
    // 检查是否撞墙
    if (head.x < 0 || head.x >= config.gridSize || head.y < 0 || head.y >= config.gridSize) {
        return true;
    }
    
    // 检查是否撞到自己
    for (let i = 0; i < gameState.snake.length; i++) {
        if (gameState.snake[i].x === head.x && gameState.snake[i].y === head.y) {
            return true;
        }
    }

    // 检查是否撞到障碍物
    for (let i = 0; i < gameState.obstacles.length; i++) {
        if (gameState.obstacles[i].x === head.x && gameState.obstacles[i].y === head.y) {
            return true;
        }
    }
    
    return false;
}

// 更新分数显示
function updateScore() {
    scoreElement.textContent = gameState.score;
}

// 固定移速为基础速度（永久0.5秒一格），不随分数或按键变化
function applyDynamicSpeed() {
    // 开局速度为0.5秒/格，且每加两分加快0.1秒（减少100ms）
    // 按住 A 键临时增加 0.1 秒（+100ms）移速
    const scoreMs = Math.floor(gameState.score / 2) * 100;
    const holdAms = gameState.holdA ? 100 : 0;
    const newSpeed = Math.max(100, config.baseSpeed - scoreMs + holdAms);
    if (newSpeed !== config.speed) {
        config.speed = newSpeed;
        if (gameState.gameInterval) {
            clearInterval(gameState.gameInterval);
        }
        gameState.gameInterval = setInterval(moveSnake, config.speed);
    }
}

// 开始游戏循环
function startGameLoop() {
    if (gameState.gameInterval) {
        clearInterval(gameState.gameInterval);
    }
    gameState.gameInterval = setInterval(moveSnake, config.speed);
}

// 生成障碍物
function generateObstacles() {
    gameState.obstacles = [];
    const count = config.obstacleCount;
    for (let i = 0; i < count; i++) {
        let pos;
        let valid;
        do {
            valid = true;
            pos = {
                x: Math.floor(Math.random() * config.gridSize),
                y: Math.floor(Math.random() * config.gridSize)
            };
            // 不与蛇重叠
            for (const seg of gameState.snake) {
                if (seg.x === pos.x && seg.y === pos.y) { valid = false; break; }
            }
            // 不与现有障碍重叠
            if (valid) {
                for (const ob of gameState.obstacles) {
                    if (ob.x === pos.x && ob.y === pos.y) { valid = false; break; }
                }
            }
        } while (!valid);
        gameState.obstacles.push(pos);
    }
    drawObstacles();
}

// 绘制障碍物（紫色）
function drawObstacles() {
    const cells = gameBoard.children;
    // 先清除旧的障碍物样式
    for (let i = 0; i < cells.length; i++) {
        cells[i].classList.remove('obstacle');
    }
    for (const ob of gameState.obstacles) {
        const idx = ob.y * config.gridSize + ob.x;
        if (idx >= 0 && idx < cells.length) {
            cells[idx].classList.add('obstacle');
        }
    }
}

// 键名映射到方向
function keyToDirection(key) {
    switch (key) {
        case 'ArrowUp': return Direction.UP;
        case 'ArrowDown': return Direction.DOWN;
        case 'ArrowLeft': return Direction.LEFT;
        case 'ArrowRight': return Direction.RIGHT;
        default: return null;
    }
}

// 添加键盘事件监听
function addKeyboardListeners() {
    document.addEventListener('keydown', (event) => {
        switch (event.key) {
            case 'ArrowUp':
                if (gameState.direction !== Direction.DOWN) {
                    gameState.nextDirection = Direction.UP;
                }
                break;
            case 'ArrowDown':
                if (gameState.direction !== Direction.UP) {
                    gameState.nextDirection = Direction.DOWN;
                }
                break;
            case 'ArrowLeft':
                if (gameState.direction !== Direction.RIGHT) {
                    gameState.nextDirection = Direction.LEFT;
                }
                break;
            case 'ArrowRight':
                if (gameState.direction !== Direction.LEFT) {
                    gameState.nextDirection = Direction.RIGHT;
                }
                break;
        }

        // 按住与当前前进方向相同的按键时，增加0.2秒移速（更慢）
        const pressedDir = keyToDirection(event.key);
        if (pressedDir && pressedDir === gameState.direction) {
            gameState.heldKey = event.key;
            gameState.holdSameDirection = true;
            applyDynamicSpeed();
        }

        // 按住 A 键，临时增加 0.1 秒移速（更慢）
        if (event.key === 'a' || event.key === 'A') {
            if (!gameState.holdA) {
                gameState.holdA = true;
                applyDynamicSpeed();
            }
        }
    });

    document.addEventListener('keyup', (event) => {
        // 松开之前按住的按键时，移除额外的0.2秒移速
        if (gameState.heldKey && event.key === gameState.heldKey) {
            gameState.heldKey = null;
            gameState.holdSameDirection = false;
            applyDynamicSpeed();
        }

        // 松开 A 键，移除临时的 0.1 秒移速
        if (event.key === 'a' || event.key === 'A') {
            if (gameState.holdA) {
                gameState.holdA = false;
                applyDynamicSpeed();
            }
        }
    });
}

// 结束游戏
function endGame(isWin) {
    clearInterval(gameState.gameInterval);
    
    if (isWin) {
        gameState.gameWon = true;
        gameOverElement.querySelector('h2').textContent = '恭喜你赢了！';
    } else {
        gameState.gameOver = true;
        gameOverElement.querySelector('h2').textContent = '游戏失败';
    }
    
    gameOverElement.style.display = 'block';
}

// 重新开始游戏
function restartGame() {
    // 重启时将速度重置为基础速度（0.5秒一格），并清除旧的计时器
    if (gameState.gameInterval) {
        clearInterval(gameState.gameInterval);
    }
    config.speed = config.baseSpeed;
    gameState = {
        snake: [],
        foods: [],
        obstacles: [],
        direction: Direction.RIGHT,
        nextDirection: Direction.RIGHT,
        score: 0,
        gameOver: false,
        gameWon: false,
        gameInterval: null,
        holdSameDirection: false,
        heldKey: null,
        growPending: 0,
        holdA: false
    };
    
    gameOverElement.style.display = 'none';
    
    initGame();
}

// 初始化游戏
window.onload = initGame;

// 新增：按钮方向控制方法
 function attemptSetDirection(dir) {
     switch (dir) {
         case Direction.UP:
             if (gameState.direction !== Direction.DOWN) gameState.nextDirection = Direction.UP;
             break;
         case Direction.DOWN:
             if (gameState.direction !== Direction.UP) gameState.nextDirection = Direction.DOWN;
             break;
         case Direction.LEFT:
             if (gameState.direction !== Direction.RIGHT) gameState.nextDirection = Direction.LEFT;
             break;
         case Direction.RIGHT:
             if (gameState.direction !== Direction.LEFT) gameState.nextDirection = Direction.RIGHT;
             break;
     }
 }
 
 function addButtonControls() {
     const up = document.getElementById('btn-up');
     const down = document.getElementById('btn-down');
     const left = document.getElementById('btn-left');
     const right = document.getElementById('btn-right');
 
     if (up) up.addEventListener('click', () => attemptSetDirection(Direction.UP));
     if (down) down.addEventListener('click', () => attemptSetDirection(Direction.DOWN));
     if (left) left.addEventListener('click', () => attemptSetDirection(Direction.LEFT));
     if (right) right.addEventListener('click', () => attemptSetDirection(Direction.RIGHT));
 }