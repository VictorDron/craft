// ===== CRAFTWORLD - MINECRAFT CLONE =====
// Jogo de construção 3D otimizado para PC e Mobile

class CraftWorld {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.world = new Map();
        this.selectedBlock = 'grass';
        this.isFlying = false;
        this.isMobile = this.detectMobile();
        this.settings = {
            mouseSensitivity: 1,
            renderDistance: 100,
            graphicsQuality: 'medium'
        };
        
        this.fps = 0;
        this.lastTime = 0;
        this.frameCount = 0;
        this.lastFpsUpdate = 0;
        
        this.init();
    }

    detectMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || 
               window.innerWidth < 768;
    }

    init() {
        this.setupScene();
        this.setupCamera();
        this.setupRenderer();
        this.setupLights();
        this.setupControls();
        this.setupWorld();
        this.setupUI();
        this.setupEventListeners();
        this.animate();
        
        setTimeout(() => {
            document.getElementById('loading-screen').style.display = 'none';
            if (this.isMobile) {
                this.showInstructions();
            }
        }, 3000);
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB);
        this.scene.fog = new THREE.Fog(0x87CEEB, 50, 200);
    }

    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.camera.position.set(0, 20, 0);
    }

    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            canvas: document.getElementById('game-canvas'),
            antialias: this.settings.graphicsQuality !== 'low',
            powerPreference: this.isMobile ? 'low-power' : 'high-performance'
        });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = this.settings.graphicsQuality !== 'low';
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.setPixelRatio(this.isMobile ? 1 : Math.min(window.devicePixelRatio, 2));
    }

    setupLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(50, 50, 25);
        directionalLight.castShadow = this.settings.graphicsQuality !== 'low';
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
    }

    setupControls() {
        this.player = {
            position: new THREE.Vector3(0, 20, 0),
            velocity: new THREE.Vector3(0, 0, 0),
            onGround: false,
            keys: {},
            pitch: 0,
            yaw: 0
        };

        if (this.isMobile) {
            this.setupMobileControls();
        } else {
            this.setupDesktopControls();
        }
    }

    setupMobileControls() {
        document.querySelector('.mobile-controls').style.display = 'block';
        this.setupVirtualJoystick();
        this.setupTouchLook();
        this.setupMobileButtons();
    }

    setupVirtualJoystick() {
        const joystick = document.getElementById('movement-joystick');
        const joystickInner = joystick.querySelector('.joystick-inner');
        let isDragging = false;
        let joystickCenter = { x: 0, y: 0 };

        joystick.addEventListener('touchstart', (e) => {
            e.preventDefault();
            isDragging = true;
            const rect = joystick.getBoundingClientRect();
            joystickCenter.x = rect.left + rect.width / 2;
            joystickCenter.y = rect.top + rect.height / 2;
        });

        document.addEventListener('touchmove', (e) => {
            if (!isDragging) return;
            e.preventDefault();
            
            const touch = e.touches[0];
            const dx = touch.clientX - joystickCenter.x;
            const dy = touch.clientY - joystickCenter.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const maxDistance = 30;
            
            if (distance <= maxDistance) {
                joystickInner.style.transform = `translate(${dx}px, ${dy}px)`;
            } else {
                const angle = Math.atan2(dy, dx);
                const limitedX = Math.cos(angle) * maxDistance;
                const limitedY = Math.sin(angle) * maxDistance;
                joystickInner.style.transform = `translate(${limitedX}px, ${limitedY}px)`;
            }
            
            this.player.keys.w = dy < -10;
            this.player.keys.s = dy > 10;
            this.player.keys.a = dx < -10;
            this.player.keys.d = dx > 10;
        });

        document.addEventListener('touchend', () => {
            if (!isDragging) return;
            isDragging = false;
            joystickInner.style.transform = 'translate(0px, 0px)';
            this.player.keys = {};
        });
    }

    setupTouchLook() {
        const canvas = document.getElementById('game-canvas');
        let lastTouch = { x: 0, y: 0 };
        let isTouching = false;

        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                e.preventDefault();
                isTouching = true;
                lastTouch.x = e.touches[0].clientX;
                lastTouch.y = e.touches[0].clientY;
            }
        });

        canvas.addEventListener('touchmove', (e) => {
            if (!isTouching || e.touches.length !== 1) return;
            e.preventDefault();
            
            const touch = e.touches[0];
            const deltaX = touch.clientX - lastTouch.x;
            const deltaY = touch.clientY - lastTouch.y;
            
            this.player.yaw -= deltaX * 0.002 * this.settings.mouseSensitivity;
            this.player.pitch -= deltaY * 0.002 * this.settings.mouseSensitivity;
            this.player.pitch = Math.max(-Math.PI/2, Math.min(Math.PI/2, this.player.pitch));
            
            lastTouch.x = touch.clientX;
            lastTouch.y = touch.clientY;
        });

        canvas.addEventListener('touchend', () => {
            isTouching = false;
        });
    }

    setupMobileButtons() {
        document.getElementById('jump-btn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.player.keys.space = true;
        });

        document.getElementById('jump-btn').addEventListener('touchend', (e) => {
            e.preventDefault();
            this.player.keys.space = false;
        });

        document.getElementById('fly-btn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.toggleFly();
        });

        document.getElementById('place-btn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.placeBlock();
        });

        document.getElementById('break-btn').addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.breakBlock();
        });
    }

    setupDesktopControls() {
        const canvas = document.getElementById('game-canvas');
        
        canvas.addEventListener('click', () => {
            canvas.requestPointerLock();
        });

        document.addEventListener('mousemove', (e) => {
            if (document.pointerLockElement === canvas) {
                this.player.yaw -= e.movementX * 0.002 * this.settings.mouseSensitivity;
                this.player.pitch -= e.movementY * 0.002 * this.settings.mouseSensitivity;
                this.player.pitch = Math.max(-Math.PI/2, Math.min(Math.PI/2, this.player.pitch));
            }
        });

        document.addEventListener('keydown', (e) => {
            this.player.keys[e.code.toLowerCase().replace('key', '').replace('digit', '')] = true;
            
            if (e.code.startsWith('Digit')) {
                const num = parseInt(e.code.replace('Digit', ''));
                this.selectBlock(num - 1);
            }
            
            if (e.code === 'KeyF') {
                this.toggleFly();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.player.keys[e.code.toLowerCase().replace('key', '').replace('digit', '')] = false;
        });

        canvas.addEventListener('mousedown', (e) => {
            if (document.pointerLockElement === canvas) {
                if (e.button === 0) {
                    this.breakBlock();
                } else if (e.button === 2) {
                    this.placeBlock();
                }
            }
        });

        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    setupWorld() {
        this.blockTypes = {
            grass: { color: 0x7CFC00, texture: this.createBlockTexture(0x7CFC00, 0x228B22) },
            stone: { color: 0x808080, texture: this.createBlockTexture(0x808080, 0x555555) },
            wood: { color: 0x8B4513, texture: this.createBlockTexture(0x8B4513, 0x654321) },
            dirt: { color: 0x8B4513, texture: this.createBlockTexture(0x8B4513, 0x654321) },
            water: { color: 0x0077BE, texture: this.createBlockTexture(0x0077BE, 0x004080), transparent: true },
            sand: { color: 0xF4A460, texture: this.createBlockTexture(0xF4A460, 0xDEB887) },
            brick: { color: 0xB22222, texture: this.createBlockTexture(0xB22222, 0x8B0000) },
            glass: { color: 0xE6E6FA, texture: this.createBlockTexture(0xE6E6FA, 0xB8B8DC), transparent: true }
        };

        this.generateTerrain();
    }

    createBlockTexture(baseColor, accentColor) {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        
        ctx.fillStyle = `#${baseColor.toString(16).padStart(6, '0')}`;
        ctx.fillRect(0, 0, 64, 64);
        
        ctx.fillStyle = `#${accentColor.toString(16).padStart(6, '0')}`;
        for (let i = 0; i < 8; i++) {
            for (let j = 0; j < 8; j++) {
                if (Math.random() > 0.7) {
                    ctx.fillRect(i * 8, j * 8, 8, 8);
                }
            }
        }
        
        const texture = new THREE.CanvasTexture(canvas);
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        return texture;
    }

    generateTerrain() {
        const size = 20;
        const height = 10;
        
        for (let x = -size; x < size; x++) {
            for (let z = -size; z < size; z++) {
                const noiseHeight = Math.floor(Math.sin(x * 0.1) * Math.cos(z * 0.1) * 3 + height);
                
                for (let y = 0; y < noiseHeight; y++) {
                    let blockType = 'stone';
                    if (y === noiseHeight - 1) blockType = 'grass';
                    else if (y > noiseHeight - 4) blockType = 'dirt';
                    
                    this.setBlock(x, y, z, blockType);
                }
            }
        }
    }

    setBlock(x, y, z, type) {
        const key = `${x},${y},${z}`;
        
        if (this.world.has(key)) {
            this.scene.remove(this.world.get(key));
            this.world.delete(key);
        }
        
        if (type) {
            const blockData = this.blockTypes[type];
            const geometry = new THREE.BoxGeometry(1, 1, 1);
            const material = new THREE.MeshLambertMaterial({
                map: blockData.texture,
                transparent: blockData.transparent || false,
                opacity: blockData.transparent ? 0.8 : 1
            });
            
            const block = new THREE.Mesh(geometry, material);
            block.position.set(x, y, z);
            block.castShadow = true;
            block.receiveShadow = true;
            
            this.scene.add(block);
            this.world.set(key, block);
        }
    }

    getBlock(x, y, z) {
        const key = `${x},${y},${z}`;
        return this.world.has(key) ? key : null;
    }

    setupUI() {
        const toolbarSlots = document.querySelectorAll('.toolbar-slot');
        toolbarSlots.forEach((slot, index) => {
            slot.addEventListener('click', () => {
                this.selectBlock(index);
            });
        });

        const settingsBtn = document.getElementById('settings-btn');
        const settingsModal = document.getElementById('settings-modal');
        const closeBtn = settingsModal.querySelector('.close');
        
        settingsBtn.addEventListener('click', () => {
            settingsModal.style.display = 'block';
        });
        
        closeBtn.addEventListener('click', () => {
            settingsModal.style.display = 'none';
        });
        
        document.getElementById('mouse-sensitivity').addEventListener('input', (e) => {
            this.settings.mouseSensitivity = parseFloat(e.target.value);
        });
        
        document.getElementById('render-distance').addEventListener('input', (e) => {
            this.settings.renderDistance = parseInt(e.target.value);
            this.camera.far = this.settings.renderDistance;
            this.camera.updateProjectionMatrix();
        });
        
        document.getElementById('graphics-quality').addEventListener('change', (e) => {
            this.settings.graphicsQuality = e.target.value;
            this.updateGraphicsQuality();
        });
    }

    updateGraphicsQuality() {
        const isLowQuality = this.settings.graphicsQuality === 'low';
        this.renderer.shadowMap.enabled = !isLowQuality;
        this.scene.fog.far = isLowQuality ? 100 : 200;
    }

    selectBlock(index) {
        const blockTypes = Object.keys(this.blockTypes);
        if (index >= 0 && index < blockTypes.length) {
            this.selectedBlock = blockTypes[index];
            
            document.querySelectorAll('.toolbar-slot').forEach((slot, i) => {
                slot.classList.toggle('active', i === index);
            });
        }
    }

    toggleFly() {
        this.isFlying = !this.isFlying;
        const flyBtn = document.getElementById('fly-btn');
        if (flyBtn) {
            flyBtn.style.background = this.isFlying ? 
                'rgba(78, 205, 196, 0.8)' : 
                'rgba(0, 0, 0, 0.7)';
        }
    }

    placeBlock() {
        const raycast = this.raycastFromCamera();
        if (raycast && raycast.face) {
            const point = raycast.point.clone();
            point.add(raycast.face.normal);
            
            const x = Math.round(point.x);
            const y = Math.round(point.y);
            const z = Math.round(point.z);
            
            const playerPos = this.player.position;
            const playerX = Math.floor(playerPos.x);
            const playerY = Math.floor(playerPos.y);
            const playerZ = Math.floor(playerPos.z);
            
            if (!(x === playerX && (y === playerY || y === playerY + 1) && z === playerZ)) {
                this.setBlock(x, y, z, this.selectedBlock);
            }
        }
    }

    breakBlock() {
        const raycast = this.raycastFromCamera();
        if (raycast) {
            const point = raycast.point.clone();
            point.sub(raycast.face.normal.clone().multiplyScalar(0.1));
            
            const x = Math.round(point.x);
            const y = Math.round(point.y);
            const z = Math.round(point.z);
            
            this.setBlock(x, y, z, null);
        }
    }

    raycastFromCamera() {
        const raycaster = new THREE.Raycaster();
        const direction = new THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(this.camera.quaternion);
        
        raycaster.set(this.camera.position, direction);
        
        const intersects = raycaster.intersectObjects(Array.from(this.world.values()));
        return intersects.length > 0 ? intersects[0] : null;
    }

    updatePlayer(deltaTime) {
        const speed = this.isFlying ? 10 : 5;
        const jumpForce = 8;
        const gravity = -20;
        
        const forward = new THREE.Vector3(0, 0, -1);
        const right = new THREE.Vector3(1, 0, 0);
        
        forward.applyQuaternion(this.camera.quaternion);
        forward.y = 0;
        forward.normalize();
        
        right.applyQuaternion(this.camera.quaternion);
        right.y = 0;
        right.normalize();
        
        const movement = new THREE.Vector3();
        
        if (this.player.keys.w) movement.add(forward);
        if (this.player.keys.s) movement.sub(forward);
        if (this.player.keys.a) movement.sub(right);
        if (this.player.keys.d) movement.add(right);
        
        movement.multiplyScalar(speed * deltaTime);
        this.player.position.add(movement);
        
        if (this.isFlying) {
            if (this.player.keys.space) {
                this.player.position.y += speed * deltaTime;
            }
            if (this.player.keys.shiftleft || this.player.keys.shiftright) {
                this.player.position.y -= speed * deltaTime;
            }
            this.player.velocity.y = 0;
        } else {
            this.player.velocity.y += gravity * deltaTime;
            
            if (this.player.keys.space && this.player.onGround) {
                this.player.velocity.y = jumpForce;
                this.player.onGround = false;
            }
            
            this.player.position.y += this.player.velocity.y * deltaTime;
        }
        
        this.checkGroundCollision();
        
        if (this.player.position.y < -10) {
            this.player.position.set(0, 20, 0);
            this.player.velocity.y = 0;
        }
        
        this.camera.position.copy(this.player.position);
        this.camera.position.y += 1.7;
        
        this.camera.rotation.order = 'YXZ';
        this.camera.rotation.y = this.player.yaw;
        this.camera.rotation.x = this.player.pitch;
    }

    checkGroundCollision() {
        const playerX = Math.floor(this.player.position.x);
        const playerY = Math.floor(this.player.position.y - 0.1);
        const playerZ = Math.floor(this.player.position.z);
        
        if (this.getBlock(playerX, playerY, playerZ)) {
            this.player.position.y = playerY + 1;
            this.player.velocity.y = Math.max(0, this.player.velocity.y);
            this.player.onGround = true;
        } else {
            this.player.onGround = false;
        }
    }

    updateUI() {
        const coords = document.getElementById('coordinates');
        if (coords) {
            coords.textContent = `X: ${Math.floor(this.player.position.x)}, Y: ${Math.floor(this.player.position.y)}, Z: ${Math.floor(this.player.position.z)}`;
        }
        
        const fpsElement = document.getElementById('fps');
        if (fpsElement) {
            fpsElement.textContent = `FPS: ${this.fps}`;
        }
    }

    calculateFPS(currentTime) {
        this.frameCount++;
        if (currentTime - this.lastFpsUpdate >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsUpdate = currentTime;
        }
    }

    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });
    }

    showInstructions() {
        document.getElementById('instructions').style.display = 'block';
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        
        const currentTime = performance.now();
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        this.calculateFPS(currentTime);
        this.updatePlayer(deltaTime);
        this.updateUI();
        
        this.renderer.render(this.scene, this.camera);
    }
}

function closeInstructions() {
    document.getElementById('instructions').style.display = 'none';
}

let game;

window.addEventListener('load', () => {
    game = new CraftWorld();
});

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});

document.addEventListener('touchmove', (e) => {
    if (e.scale !== 1) {
        e.preventDefault();
    }
}, { passive: false });

if (screen.orientation) {
    screen.orientation.addEventListener('change', () => {
        setTimeout(() => {
            if (game) {
                game.camera.aspect = window.innerWidth / window.innerHeight;
                game.camera.updateProjectionMatrix();
                game.renderer.setSize(window.innerWidth, window.innerHeight);
            }
        }, 100);
    });
}