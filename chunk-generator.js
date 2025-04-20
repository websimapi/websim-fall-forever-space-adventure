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
        // Get speed magnitude for swept collision detection
        const playerSpeed = playerVelocity.length() + (playerVelocity.y || 0); // Add fall speed
        
        for (const collider of this.colliders) {
            const object = collider.object;
            // Get updated world position from the object directly
            const obstacleWorldPos = collider.getWorldPosition();
            
            // Skip objects that are too far away for optimization
            const roughDistance = playerPosition.distanceTo(obstacleWorldPos);
            const maxCheckDistance = playerRadius + 
                (object.userData.radius || object.userData.outerRadius || 20) + 
                (playerSpeed * 2); // Include velocity in distance check
                
            if (roughDistance > maxCheckDistance) continue;
            
            // Sweep test parameters for high-speed collision detection
            // Calculate expanded collision radius based on velocity
            const sweepRadius = playerRadius + Math.min(playerSpeed * 0.5, playerRadius * 2);
            
            if (object.userData.type === 'obstacle') {
                // Use expanded radius for initial check to catch high-speed collisions
                const distance = playerPosition.distanceTo(obstacleWorldPos);
                const expandedRadius = sweepRadius + object.userData.radius;
                
                if (distance < expandedRadius) {
                    // If potential collision, do a more precise check
                    // Calculate time of impact using ray casting approach
                    const dirToObstacle = new THREE.Vector3().subVectors(obstacleWorldPos, playerPosition).normalize();
                    const velocityAlign = playerVelocity.dot(dirToObstacle);
                    
                    // Only consider if we're moving toward the obstacle
                    if (velocityAlign < 0 || distance < playerRadius + object.userData.radius) {
                        const combinedRadius = playerRadius + object.userData.radius;
                        const overlap = combinedRadius - distance;
                        const normal = new THREE.Vector3().subVectors(playerPosition, obstacleWorldPos).normalize();
                        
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
            else if (object.userData.type === 'tunnel') {
                // Use swept collision detection for tunnels
                const tunnelMatrix = new THREE.Matrix4();
                object.updateWorldMatrix(true, false);
                tunnelMatrix.copy(object.matrixWorld).invert();
                
                // Transform player position and velocity to tunnel's local space
                const localPos = playerPosition.clone().applyMatrix4(tunnelMatrix);
                const localVel = playerVelocity.clone();
                localVel.applyMatrix4(new THREE.Matrix4().extractRotation(tunnelMatrix));
                
                // Extended radius for sweep test
                const extendedRadius = playerRadius + Math.min(playerSpeed * 0.5, playerRadius);
                
                // Check if player is within or approaching the height of the cylinder
                if (Math.abs(localPos.y) <= (object.userData.height / 2 + extendedRadius)) {
                    // Calculate distance to cylinder axis
                    const radialDist = Math.sqrt(localPos.x * localPos.x + localPos.z * localPos.z);
                    
                    // Calculate radial velocity (velocity toward/away from cylinder axis)
                    const radialVel = localVel.x * (localPos.x / radialDist) + 
                                     localVel.z * (localPos.z / radialDist);
                    
                    // For tunnel, we need to check both inside and outside collisions
                    const approachingWall = (radialDist < object.userData.radius && radialVel < 0) ||
                                           (radialDist > object.userData.radius && radialVel > 0);
                    
                    const insideCollision = radialDist + playerRadius > object.userData.radius;
                    const outsideCollision = object.userData.radius > radialDist - playerRadius;
                    
                    if ((insideCollision && outsideCollision) || 
                        (Math.abs(radialDist - object.userData.radius) < extendedRadius && approachingWall)) {
                        
                        // Calculate normal in local space (pointing away from cylinder wall)
                        const normalLocal = new THREE.Vector3(localPos.x, 0, localPos.z);
                        
                        if (radialDist > 0) {
                            normalLocal.normalize();
                        } else {
                            // Edge case: if player is exactly on the cylinder axis
                            normalLocal.set(1, 0, 0);
                        }
                        
                        // If player is inside the tunnel, normal points inward
                        if (radialDist < object.userData.radius) {
                            normalLocal.negate();
                        }
                        
                        // Transform normal to world space
                        const normalWorld = normalLocal.clone();
                        const rotMatrix = new THREE.Matrix4().extractRotation(object.matrixWorld);
                        normalWorld.applyMatrix4(rotMatrix);
                        
                        // Calculate overlap
                        const overlap = Math.abs(radialDist - object.userData.radius) + playerRadius;
                        
                        collisionResults.push({
                            object: object,
                            normal: normalWorld,
                            overlap: overlap > playerRadius ? playerRadius : overlap,
                            elasticity: object.userData.elasticity,
                            mass: object.userData.mass,
                            position: obstacleWorldPos.clone(),
                            relativeVelocity: playerVelocity.clone()
                        });
                    }
                }
            }
            else if (object.userData.type === 'ring') {
                // Use swept collision detection for rings
                const ringMatrix = new THREE.Matrix4();
                object.updateWorldMatrix(true, false);
                ringMatrix.copy(object.matrixWorld).invert();
                
                // Transform player position to ring's local space
                const localPos = playerPosition.clone().applyMatrix4(ringMatrix);
                const localVel = playerVelocity.clone();
                localVel.applyMatrix4(new THREE.Matrix4().extractRotation(ringMatrix));
                
                // Distance to ring plane and extended check distance
                const distToPlane = Math.abs(localPos.y);
                const approachingPlane = (localPos.y > 0 && localVel.y < 0) || 
                                         (localPos.y < 0 && localVel.y > 0);
                const extendedCheckDist = playerRadius + Math.min(playerSpeed * 0.3, playerRadius);
                
                // Radial distance from center in XZ plane
                const radialDist = Math.sqrt(localPos.x * localPos.x + localPos.z * localPos.z);
                
                let collision = false;
                let normal = new THREE.Vector3();
                let overlap = 0;
                
                // Expand checks for high-speed collisions
                // Check collision with ring plane
                if (distToPlane < extendedCheckDist && 
                    (approachingPlane || distToPlane < playerRadius)) {
                    
                    // Check if player is between inner and outer radii (with buffer)
                    const edgeBuffer = Math.min(playerSpeed * 0.2, playerRadius * 0.5);
                    if (radialDist + playerRadius + edgeBuffer > object.userData.innerRadius && 
                        radialDist - playerRadius - edgeBuffer < object.userData.outerRadius) {
                        
                        collision = true;
                        
                        // Normal is along Y axis
                        normal.set(0, Math.sign(localPos.y), 0);
                        overlap = playerRadius - distToPlane;
                    }
                }
                
                // Check collision with inner ring edge
                if (!collision) {
                    const innerEdgeDist = Math.abs(radialDist - object.userData.innerRadius);
                    if (innerEdgeDist < extendedCheckDist && distToPlane < extendedCheckDist) {
                        // Calculate radial velocity component
                        const radialDir = new THREE.Vector3(localPos.x, 0, localPos.z).normalize();
                        const radialVel = localVel.dot(radialDir);
                        
                        // Check if approaching the edge or already penetrating
                        const approachingEdge = (radialDist < object.userData.innerRadius && radialVel > 0) ||
                                              (radialDist > object.userData.innerRadius && radialVel < 0);
                                              
                        if (approachingEdge || innerEdgeDist < playerRadius) {
                            collision = true;
                            
                            // Normal points outward from inner edge
                            normal.set(localPos.x, 0, localPos.z).normalize();
                            if (radialDist < object.userData.innerRadius) {
                                // Player is inside the hole
                                // normal is already correct
                            } else {
                                // Player is in the ring area
                                normal.negate();
                            }
                            
                            overlap = playerRadius - innerEdgeDist;
                        }
                    }
                }
                
                // Check collision with outer ring edge
                if (!collision) {
                    const outerEdgeDist = Math.abs(radialDist - object.userData.outerRadius);
                    if (outerEdgeDist < extendedCheckDist && distToPlane < extendedCheckDist) {
                        // Calculate radial velocity component
                        const radialDir = new THREE.Vector3(localPos.x, 0, localPos.z).normalize();
                        const radialVel = localVel.dot(radialDir);
                        
                        // Check if approaching the edge or already penetrating
                        const approachingEdge = (radialDist < object.userData.outerRadius && radialVel > 0) ||
                                              (radialDist > object.userData.outerRadius && radialVel < 0);
                                              
                        if (approachingEdge || outerEdgeDist < playerRadius) {
                            collision = true;
                            
                            // Normal points outward from outer edge
                            normal.set(localPos.x, 0, localPos.z).normalize();
                            if (radialDist > object.userData.outerRadius) {
                                // Player is outside the ring
                                // normal is already correct
                            } else {
                                // Player is in the ring area
                                normal.negate();
                            }
                            
                            normal.negate(); // Reverse direction for outer edge
                            overlap = playerRadius - outerEdgeDist;
                        }
                    }
                }
                
                if (collision) {
                    // Transform normal to world space
                    const worldNormal = normal.clone();
                    const rotMatrix = new THREE.Matrix4().extractRotation(object.matrixWorld);
                    worldNormal.applyMatrix4(rotMatrix);
                    
                    collisionResults.push({
                        object: object,
                        normal: worldNormal,
                        overlap: overlap,
                        elasticity: object.userData.elasticity,
                        mass: object.userData.mass,
                        position: obstacleWorldPos.clone(),
                        relativeVelocity: playerVelocity.clone()
                    });
                }
            }
            else if (object.userData.type === 'debris-field') {
                // Enhanced debris field collision detection
                const expandedRadius = object.userData.radius + sweepRadius;
                const distance = playerPosition.distanceTo(obstacleWorldPos);
                
                if (distance < expandedRadius) {
                    // Then check individual debris pieces
                    for (let i = 0; i < object.children.length; i++) {
                        const debris = object.children[i];
                        const debrisWorldPos = new THREE.Vector3();
                        debris.getWorldPosition(debrisWorldPos);
                        
                        const debrisDistance = playerPosition.distanceTo(debrisWorldPos);
                        const expandedDebrisRadius = debris.userData.radius + sweepRadius;
                        
                        if (debrisDistance < expandedDebrisRadius) {
                            // Calculate direction of approach
                            const dirToDebris = new THREE.Vector3().subVectors(debrisWorldPos, playerPosition).normalize();
                            const velocityAlign = playerVelocity.dot(dirToDebris);
                            
                            // Only consider if we're moving toward the debris or already overlapping
                            const combinedRadius = playerRadius + debris.userData.radius;
                            if (velocityAlign < 0 || debrisDistance < combinedRadius) {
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