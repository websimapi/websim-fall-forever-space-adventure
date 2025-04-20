import * as THREE from 'three';

export class ChunkGenerator {
    constructor(scene) {
        this.scene = scene;
        this.chunks = [];
        this.chunkSize = 200;
        this.obstacleTypes = ['asteroid', 'ring', 'tunnel', 'debris'];
        this.obstacleColors = [0x8844aa, 0x4488aa, 0x44aa88, 0xaa8844, 0xaa4488];
        this.activeChunks = 5;
        this.chunkOffset = -300;
        this.colliders = [];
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
            const obstacleType = this.obstacleTypes[Math.floor(Math.random() * this.obstacleTypes.length)];
            this.addObstacle(chunk, obstacleType);
        }
        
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
        
        const x = (Math.random() - 0.5) * this.chunkSize * 0.8;
        const y = (Math.random() - 0.5) * this.chunkSize * 0.8;
        const z = (Math.random() - 0.5) * this.chunkSize * 0.8;
        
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
        
        obstacle.rotation.x = Math.random() * Math.PI * 2;
        obstacle.rotation.y = Math.random() * Math.PI * 2;
        obstacle.rotation.z = Math.random() * Math.PI * 2;
        
        chunk.add(obstacle);
        
        const worldPos = new THREE.Vector3(x, y + chunk.position.y, z);
        this.colliders.push({
            object: obstacle,
            chunk: chunk,
            worldPosition: worldPos,
            type: obstacle.userData.type
        });
    }

    createAsteroid(color) {
        const size = Math.random() * 8 + 3;
        const geometry = new THREE.IcosahedronGeometry(size, 1);
        const material = new THREE.MeshStandardMaterial({ 
            color: color,
            roughness: 0.8,
            metalness: 0.2,
            emissive: color,
            emissiveIntensity: 0.2
        });
        
        const asteroid = new THREE.Mesh(geometry, material);
        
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
        
        asteroid.userData.type = 'obstacle';
        asteroid.userData.radius = size;
        asteroid.userData.mass = size * 10;
        asteroid.userData.elasticity = 0.6;
        
        return asteroid;
    }

    createRing(color) {
        const outerRadius = Math.random() * 20 + 15;
        const innerRadius = outerRadius - (Math.random() * 4 + 2);
        const geometry = new THREE.RingGeometry(innerRadius, outerRadius, 32);
        const material = new THREE.MeshStandardMaterial({ 
            color: color,
            side: THREE.DoubleSide,
            emissive: color,
            emissiveIntensity: 0.5
        });
        
        const ring = new THREE.Mesh(geometry, material);
        
        ring.userData.type = 'ring';
        ring.userData.innerRadius = innerRadius;
        ring.userData.outerRadius = outerRadius;
        ring.userData.mass = outerRadius * 5;
        ring.userData.elasticity = 0.3;
        
        return ring;
    }

    createTunnel(color) {
        const radius = Math.random() * 10 + 15;
        const height = Math.random() * 20 + 30;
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
        
        tunnel.userData.type = 'tunnel';
        tunnel.userData.radius = radius;
        tunnel.userData.height = height;
        tunnel.userData.mass = radius * 20;
        tunnel.userData.elasticity = 0.2;
        
        return tunnel;
    }

    createDebris(color) {
        const group = new THREE.Group();
        const debrisCount = Math.floor(Math.random() * 15) + 10;
        
        for (let i = 0; i < debrisCount; i++) {
            const size = Math.random() * 2 + 0.5;
            const geometry = new THREE.TetrahedronGeometry(size, 0);
            const material = new THREE.MeshStandardMaterial({ 
                color: color,
                emissive: color,
                emissiveIntensity: 0.3
            });
            
            const debris = new THREE.Mesh(geometry, material);
            
            const radius = Math.random() * 12 + 5;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI * 2;
            
            debris.position.set(
                radius * Math.sin(theta) * Math.cos(phi),
                radius * Math.sin(theta) * Math.sin(phi),
                radius * Math.cos(theta)
            );
            
            debris.rotation.set(
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2,
                Math.random() * Math.PI * 2
            );
            
            debris.userData.type = 'obstacle';
            debris.userData.radius = size;
            debris.userData.mass = size * 5;
            debris.userData.elasticity = 0.7;
            
            group.add(debris);
        }
        
        group.userData.type = 'debris-field';
        group.userData.radius = 15;
        
        return group;
    }

    addSpaceDust(chunk) {
        const particleCount = 500;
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
            size: 0.2,
            transparent: true,
            opacity: 0.7
        });
        
        const particles = new THREE.Points(particleGeometry, particleMaterial);
        chunk.add(particles);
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
                
                this.colliders = this.colliders.filter(collider => collider.chunk !== highestChunk.group);
                
                this.scene.remove(highestChunk.group);
                this.chunks = this.chunks.filter(chunk => chunk !== highestChunk);
            }
        }
    }

    checkCollisions(playerPosition, playerRadius, playerVelocity) {
        const collisionResults = [];
        
        for (const collider of this.colliders) {
            const object = collider.object;
            const obstacleWorldPos = new THREE.Vector3();
            object.getWorldPosition(obstacleWorldPos);
            
            if (object.userData.type === 'obstacle') {
                const distance = playerPosition.distanceTo(obstacleWorldPos);
                const combinedRadius = playerRadius + object.userData.radius;
                
                if (distance < combinedRadius) {
                    const normal = new THREE.Vector3().subVectors(playerPosition, obstacleWorldPos).normalize();
                    const overlap = combinedRadius - distance;
                    
                    collisionResults.push({
                        object: object,
                        normal: normal,
                        overlap: overlap,
                        elasticity: object.userData.elasticity,
                        mass: object.userData.mass,
                        position: obstacleWorldPos.clone()
                    });
                }
            } 
            else if (object.userData.type === 'tunnel') {
                const distance = new THREE.Vector2(
                    playerPosition.x - obstacleWorldPos.x,
                    playerPosition.z - obstacleWorldPos.z
                ).length();
                
                if (Math.abs(distance - object.userData.radius) < playerRadius * 2 &&
                    Math.abs(playerPosition.y - obstacleWorldPos.y) < object.userData.height / 2) {
                    
                    const localPos = new THREE.Vector3().copy(playerPosition).sub(obstacleWorldPos);
                    object.worldToLocal(localPos);
                    
                    if (Math.abs(localPos.y) <= object.userData.height / 2) {
                        const radialDist = Math.sqrt(
                            localPos.x * localPos.x + 
                            localPos.z * localPos.z
                        );
                        
                        const distToWall = Math.abs(radialDist - object.userData.radius);
                        
                        if (distToWall < playerRadius) {
                            const radialNormal = new THREE.Vector3(localPos.x, 0, localPos.z).normalize();
                            let normal;
                            
                            if (radialDist < object.userData.radius) {
                                normal = radialNormal.clone();
                            } else {
                                normal = radialNormal.clone().negate();
                            }
                            
                            const normalMatrix = new THREE.Matrix3().getNormalMatrix(object.matrixWorld);
                            normal.applyMatrix3(normalMatrix).normalize();
                            
                            collisionResults.push({
                                object: object,
                                normal: normal,
                                overlap: playerRadius - distToWall,
                                elasticity: object.userData.elasticity,
                                mass: object.userData.mass,
                                position: obstacleWorldPos.clone()
                            });
                        }
                    }
                }
            }
            else if (object.userData.type === 'ring') {
                const distToRing = Math.abs(playerPosition.y - obstacleWorldPos.y);
                
                if (distToRing < playerRadius) {
                    const playerPosInPlane = new THREE.Vector2(
                        playerPosition.x - obstacleWorldPos.x,
                        playerPosition.z - obstacleWorldPos.z
                    );
                    
                    const distFromCenter = playerPosInPlane.length();
                    
                    if (distFromCenter > object.userData.innerRadius - playerRadius && 
                        distFromCenter < object.userData.outerRadius + playerRadius) {
                        
                        let normal, overlap;
                        
                        if (distFromCenter < object.userData.innerRadius) {
                            normal = new THREE.Vector3(
                                -playerPosInPlane.x / distFromCenter,
                                0,
                                -playerPosInPlane.y / distFromCenter
                            );
                            overlap = playerRadius - (object.userData.innerRadius - distFromCenter);
                        } else if (distFromCenter > object.userData.outerRadius) {
                            normal = new THREE.Vector3(
                                playerPosInPlane.x / distFromCenter,
                                0,
                                playerPosInPlane.y / distFromCenter
                            );
                            overlap = playerRadius - (distFromCenter - object.userData.outerRadius);
                        } else {
                            normal = new THREE.Vector3(0, Math.sign(playerPosition.y - obstacleWorldPos.y), 0);
                            overlap = playerRadius - distToRing;
                        }
                        
                        const normalMatrix = new THREE.Matrix3().getNormalMatrix(object.matrixWorld);
                        normal.applyMatrix3(normalMatrix).normalize();
                        
                        collisionResults.push({
                            object: object,
                            normal: normal,
                            overlap: overlap,
                            elasticity: object.userData.elasticity,
                            mass: object.userData.mass,
                            position: obstacleWorldPos.clone()
                        });
                    }
                }
            }
        }
        
        return collisionResults;
    }

    clearChunks() {
        for (const chunk of this.chunks) {
            this.scene.remove(chunk.group);
        }
        this.chunks = [];
        this.colliders = [];
    }
}