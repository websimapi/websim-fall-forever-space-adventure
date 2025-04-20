import * as THREE from 'three';

export class ChunkGenerator {
    constructor(scene) {
        this.scene = scene;
        this.chunks = [];
        this.chunkSize = 50;
        this.obstacleTypes = ['asteroid', 'ring', 'tunnel', 'debris'];
        this.obstacleColors = [0x8844aa, 0x4488aa, 0x44aa88, 0xaa8844, 0xaa4488];
        this.activeChunks = 5;
        this.chunkOffset = -200; // Start below the player
    }

    generateInitialChunks() {
        // Generate initial chunks
        for (let i = 0; i < this.activeChunks; i++) {
            this.generateChunk(this.chunkOffset - (i * this.chunkSize));
        }
    }

    generateChunk(yPosition) {
        const chunk = new THREE.Group();
        chunk.position.y = yPosition;
        
        // Add some obstacles
        const obstacleCount = Math.floor(Math.random() * 5) + 3;
        
        for (let i = 0; i < obstacleCount; i++) {
            const obstacleType = this.obstacleTypes[Math.floor(Math.random() * this.obstacleTypes.length)];
            this.addObstacle(chunk, obstacleType);
        }
        
        // Add some space dust/particles
        this.addSpaceDust(chunk);
        
        this.chunks.push({
            group: chunk,
            position: yPosition
        });
        
        this.scene.add(chunk);
        
        return chunk;
    }

    addObstacle(chunk, type) {
        const color = this.obstacleColors[Math.floor(Math.random() * this.obstacleColors.length)];
        
        // Random position within chunk bounds
        const x = (Math.random() - 0.5) * this.chunkSize;
        const y = (Math.random() - 0.5) * this.chunkSize;
        const z = (Math.random() - 0.5) * this.chunkSize;
        
        let obstacle;
        
        switch(type) {
            case 'asteroid':
                obstacle = this.createAsteroid(color);
                break;
            case 'ring':
                obstacle = this.createRing(color);
                break;
            case 'tunnel':
                obstacle = this.createTunnel(color);
                break;
            case 'debris':
                obstacle = this.createDebris(color);
                break;
            default:
                obstacle = this.createAsteroid(color);
        }
        
        obstacle.position.set(x, y, z);
        
        // Random rotation
        obstacle.rotation.x = Math.random() * Math.PI * 2;
        obstacle.rotation.y = Math.random() * Math.PI * 2;
        obstacle.rotation.z = Math.random() * Math.PI * 2;
        
        chunk.add(obstacle);
    }

    createAsteroid(color) {
        const size = Math.random() * 3 + 1;
        const geometry = new THREE.IcosahedronGeometry(size, 1);
        const material = new THREE.MeshStandardMaterial({ 
            color: color,
            roughness: 0.8,
            metalness: 0.2,
            emissive: color,
            emissiveIntensity: 0.2
        });
        
        const asteroid = new THREE.Mesh(geometry, material);
        
        // Add some randomization to the vertices for a more irregular shape
        const positionAttribute = asteroid.geometry.getAttribute('position');
        
        for (let i = 0; i < positionAttribute.count; i++) {
            const x = positionAttribute.getX(i);
            const y = positionAttribute.getY(i);
            const z = positionAttribute.getZ(i);
            
            positionAttribute.setXYZ(
                i,
                x + (Math.random() - 0.5) * 0.4,
                y + (Math.random() - 0.5) * 0.4,
                z + (Math.random() - 0.5) * 0.4
            );
        }
        
        positionAttribute.needsUpdate = true;
        asteroid.geometry.computeVertexNormals();
        
        // Add collision detection data
        asteroid.userData.type = 'obstacle';
        asteroid.userData.radius = size;
        
        return asteroid;
    }

    createRing(color) {
        const outerRadius = Math.random() * 10 + 5;
        const innerRadius = outerRadius - (Math.random() * 2 + 0.5);
        const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 32);
        const material = new THREE.MeshStandardMaterial({ 
            color: color,
            side: THREE.DoubleSide,
            emissive: color,
            emissiveIntensity: 0.5
        });
        
        const ring = new THREE.Mesh(geometry, material);
        
        // Add collision detection data
        ring.userData.type = 'obstacle';
        ring.userData.innerRadius = innerRadius;
        ring.userData.outerRadius = outerRadius;
        
