import * as THREE from 'three';
import { ObstacleFactory } from './obstacle-factory.js';
import { CollisionManager } from './collision-manager.js';
import { SpaceEffects } from './space-effects.js';

export class ChunkGenerator {
    constructor(scene) {
        this.scene = scene;
        this.chunks = [];
        this.chunkSize = 200;
        this.obstacleTypes = ['asteroid', 'ring', 'tunnel', 'debris'];
        this.activeChunks = 5;
        this.chunkOffset = -300;
        this.debugMode = false; // Set to true to visualize colliders
        
        // Initialize helper classes
        this.obstacleFactory = new ObstacleFactory(this.debugMode);
        this.collisionManager = new CollisionManager();
        this.spaceEffects = new SpaceEffects();
    }

    generateInitialChunks() {
        for (let i = 0; i < this.activeChunks; i++) {
            this.generateChunk(this.chunkOffset - (i * this.chunkSize));
        }
    }

    generateChunk(yPosition) {
        const chunk = new THREE.Group();
        chunk.position.y = yPosition;
        
        const obstacleCount = Math.floor(Math.random() * 8) + 5;
        
        for (let i = 0; i < obstacleCount; i++) {
            this.addObstacle(chunk);
        }
        
        // Add space dust to the chunk
        this.spaceEffects.createSpaceDust(chunk, this.chunkSize);
        
        this.chunks.push({
            group: chunk,
            position: yPosition
        });
        
        this.scene.add(chunk);
        
        return chunk;
    }

    addObstacle(chunk) {
        const obstacleType = this.obstacleTypes[Math.floor(Math.random() * this.obstacleTypes.length)];
        const color = this.obstacleFactory.getRandomColor();
        
        const x = (Math.random() - 0.5) * this.chunkSize * 0.8;
        const y = (Math.random() - 0.5) * this.chunkSize * 0.8;
        const z = (Math.random() - 0.5) * this.chunkSize * 0.8;
        const position = new THREE.Vector3(x, y, z);
        
        let obstacle;
        
        switch(obstacleType) {
            case 'asteroid':
                obstacle = this.obstacleFactory.createAsteroid(color);
                break;
            case 'ring':
                obstacle = this.obstacleFactory.createRing(color);
                break;
            case 'tunnel':
                obstacle = this.obstacleFactory.createTunnel(color);
                break;
            case 'debris':
                obstacle = this.obstacleFactory.createDebris(color);
                break;
            default:
                obstacle = this.obstacleFactory.createAsteroid(color);
        }
        
        obstacle.position.copy(position);
        
        obstacle.rotation.x = Math.random() * Math.PI * 2;
        obstacle.rotation.y = Math.random() * Math.PI * 2;
        obstacle.rotation.z = Math.random() * Math.PI * 2;
        
        chunk.add(obstacle);
        
        // Add collider to collision manager
        this.collisionManager.addCollider(obstacle, chunk, position);
        
        // Add debug visualization if needed
        this.obstacleFactory.addColliderVisualization(obstacle, chunk);
        
        return obstacle;
    }

    checkCollisions(playerPosition, playerRadius, playerVelocity) {
        return this.collisionManager.checkCollisions(playerPosition, playerRadius, playerVelocity);
    }

    update(playerY) {
        const lowestChunk = this.chunks.reduce(
            (lowest, chunk) => chunk.position < lowest.position ? chunk : lowest, 
            this.chunks[0]
        );
        
        if (playerY - lowestChunk.position < this.chunkSize * 2) {
            this.generateChunk(lowestChunk.position - this.chunkSize);
            
            if (this.chunks.length > this.activeChunks) {
                const highestChunk = this.chunks.reduce(
                    (highest, chunk) => chunk.position > highest.position ? chunk : highest, 
                    this.chunks[0]
                );
                
                this.collisionManager.removeChunkColliders(highestChunk.group);
                
                this.scene.remove(highestChunk.group);
                this.chunks = this.chunks.filter(chunk => chunk !== highestChunk);
            }
        }
        
        // Update collider world positions
        this.collisionManager.updateColliderPositions();
    }

    clearChunks() {
        for (const chunk of this.chunks) {
            this.scene.remove(chunk.group);
        }
        this.chunks = [];
        this.collisionManager.clearAllColliders();
    }
}