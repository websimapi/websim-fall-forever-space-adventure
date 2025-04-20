import * as THREE from 'three';
import { ChunkGenerator } from './chunk-generator.js';
import { Player } from './player.js';

class Game {
    constructor() {
        this.init();
        this.setupEventListeners();
    }

    init() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x000011);
        document.getElementById('game-container').appendChild(this.renderer.domElement);

        // Add ambient light
        const ambientLight = new THREE.AmbientLight(0x333333);
        this.scene.add(ambientLight);

        // Add directional light (simulating starlight)
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(5, 5, 5);
        this.scene.add(directionalLight);

        // Create starfield background
        this.createStarfield();

        // Game state
        this.gameActive = false;
        this.distance = 0;
        this.speed = 5;
        this.acceleration = 0.005;
        this.maxSpeed = 25;

        // Chunk generation
        this.chunkGenerator = new ChunkGenerator(this.scene);
        this.player = new Player(this.scene, this.camera);

        // UI elements
        this.scoreElement = document.getElementById('score');
        this.speedElement = document.getElementById('speed');
        this.gameOverElement = document.getElementById('game-over');
        this.finalScoreElement = document.getElementById('final-score');
        this.startScreen = document.getElementById('start-screen');

        // Initial camera position for downward view
        this.camera.position.set(0, 8, 2);
        this.camera.lookAt(0, -10, 0);
    }

    setupEventListeners() {
        window.addEventListener('resize', () => this.onWindowResize());
        
        document.getElementById('start-button').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('restart-button').addEventListener('click', () => {
            this.restartGame();
        });

        window.addEventListener('keydown', (e) => {
            if (this.player) {
                this.player.handleKeyDown(e);
            }
        });

        window.addEventListener('keyup', (e) => {
            if (this.player) {
                this.player.handleKeyUp(e);
            }
        });
    }

    createStarfield() {
        const starGeometry = new THREE.BufferGeometry();
        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.1,
            transparent: true
        });

        const starVertices = [];
        for (let i = 0; i < 10000; i++) {
            const x = (Math.random() - 0.5) * 2000;
            const y = (Math.random() - 0.5) * 2000;
            const z = (Math.random() - 0.5) * 2000;
            starVertices.push(x, y, z);
        }

        starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
        this.stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(this.stars);
    }

    startGame() {
        this.gameActive = true;
        this.distance = 0;
        this.speed = 5;
        document.getElementById('start-screen').style.display = 'none';
        
        // Generate initial chunks
        this.chunkGenerator.generateInitialChunks();
        
        // Position player
        this.player.reset();
        
        // Start game loop
        this.animate();
    }

    restartGame() {
        // Clear existing chunks
        this.chunkGenerator.clearChunks();
        
        // Hide game over screen
        this.gameOverElement.classList.add('hidden');
        
        // Start a new game
        this.startGame();
    }

    gameOver() {
        this.gameActive = false;
        this.finalScoreElement.textContent = Math.floor(this.distance).toLocaleString();
        this.gameOverElement.classList.remove('hidden');
    }

    updateGame() {
        if (!this.gameActive) return;

        // Check for collisions before updating position
        if (this.chunkGenerator.checkCollisions(this.player.getPosition(), this.player.getCollisionRadius())) {
            if (!this.player.isCurrentlyInvulnerable()) {
                this.player.handleCollision();
                // Adjust game speed based on player's speed multiplier
                this.speed *= this.player.currentSpeedMultiplier;
            }
        }
        
        // Increase speed over time (with a maximum) if not recently collided
        if (this.player.currentSpeedMultiplier > 0.9) {
            this.speed = Math.min(this.speed + this.acceleration, this.maxSpeed);
        }
        
        // Update distance
        this.distance += this.speed * 0.01;
        
        // Update UI
        this.scoreElement.textContent = `Distance: ${Math.floor(this.distance).toLocaleString()} light-years`;
        this.speedElement.textContent = `Speed: ${Math.floor(this.speed * 1000).toLocaleString()} km/s`;
        
        // Update player 
        this.player.update(this.speed);
        
        // Generate and update chunks based on player position
        this.chunkGenerator.update(this.player.getPosition().y);
        
        // Rotate stars slowly for effect
        this.stars.rotation.y += 0.0001;
        this.stars.rotation.z += 0.0001;
    }

    animate() {
        if (!this.gameActive) return;
        
        requestAnimationFrame(() => this.animate());
        this.updateGame();
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// Initialize the game
const game = new Game();