        return ring;
    }

    createTunnel(color) {
        const radius = Math.random() * 5 + 7;
        const height = Math.random() * 10 + 10;
        const geometry = new THREE.CylinderGeometry(radius, radius, height, 32, 1, true);
        const material = new THREE.MeshStandardMaterial({ 
            color: color,
            side: THREE.DoubleSide,
            emissive: color,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.7
        });
        
        const tunnel = new THREE.Mesh(geometry, material);
        
        // Add collision detection data
        tunnel.userData.type = 'tunnel';
        tunnel.userData.radius = radius;
        tunnel.userData.height = height;
        
        return tunnel;
    }

    createDebris(color) {
        const group = new THREE.Group();
        const debrisCount = Math.floor(Math.random() * 10) + 5;
        
        for (let i = 0; i < debrisCount; i++) {
            const size = Math.random() * 0.8 + 0.2;
            const geometry = new THREE.TetrahedronGeometry(size, 0);
            const material = new THREE.MeshStandardMaterial({ 
                color: color,
                emissive: color,
                emissiveIntensity: 0.3
            });
            
            const debris = new THREE.Mesh(geometry, material);
            
            // Random position within debris field
            const radius = Math.random() * 5 + 2;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI * 2;
            
            debris.position.set(
                radius * Math.sin(theta) * Math.cos(phi),
                radius * Math.sin(theta) * Math.sin(phi),
                radius * Math.cos(theta)
            );
            
            // Random rotation
            debris.rotation.set(
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2
            );
            
            // Add collision detection data
            debris.userData.type = 'obstacle';
            debris.userData.radius = size;
            
            group.add(debris);
        }
        
        group.userData.type = 'debris-field';
        group.userData.radius = 5;
        
        return group;
    }

    addSpaceDust(chunk) {
        const particleCount = 100;
        const particleGeometry = new THREE.BufferGeometry();
        const particlePositions = [];
        
        for (let i = 0; i < particleCount; i++) {
            const x = (Math.random() - 0.5) * this.chunkSize;
            const y = (Math.random() - 0.5) * this.chunkSize;
            const z = (Math.random() - 0.5) * this.chunkSize;
            
            particlePositions.push(x, y, z);
        }
        
        particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(particlePositions, 3));
        
        const particleMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.1,
            transparent: true,
            opacity: 0.7
        });
        
        const particles = new THREE.Points(particleGeometry, particleMaterial);
        chunk.add(particles);
    }

    update(playerY) {
        // Check if we need to generate a new chunk
        const lowestChunk = this.chunks.reduce(
            (lowest, chunk) => chunk.position < lowest.position ? chunk : lowest, 
            this.chunks[0]
        );
        
        // If player is approaching the lowest chunk, generate a new one below
        if (playerY - lowestChunk.position < this.chunkSize * 2) {
            this.generateChunk(lowestChunk.position - this.chunkSize);
            
            // Remove the highest chunk if we have more than activeChunks
            if (this.chunks.length > this.activeChunks) {
                const highestChunk = this.chunks.reduce(
                    (highest, chunk) => chunk.position > highest.position ? chunk : highest, 
                    this.chunks[0]
                );
                
                this.scene.remove(highestChunk.group);
                this.chunks = this.chunks.filter(chunk => chunk !== highestChunk);
            }
        }
    }

    checkCollisions(playerPosition, playerRadius) {
        let collisionDetected = false;
        
        // For each chunk, check if player collides with any obstacle
        for (const chunk of this.chunks) {
            const localPlayerPosition = new THREE.Vector3(
                playerPosition.x,
                playerPosition.y - chunk.position,
                playerPosition.z
            );
            
            chunk.group.traverse((object) => {
                if (!object.userData.type) return;
                
                const obstacleWorldPos = new THREE.Vector3();
                object.getWorldPosition(obstacleWorldPos);
                
                switch (object.userData.type) {
                    case 'obstacle':
                        const distance = localPlayerPosition.distanceTo(obstacleWorldPos);
                        if (distance < (playerRadius + object.userData.radius)) {
                            collisionDetected = true;
                        }
                        break;
                        
                    case 'tunnel':
                        const localPlayerInTunnel = new THREE.Vector3()
                            .copy(localPlayerPosition)
                            .sub(obstacleWorldPos);
                        object.worldToLocal(localPlayerInTunnel);
                        
                        if (Math.abs(localPlayerInTunnel.y) <= object.userData.height / 2) {
                            const radialDist = Math.sqrt(
                                localPlayerInTunnel.x * localPlayerInTunnel.x + 
                                localPlayerInTunnel.z * localPlayerInTunnel.z
                            );
                            
                            if (Math.abs(radialDist - object.userData.radius) < playerRadius) {
                                collisionDetected = true;
                            }
                        }
                        break;
                }
            });
        }
        
        return collisionDetected;
    }

    clearChunks() {
        // Remove all chunks from the scene
        for (const chunk of this.chunks) {
            this.scene.remove(chunk.group);
        }
        this.chunks = [];
    }
}