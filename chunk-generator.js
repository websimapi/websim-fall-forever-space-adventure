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
        this.debugMode = false; // Set to true to visualize colliders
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
        
        // Create collider data with worldPosition calculation function
        this.colliders.push({
            object: obstacle,
            chunk: chunk,
            localPosition: new THREE.Vector3(x, y, z),
            type: obstacle.userData.type,
            getWorldPosition: () => {
                const worldPos = new THREE.Vector3();
                obstacle.getWorldPosition(worldPos);
                return worldPos;
            }
        });
        
        // Add debug visualization if needed
        if (this.debugMode) {
            this.addColliderVisualization(obstacle, chunk);
        }
    }

    addColliderVisualization(obstacle, chunk) {
        let helperGeometry;
        let helperMaterial = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            wireframe: true,
            transparent: true,
            opacity: 0.5
        });
        
        if (obstacle.userData.type === 'obstacle') {
            helperGeometry = new THREE.SphereGeometry(obstacle.userData.radius, 16, 8);
            const helper = new THREE.Mesh(helperGeometry, helperMaterial);
            helper.position.copy(obstacle.position);
            chunk.add(helper);
        } else if (obstacle.userData.type === 'ring') {
            const ringHelper = new THREE.Group();
            
            // Inner boundary
            const innerGeometry = new THREE.TorusGeometry(
                obstacle.userData.innerRadius, 0.2, 8, 24);
            const innerHelper = new THREE.Mesh(innerGeometry, helperMaterial);
            ringHelper.add(innerHelper);
            
            // Outer boundary
            const outerGeometry = new THREE.TorusGeometry(
                obstacle.userData.outerRadius, 0.2, 8, 24);
            const outerHelper = new THREE.Mesh(outerGeometry, helperMaterial);
            ringHelper.add(outerHelper);
            
            ringHelper.position.copy(obstacle.position);
            ringHelper.rotation.copy(obstacle.rotation);
            chunk.add(ringHelper);
        } else if (obstacle.userData.type === 'tunnel') {
            helperGeometry = new THREE.CylinderGeometry(
                obstacle.userData.radius, obstacle.userData.radius, 
                obstacle.userData.height, 16, 1, true);
            const helper = new THREE.Mesh(helperGeometry, helperMaterial);
            helper.position.copy(obstacle.position);
            helper.rotation.copy(obstacle.rotation);
            chunk.add(helper);
        }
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

    checkCollisions(playerPosition, playerRadius, playerVelocity) {
        const collisionResults = [];
        
        for (const collider of this.colliders) {
            const object = collider.object;
            // Get updated world position from the object directly
            const obstacleWorldPos = collider.getWorldPosition();
            
            if (object.userData.type === 'obstacle') {
                const distance = playerPosition.distanceTo(obstacleWorldPos);
                const combinedRadius = playerRadius + object.userData.radius;
                
                if (distance < combinedRadius) {
                    const normal = new THREE.Vector3().subVectors(playerPosition, obstacleWorldPos).normalize();
                    const overlap = combinedRadius - distance;
                    
                    // Calculate precise contact point
                    const contactPoint = playerPosition.clone().sub(
                        normal.clone().multiplyScalar(playerRadius)
                    );
                    
                    collisionResults.push({
                        object: object,
                        normal: normal,
                        overlap: overlap,
                        elasticity: object.userData.elasticity,
                        mass: object.userData.mass,
                        position: contactPoint.clone(),
                        relativeVelocity: playerVelocity.clone()
                    });
                }
            } 
            else if (object.userData.type === 'tunnel') {
                // Get the tunnel's orientation in world space
                const tunnelMatrix = new THREE.Matrix4();
                object.updateMatrixWorld();
                tunnelMatrix.copy(object.matrixWorld);
                
                // Transform player position to local space of tunnel
                const localPos = playerPosition.clone().applyMatrix4(
                    new THREE.Matrix4().copy(tunnelMatrix).invert()
                );
                
                // Check if player is within the height of the cylinder
                if (Math.abs(localPos.y) <= object.userData.height / 2) {
                    // Calculate distance to cylinder axis
                    const radialDist = Math.sqrt(localPos.x * localPos.x + localPos.z * localPos.z);
                    const distToWall = Math.abs(radialDist - object.userData.radius);
                    
                    if (distToWall < playerRadius) {
                        // Calculate normal in local space
                        const normalLocal = new THREE.Vector3(localPos.x, 0, localPos.z).normalize();
                        if (radialDist > object.userData.radius) {
                            normalLocal.negate(); // If outside, normal points inward
                        }
                        
                        // Transform normal to world space
                        const normalWorld = normalLocal.clone()
                            .applyMatrix4(new THREE.Matrix4().extractRotation(tunnelMatrix));
                        
                        // Calculate contact point
                        const contactPoint = playerPosition.clone().sub(
                            normalWorld.clone().multiplyScalar(playerRadius - distToWall/2)
                        );
                        
                        collisionResults.push({
                            object: object,
                            normal: normalWorld,
                            overlap: playerRadius - distToWall,
                            elasticity: object.userData.elasticity,
                            mass: object.userData.mass,
                            position: contactPoint,
                            relativeVelocity: playerVelocity.clone()
                        });
                    }
                }
            }
            else if (object.userData.type === 'ring') {
                // Transform to ring's local space
                const ringMatrix = new THREE.Matrix4();
                object.updateMatrixWorld();
                ringMatrix.copy(object.matrixWorld);
                
                const localPos = playerPosition.clone().applyMatrix4(
                    new THREE.Matrix4().copy(ringMatrix).invert()
                );
                
                // Distance to ring plane
                const distToPlane = Math.abs(localPos.y);
                
                if (distToPlane < playerRadius) {
                    // Distance from center in ring plane
                    const radialDist = Math.sqrt(localPos.x * localPos.x + localPos.z * localPos.z);
                    
                    // Check if we're near the inner or outer edge
                    const nearInnerEdge = Math.abs(radialDist - object.userData.innerRadius) < playerRadius;
                    const nearOuterEdge = Math.abs(radialDist - object.userData.outerRadius) < playerRadius;
                    
                    if ((radialDist >= object.userData.innerRadius - playerRadius && 
                         radialDist <= object.userData.outerRadius + playerRadius)) {
                        
                        let normal, overlap;
                        
                        // Determine collision type and calculate normal and overlap
                        if (radialDist < object.userData.innerRadius) {
                            // Collision with inner edge
                            const normalLocal = new THREE.Vector3(localPos.x, 0, localPos.z).normalize().negate();
                            normal = normalLocal.clone().applyMatrix4(
                                new THREE.Matrix4().extractRotation(ringMatrix));
                            overlap = playerRadius - (object.userData.innerRadius - radialDist);
                        } 
                        else if (radialDist > object.userData.outerRadius) {
                            // Collision with outer edge
                            const normalLocal = new THREE.Vector3(localPos.x, 0, localPos.z).normalize();
                            normal = normalLocal.clone().applyMatrix4(
                                new THREE.Matrix4().extractRotation(ringMatrix));
                            overlap = playerRadius - (radialDist - object.userData.outerRadius);
                        } 
                        else if (distToPlane < playerRadius) {
                            // Collision with flat face of ring
                            const normalLocal = new THREE.Vector3(0, Math.sign(localPos.y), 0);
                            normal = normalLocal.clone().applyMatrix4(
                                new THREE.Matrix4().extractRotation(ringMatrix));
                            overlap = playerRadius - distToPlane;
                        }
                        
                        if (normal && overlap > 0) {
                            collisionResults.push({
                                object: object,
                                normal: normal,
                                overlap: overlap,
                                elasticity: object.userData.elasticity,
                                mass: object.userData.mass,
                                position: obstacleWorldPos.clone(),
                                relativeVelocity: playerVelocity.clone()
                            });
                        }
                    }
                }
            }
            else if (object.userData.type === 'debris-field') {
                // Handle debris field as a whole first
                const distance = playerPosition.distanceTo(obstacleWorldPos);
                
                if (distance < object.userData.radius + playerRadius) {
                    // Then check individual debris pieces
                    for (let i = 0; i < object.children.length; i++) {
                        const debris = object.children[i];
                        const debrisWorldPos = new THREE.Vector3();
                        debris.getWorldPosition(debrisWorldPos);
                        
                        const debrisDistance = playerPosition.distanceTo(debrisWorldPos);
                        const combinedRadius = playerRadius + debris.userData.radius;
                        
                        if (debrisDistance < combinedRadius) {
                            const normal = new THREE.Vector3().subVectors(playerPosition, debrisWorldPos).normalize();
                            const overlap = combinedRadius - debrisDistance;
                            
                            collisionResults.push({
                                object: debris,
                                normal: normal,
                                overlap: overlap,
                                elasticity: debris.userData.elasticity,
                                mass: debris.userData.mass,
                                position: debrisWorldPos.clone(),
                                relativeVelocity: playerVelocity.clone()
                            });
                        }
                    }
                }
            }
        }
        
        return collisionResults;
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
        
        // Update collider world positions
        for (const collider of this.colliders) {
            collider.object.updateMatrixWorld(true);
        }
    }

    clearChunks() {
        for (const chunk of this.chunks) {
            this.scene.remove(chunk.group);
        }
        this.chunks = [];
        this.colliders = [];
    }
}