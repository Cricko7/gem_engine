class GameEngine {
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  
  // 2D КАРТА
  private readonly map: number[][] = [
    [1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,1],
    [1,0,1,0,1,0,0,1],
    [1,0,0,0,0,1,0,1],
    [1,0,1,0,0,0,0,1],
    [1,0,0,0,1,0,0,1],
    [1,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1]
  ];
  private readonly tileSize = 64;
  
  // 🔥 НОВЫЕ ПОЛЯ ДЛЯ ТЕКСТУР
  private wallTextures: CanvasRenderingContext2D[] = [];
  private textureSize = 64;

  // Игрок
  private playerX = 1.5 * 64;
  private playerY = 3.5 * 64;
  private playerAngle = 0;
  
  // 🔥 ВРАГИ
  private enemies: {
    x: number; y: number; angle: number; health: number; 
    spriteScale: number; visible: boolean; dead: boolean;
  }[] = [
    { x: 3.5 * 64, y: 2.5 * 64, angle: 0, health: 100, spriteScale: 1, visible: true, dead: false },
    { x: 6.5 * 64, y: 4.5 * 64, angle: 0, health: 100, spriteScale: 1, visible: true, dead: false },
    { x: 2.5 * 64, y: 5.5 * 64, angle: 0, health: 100, spriteScale: 1, visible: true, dead: false }
  ];

  // 🔥 СИСТЕМА ЗДОРОВЬЯ
  private playerHealth = 100;
  private maxHealth = 100;
  private damageCooldown = 0;

  // Raycaster
  private readonly fov = Math.PI / 2;  // 🔥 90° СУПЕРШИРОКИЙ ОБЗОР!
  private readonly numRays = 400;
  private readonly keys: { [key: string]: boolean } = {};

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1200;
    this.canvas.height = 800;
    this.canvas.style.border = '2px solid #fff';
    this.canvas.style.cursor = 'grab';
    
    document.body.appendChild(this.canvas);
    
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context не поддерживается!');
    }
    this.ctx = ctx;
    
    console.log('✅ Canvas инициализирован:', this.canvas.width, 'x', this.canvas.height);
    
    // 🔥 ИНИЦИАЛИЗАЦИЯ ТЕКСТУР
    this.initWallTextures();
    
    this.setupInput();
    this.gameLoop();
  }

  // 🔥 НОВЫЙ МЕТОД: Инициализация текстур
  private initWallTextures() {
    // 4 текстуры: кирпич, камень, металл, кровь
    for (let i = 0; i < 4; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = this.textureSize;
      const ctx = canvas.getContext('2d')!;
      
      switch(i) {
        // 🧱 КИРПИЧ
        case 0:
          const grad1 = ctx.createLinearGradient(0, 0, 0, 64);
          grad1.addColorStop(0, '#d2691e'); 
          grad1.addColorStop(1, '#8b4513');
          ctx.fillStyle = grad1; 
          ctx.fillRect(0, 0, 64, 64);
          
          ctx.strokeStyle = '#654321'; 
          ctx.lineWidth = 1;
          for (let y = 0; y < 64; y += 16) {
            for (let x = 0; x < 64; x += 32) {
              ctx.strokeRect(x, y, 32, 16);
              ctx.strokeRect(x + 16, y + 8, 32, 16);
            }
          }
          break;
          
        // 🪨 КАМЕНЬ  
        case 1:
          ctx.fillStyle = '#696969'; 
          ctx.fillRect(0, 0, 64, 64);
          for (let x = 0; x < 64; x += 4) {
            for (let y = 0; y < 64; y += 4) {
              ctx.fillStyle = `hsl(0,0%,${50 + Math.random()*20}%)`;
              ctx.fillRect(x, y, 4, 4);
            }
          }
          break;
          
        // 🔩 МЕТАЛЛ
        case 2:
          const grad2 = ctx.createLinearGradient(0, 0, 64, 64);
          grad2.addColorStop(0, '#c0c0c0'); 
          grad2.addColorStop(1, '#808080');
          ctx.fillStyle = grad2; 
          ctx.fillRect(0, 0, 64, 64);
          
          ctx.strokeStyle = '#a0a0a0'; 
          ctx.lineWidth = 2;
          for (let x = 0; x < 64; x += 8) {
            ctx.strokeRect(x-1, 0, 6, 64);
          }
          break;
          
        // 💀 КРОВЬ
        case 3:
          ctx.fillStyle = '#8b0000'; 
          ctx.fillRect(0, 0, 64, 64);
          ctx.fillStyle = '#a00000'; 
          for (let i = 0; i < 20; i++) {
            ctx.beginPath();
            ctx.arc(Math.random()*64, Math.random()*64, Math.random()*8, 0, Math.PI*2);
            ctx.fill();
          }
          break;
      }
      this.wallTextures.push(ctx);
    }
  }

  private setupInput() {
    document.addEventListener('keydown', (e: KeyboardEvent) => {
      this.keys[e.key.toLowerCase()] = true;
    });
    document.addEventListener('keyup', (e: KeyboardEvent) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    this.canvas.addEventListener('mousemove', (e: MouseEvent) => {
      if (document.pointerLockElement === this.canvas) {
        this.playerAngle -= e.movementX * 0.002;
      }
    });
    
    this.canvas.addEventListener('click', (e: MouseEvent) => {
      this.canvas.requestPointerLock();
    });
  }

  private isWall(x: number, y: number): boolean {
    const playerRadius = 0.3;
    
    for (let dx = -playerRadius; dx <= playerRadius; dx += playerRadius * 2) {
      for (let dy = -playerRadius; dy <= playerRadius; dy += playerRadius * 2) {
        const mapX = Math.floor((x + dx * this.tileSize) / this.tileSize);
        const mapY = Math.floor((y + dy * this.tileSize) / this.tileSize);
        
        if (mapX < 0 || mapX >= this.map[0].length || mapY < 0 || mapY >= this.map.length) {
          return true;
        }
        if (this.map[mapY][mapX] === 1) {
          return true;
        }
      }
    }
    return false;
  }

  // 🔥 ИЗМЕНЁННЫЙ castRay: возвращает wallType
  private castRay(angle: number): { distance: number, mapX: number, mapY: number, wallType: number } {
    let distance = 0;
    const stepSize = 0.02; // ✅ ОПТИМИЗАЦИЯ
    const eyeX = this.playerX / this.tileSize;
    const eyeY = this.playerY / this.tileSize;

    while (distance < 12) {
      const testX = eyeX + Math.cos(angle) * distance;
      const testY = eyeY + Math.sin(angle) * distance;
      
      const mapX = Math.floor(testX);
      const mapY = Math.floor(testY);
      
      if (this.map[mapY]?.[mapX] === 1) {
        return { 
          distance, 
          mapX, 
          mapY,
          wallType: (mapX + mapY) % 4  // 0-3 тип текстуры
        };
      }
      distance += stepSize;
    }
    return { distance: 12, mapX: 0, mapY: 0, wallType: 0 };
  }

  private render2DMap() {
    const mapSize = 240;
    const cellSize = mapSize / 8;
    
    this.ctx.fillStyle = '#222';
    this.ctx.fillRect(10, 10, mapSize, mapSize);
    
    // 🔥 ВРАГИ НА КАРТЕ
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      const ex = 10 + (enemy.x / this.tileSize) * cellSize;
      const ey = 10 + (enemy.y / this.tileSize) * cellSize;
      this.ctx.fillStyle = '#ff0000';
      this.ctx.fillRect(ex - 2, ey - 2, 4, 4);
    }

    for (let y = 0; y < this.map.length; y++) {
      for (let x = 0; x < this.map[y].length; x++) {
        if (this.map[y][x] === 1) {
          this.ctx.fillStyle = `hsl(${(x+y)*30 % 360}, 70%, 50%)`;
          this.ctx.fillRect(10 + x * cellSize, 10 + y * cellSize, cellSize - 1, cellSize - 1);
        }
      }
    }
    
    const px = 10 + (this.playerX / this.tileSize) * cellSize;
    const py = 10 + (this.playerY / this.tileSize) * cellSize;
    this.ctx.fillStyle = '#ff4444';
    this.ctx.beginPath();
    this.ctx.arc(px, py, 5, 0, Math.PI * 2);
    this.ctx.fill();
    
    this.ctx.strokeStyle = '#ffff44';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(px, py);
    this.ctx.lineTo(px + Math.cos(this.playerAngle) * 30, py + Math.sin(this.playerAngle) * 30);
    this.ctx.stroke();
  }

  // 🔥 НОВЫЙ render3D с текстурами!
  private render3D() {
    // Небо + пол (без изменений)
    const skyGradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height * 0.25);
    skyGradient.addColorStop(0, '#87CEEB');
    skyGradient.addColorStop(1, '#98D8C8');
    this.ctx.fillStyle = skyGradient;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height * 0.25);
    
    const floorGradient = this.ctx.createLinearGradient(0, this.canvas.height, 0, this.canvas.height * 0.75);
    floorGradient.addColorStop(0, '#8B4513');
    floorGradient.addColorStop(1, '#654321');
    this.ctx.fillStyle = floorGradient;
    this.ctx.fillRect(0, this.canvas.height * 0.75, this.canvas.width, this.canvas.height * 0.25);
    
    const rayAngleStep = this.fov / this.numRays;
    
    // 🔥 ОПТИМИЗАЦИЯ 1: МЕНЬШЕ ЛУЧЕЙ (240 вместо 400)
    const raysToRender = 240;
    const rayStep = this.numRays / raysToRender;
    
    for (let i = 0; i < raysToRender; i++) {
      const rayIndex = Math.floor(i * rayStep);
      const rayAngle = this.playerAngle - this.fov / 2 + rayIndex * rayAngleStep;
      const { distance, wallType } = this.castRay(rayAngle);
      
      const correctedDistance = distance * Math.cos(rayAngle - this.playerAngle);
      const wallHeight = Math.min(600, (this.canvas.height / correctedDistance) * 300);
      const wallTop = (this.canvas.height - wallHeight) / 2;
      
      // 🔥 ОПТИМИЗАЦИЯ 2: ПРЯМАЯ ЦВЕТОВАЯ ПАЛИТРА (без getImageData!)
      const textureColors = [
        [210, 105, 30],   // 🧱 Кирпич
        [105, 105, 105],  // 🪨 Камень  
        [192, 192, 192],  // 🔩 Металл
        [139, 0, 0]       // 💀 Кровь
      ];
      
      const [r, g, b] = textureColors[wallType];
      const light = Math.max(0.2, 1 - correctedDistance * 0.15);
      
      // 🔥 ОПТИМИЗАЦИЯ 3: БОЛЬШИЕ СТОЛБЦЫ (5px вместо 1px)
      const wallWidth = Math.ceil(this.canvas.width / raysToRender);
      const screenX = i * wallWidth;
      
      this.ctx.fillStyle = `rgb(${Math.floor(r * light)}, ${Math.floor(g * light)}, ${Math.floor(b * light)})`;
      this.ctx.fillRect(screenX, wallTop, wallWidth, wallHeight);
    }
  }

  private renderEnemies() {
    for (const enemy of this.enemies) {
      if (enemy.dead || !enemy.visible) continue;
      
      // Расстояние до врага
      const dx = enemy.x - this.playerX;
      const dy = enemy.y - this.playerY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < 0.5) continue; // Слишком близко
      
      // Угол до врага
      const enemyAngle = Math.atan2(dy, dx);
      const angleDiff = enemyAngle - this.playerAngle;
      
      // Нормализуем угол (-PI...PI)
      let normalizedAngle = angleDiff;
      while (normalizedAngle > Math.PI) normalizedAngle -= 2 * Math.PI;
      while (normalizedAngle < -Math.PI) normalizedAngle += 2 * Math.PI;
      
      // Враг вне поля зрения?
      if (Math.abs(normalizedAngle) > this.fov / 2) continue;
      
      // Размер спрайта (обратная пропорция расстояния)
      const spriteHeight = Math.min(800, (this.canvas.height / distance) * 200);
      const spriteWidth = spriteHeight;
      const spriteX = this.canvas.width / 2 + Math.tan(normalizedAngle) * this.canvas.width / 2;
      const spriteY = (this.canvas.height - spriteHeight) / 2;
      
      enemy.spriteScale = spriteHeight / 100; // Для анимации
      
      // 🔥 РИСУЕМ НАЦИСТА (классический вид спереди)
      this.ctx.save();
      this.ctx.translate(spriteX, spriteY + spriteHeight / 2);
      this.ctx.scale(enemy.spriteScale, enemy.spriteScale);
      
      // Тень
      this.ctx.fillStyle = 'rgba(0,0,0,0.3)';
      this.ctx.fillRect(-25, 10, 50, 60);
      
      // Тело (серо-зеленая форма)
      const light = Math.max(0.1, 1 - distance * 0.02);
      this.ctx.fillStyle = `rgba(40, 60, 40, ${light})`;
      this.ctx.fillRect(-20, 0, 40, 60);
      
      // Шлем/голова
      this.ctx.fillStyle = `rgba(60, 60, 60, ${light})`;
      this.ctx.fillRect(-15, -25, 30, 25);
      
      // Лицо (белое)
      this.ctx.fillStyle = `rgba(255, 220, 180, ${light})`;
      this.ctx.fillRect(-12, -20, 24, 15);
      
      // Глаза
      this.ctx.fillStyle = 'black';
      this.ctx.fillRect(-8, -15, 3, 3);
      this.ctx.fillRect(-2, -15, 3, 3);
      
      // Оружие (пистолет)
      this.ctx.fillStyle = `rgba(80, 80, 80, ${light})`;
      this.ctx.fillRect(15, 10, 20, 8);
      
      // Прицел врага (если близко)
      if (distance < 3) {
        this.ctx.strokeStyle = `rgba(255, 0, 0, ${light})`;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(-22, -2, 44, 40);
      }
      
      this.ctx.restore();
    }
  }

