import * as THREE from 'three';

export class CollisionManager {
    constructor() {
        this.colliders = [];
    }

    addCollider(object, chunk, localPosition) {
        this.colliders.push({
            object: object,
            chunk: chunk,
            localPosition: new THREE.Vector3(localPosition.x, localPosition.y, localPosition.z),
            type: object.userData.type,
            getWorldPosition: () => {
                const worldPos = new THREE.Vector3();
                object.getWorldPosition(worldPos);
                return worldPos;
            }
        });
    }

    removeChunkColliders(chunk) {
        this.colliders = this.colliders.filter(collider => collider.chunk !== chunk);
    }

    clearAllColliders() {
        this.colliders = [];
    }

    updateColliderPositions() {
        for (const collider of this.colliders) {
            collider.object.updateMatrixWorld(true);
        }
    }

    checkCollisions(playerPosition, playerRadius, playerVelocity) {
        const collisionResults = [];
        
        for (const collider of this.colliders) {
            const object = collider.object;
            // Get updated world position from the object directly
            const obstacleWorldPos = collider.getWorldPosition();
            
            if (object.userData.type === 'obstacle') {
                this.checkObstacleCollision(
                    object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults
                );
            } 
            else if (object.userData.type === 'tunnel') {
                this.checkTunnelCollision(
                    object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults
                );
            }
            else if (object.userData.type === 'ring') {
                this.checkRingCollision(
                    object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults
                );
            }
            else if (object.userData.type === 'debris-field') {
                this.checkDebrisFieldCollision(
                    object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults
                );
            }
        }
        
        return collisionResults;
    }

    checkObstacleCollision(object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults) {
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
                position: obstacleWorldPos.clone(),
                relativeVelocity: playerVelocity.clone()
            });
        }
    }

    checkTunnelCollision(object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults) {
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
                
                collisionResults.push({
                    object: object,
                    normal: normalWorld,
                    overlap: playerRadius - distToWall,
                    elasticity: object.userData.elasticity,
                    mass: object.userData.mass,
                    position: obstacleWorldPos.clone(),
                    relativeVelocity: playerVelocity.clone()
                });
            }
        }
    }

    checkRingCollision(object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults) {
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

    checkDebrisFieldCollision(object, obstacleWorldPos, playerPosition, playerRadius, playerVelocity, collisionResults) {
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