private renderGameOver() {
  // Полупрозрачный фон
  this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  
  // GAME OVER текст
  this.ctx.fillStyle = '#ff4444';
  this.ctx.font = '80px monospace';
  this.ctx.textAlign = 'center';
  this.ctx.fillText('GAME OVER', this.canvas.width / 2, this.canvas.height / 2 - 50);
  
  this.ctx.fillStyle = '#fff';
  this.ctx.font = '40px monospace';
  this.ctx.fillText('Нацисты победили!', this.canvas.width / 2, this.canvas.height / 2 + 20);
  
  this.ctx.font = '24px monospace';
  this.ctx.fillText('Нажми R для РЕСТАРТА', this.canvas.width / 2, this.canvas.height / 2 + 80);
  this.ctx.textAlign = 'left';
}



  // 🔥 ПОЛНЫЙ gameLoop С ЗДОРОВЬЕМ
  private gameLoop = () => {
  // 🔥 GAME OVER ПРОВЕРКА — ПЕРВЫМ ДЕЛОМ!
  if (this.playerHealth <= 0) {
    this.renderGameOver();
    return; // ❌ ОСТАНОВИТЬ ИГРУ
  }
  
  const moveSpeed = 4;
  const rotSpeed = 0.08;
  
  // WASD движение
  if (this.keys['w']) {
    const newX = this.playerX + Math.cos(this.playerAngle) * moveSpeed;
    const newY = this.playerY + Math.sin(this.playerAngle) * moveSpeed;
    if (!this.isWall(newX, newY)) {
      this.playerX = newX;
      this.playerY = newY;
    }
  }
  if (this.keys['s']) {
    const newX = this.playerX - Math.cos(this.playerAngle) * moveSpeed;
    const newY = this.playerY - Math.sin(this.playerAngle) * moveSpeed;
    if (!this.isWall(newX, newY)) {
      this.playerX = newX;
      this.playerY = newY;
    }
  }
  if (this.keys['a']) this.playerAngle += rotSpeed;
  if (this.keys['d']) this.playerAngle -= rotSpeed;

  // ИИ врагов + урон
  for (const enemy of this.enemies) {
    if (enemy.dead) continue;
    
    const dx = this.playerX - enemy.x;
    const dy = this.playerY - enemy.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 4) {
      enemy.angle = Math.atan2(dy, dx);
      
      if (distance < 1.5 && this.damageCooldown <= 0) {
        this.playerHealth -= 10;
        this.damageCooldown = 60;
        console.log(`💥 Урон! HP: ${this.playerHealth}`);
      }
    }
  }
  
  if (this.damageCooldown > 0) this.damageCooldown--;

  // РЕНДЕР
  this.render3D();
  this.renderEnemies();
  this.render2DMap();
  
  // UI (HP бар + инфа)
  this.ctx.fillStyle = 'white';
  this.ctx.font = '20px monospace';
  this.ctx.fillText(`X: ${this.playerX.toFixed(0)} Y: ${this.playerY.toFixed(0)}`, 10, 280);
  this.ctx.fillText(`Angle: ${(this.playerAngle * 180 / Math.PI).toFixed(0)}°`, 10, 310);
  
  // HP БАР
  const healthBarWidth = 200;
  const healthBarHeight = 20;
  const healthPercent = this.playerHealth / this.maxHealth;
  
  this.ctx.fillStyle = '#333';
  this.ctx.fillRect(10, 360, healthBarWidth, healthBarHeight);
  this.ctx.fillStyle = this.playerHealth > 50 ? '#2ecc71' : '#e74c3c';
  this.ctx.fillRect(10, 360, healthBarWidth * healthPercent, healthBarHeight);
  this.ctx.strokeStyle = '#fff';
  this.ctx.lineWidth = 2;
  this.ctx.strokeRect(10, 360, healthBarWidth, healthBarHeight);
  
  this.ctx.fillStyle = 'white';
  this.ctx.font = '16px monospace';
  this.ctx.fillText(`${this.playerHealth}/100 HP`, 10, 385);
  this.ctx.fillText('💀 R для РЕСТАРТА | WASD', 10, 340);

  requestAnimationFrame(() => this.gameLoop());
};

}

window.addEventListener('load', () => {
  console.log('🚀 Запуск Wolfenstein 3D с HP системой...');
  new GameEngine();
});
