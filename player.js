import * as THREE from 'three';

export class Player {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        
        // Player state
        this.position = new THREE.Vector3(0, 0, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.acceleration = new THREE.Vector3(0, 0, 0);
        
        // Control states
        this.controls = {
            left: false,
            right: false,
            forward: false,
            backward: false,
            boost: false
        };
        
        // Player settings
        this.movementSpeed = 0.5;
        this.boostMultiplier = 2.0;
        this.damping = 0.92; // Air resistance
        this.maxVelocity = 1.0;
        
        // Physics properties
        this.radius = 1.0;
        this.mass = 10;
        this.elasticity = 0.5; // Bounciness factor
        this.health = 100;
        this.invulnerableTime = 0;
        
        // Create player spaceship
        this.createPlayerModel();
        
        // Particle trail effect
        this.createParticleTrail();
        
        // Collision effect
        this.createCollisionEffect();
    }

    createPlayerModel() {
        // Create a simple spaceship model
        const shipGroup = new THREE.Group();
        
        // Body
        const bodyGeometry = new THREE.ConeGeometry(0.5, 2, 8);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0x3399ff,
            metalness: 0.8,
            roughness: 0.2,
            emissive: 0x0044ff,
            emissiveIntensity: 0.5
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.rotation.x = Math.PI; // Point downward
        shipGroup.add(body);
        
        // Wings
        const wingGeometry = new THREE.BoxGeometry(1.5, 0.1, 0.5);
        const wingMaterial = new THREE.MeshStandardMaterial({
            color: 0x2277dd,
            metalness: 0.5,
            roughness: 0.5
        });
        const wings = new THREE.Mesh(wingGeometry, wingMaterial);
        wings.position.y = 0.3;
        shipGroup.add(wings);
        
        // Engines glow
        const engineGeometry = new THREE.SphereGeometry(0.2, 16, 16);
        const engineMaterial = new THREE.MeshStandardMaterial({
            color: 0xff3300,
            emissive: 0xff5500,
            emissiveIntensity: 1
        });
        const engineLeft = new THREE.Mesh(engineGeometry, engineMaterial);
        engineLeft.position.set(-0.4, 0.6, 0);
        engineLeft.scale.set(1, 0.5, 1);
        shipGroup.add(engineLeft);
        
        const engineRight = engineLeft.clone();
        engineRight.position.set(0.4, 0.6, 0);
        shipGroup.add(engineRight);
        
        // Add a point light for the engine glow
        const engineLight = new THREE.PointLight(0xff5500, 1, 10);
        engineLight.position.set(0, 0.7, 0);
        shipGroup.add(engineLight);
        
        // Make the ship a bit smaller and add it to the scene
        shipGroup.scale.set(0.6, 0.6, 0.6);
        this.model = shipGroup;
        this.scene.add(this.model);
    }

    createParticleTrail() {
        const particleCount = 100;
        const particleGeometry = new THREE.BufferGeometry();
        
        // Create particle positions and other attributes
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        const lifetimes = new Float32Array(particleCount);
        
        for (let i = 0; i < particleCount; i++) {
            // Initialize positions behind the ship
            positions[i * 3] = (Math.random() - 0.5) * 0.3;
            positions[i * 3 + 1] = Math.random() * 2 + 0.5; // Behind the ship
            positions[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
            
            // Engine colors: orange to blue
            colors[i * 3] = Math.random() * 0.5 + 0.5; // R: 0.5-1.0
            colors[i * 3 + 1] = Math.random() * 0.3; // G: 0-0.3
            colors[i * 3 + 2] = Math.random() * 0.5; // B: 0-0.5
            
            // Random sizes
            sizes[i] = Math.random() * 0.1 + 0.05;
            
            // Initialize lifetimes
            lifetimes[i] = Math.random();
        }
        
        particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // Custom shader material for particles
        const particleMaterial = new THREE.PointsMaterial({
            size: 0.1,
            transparent: true,
            vertexColors: true,
            blending: THREE.AdditiveBlending
        });
        
        this.particles = new THREE.Points(particleGeometry, particleMaterial);
        this.particles.frustumCulled = false;
        this.scene.add(this.particles);
        
        // Store lifetime data for animation
        this.particleLifetimes = lifetimes;
    }
    
    createCollisionEffect() {
        // Create a mesh for collision effect
        const geometry = new THREE.SphereGeometry(this.radius * 1.5, 16, 16);
        const material = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0,
            wireframe: true
        });
        
        this.collisionEffect = new THREE.Mesh(geometry, material);
        this.scene.add(this.collisionEffect);
    }

    handleKeyDown(event) {
        switch (event.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                this.controls.left = true;
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                this.controls.right = true;
                break;
            case 'ArrowUp':
            case 'w':
            case 'W':
                this.controls.forward = true;
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                this.controls.backward = true;
                break;
            case 'Shift':
                this.controls.boost = true;
                break;
        }
    }

    handleKeyUp(event) {
        switch (event.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                this.controls.left = false;
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                this.controls.right = false;
                break;
            case 'ArrowUp':
            case 'w':
            case 'W':
                this.controls.forward = false;
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                this.controls.backward = false;
                break;
            case 'Shift':
                this.controls.boost = false;
                break;
        }
    }

    handleSubstepCollision(substepPosition, collisionResults, stepFraction) {
        // Flash collision effect
        this.showCollisionEffect();
        
        // Sort collisions by overlap (handle biggest penetrations first)
        collisionResults.sort((a, b) => b.overlap - a.overlap);
        
        let totalImpulse = new THREE.Vector3(0, 0, 0);
        let positionCorrected = false;
        
        // Process each collision
        for (const collision of collisionResults) {
            // Separate objects (resolve penetration) - only do this once
            if (!positionCorrected) {
                // Use the substep position when resolving collisions
                this.position.copy(substepPosition);
                this.position.add(collision.normal.clone().multiplyScalar(collision.overlap));
                positionCorrected = true;
            }
            
            // Calculate relative velocity along the normal
            const velocityAlongNormal = this.velocity.dot(collision.normal);
            
            // Only bounce if we're moving toward the object
            if (velocityAlongNormal < 0) {
                // Calculate impulse scalar
                const combinedElasticity = (this.elasticity + collision.elasticity) / 2;
                const combinedMass = this.mass + collision.mass;
                const impulseScalar = -(1 + combinedElasticity) * velocityAlongNormal * 
                                     (this.mass * collision.mass / combinedMass);
                
                // Calculate impulse vector
                const impulse = collision.normal.clone().multiplyScalar(impulseScalar);
                
                // Apply velocity change based on impulse and mass
                // Cap the maximum velocity change to prevent extreme bounces at high speeds
                const maxVelocityChange = 1.5;
                const velocityChange = impulse.divideScalar(this.mass);
                
                if (velocityChange.length() > maxVelocityChange) {
                    velocityChange.normalize().multiplyScalar(maxVelocityChange);
                }
                
                totalImpulse.add(velocityChange);
                
                // Apply damage based on impact strength (if not invulnerable)
                if (this.invulnerableTime <= 0) {
                    // Higher damage for stronger impacts, but cap it to prevent excessive damage at high speeds
                    const impactSpeed = Math.min(Math.abs(velocityAlongNormal), 2.0);
                    const damage = Math.min(impactSpeed * 15, 25);
                    
                    if (damage > 5) {  // Only apply damage for significant impacts
                        this.health -= damage;
                        this.invulnerableTime = 30; // Frames of invulnerability
                        
                        // Add impact visual feedback
                        this.addImpactEffect(collision.position, impactSpeed);
                    }
                }
            }
        }
        
        // Apply accumulated impulse to velocity
        this.velocity.add(totalImpulse);
        
        // Extra damping for high-speed collisions to increase stability
        if (this.velocity.length() > this.maxVelocity * 0.8) {
            this.velocity.multiplyScalar(0.85);
        }
    }

    handleCollisions(collisionResults) {
        // Flash collision effect
        this.showCollisionEffect();
        
        // Sort collisions by overlap (handle biggest penetrations first)
        collisionResults.sort((a, b) => b.overlap - a.overlap);
        
        let totalImpulse = new THREE.Vector3(0, 0, 0);
        let positionCorrected = false;
        
        // Process each collision
        for (const collision of collisionResults) {
            // Separate objects (resolve penetration) - only do this once
            if (!positionCorrected) {
                this.position.add(collision.normal.clone().multiplyScalar(collision.overlap));
                positionCorrected = true;
            }
            
            // Calculate relative velocity along the normal
            const velocityAlongNormal = this.velocity.dot(collision.normal);
            
            // Only bounce if we're moving toward the object
            if (velocityAlongNormal < 0) {
                // Calculate impulse scalar
                const combinedElasticity = (this.elasticity + collision.elasticity) / 2;
                const combinedMass = this.mass + collision.mass;
                const impulseScalar = -(1 + combinedElasticity) * velocityAlongNormal * 
                                      (this.mass * collision.mass / combinedMass);
                
                // Calculate impulse vector
                const impulse = collision.normal.clone().multiplyScalar(impulseScalar);
                
                // Accumulate impulses
                totalImpulse.add(impulse.divideScalar(this.mass));
                
                // Apply damage based on impact strength (if not invulnerable)
                if (this.invulnerableTime <= 0) {
                    // Higher damage for stronger impacts
                    const impactSpeed = Math.abs(velocityAlongNormal);
                    const damage = Math.min(impactSpeed * 15, 25);
                    
                    if (damage > 5) {  // Only apply damage for significant impacts
                        this.health -= damage;
                        this.invulnerableTime = 30; // Frames of invulnerability
                        
                        // Add impact visual feedback
                        this.addImpactEffect(collision.position, impactSpeed);
                    }
                }
            }
        }
        
        // Apply accumulated impulse to velocity
        this.velocity.add(totalImpulse);
    }
    
    addImpactEffect(position, strength) {
        // Create a flash at the impact point
        const impactGeometry = new THREE.SphereGeometry(strength * 0.2, 8, 8);
        const impactMaterial = new THREE.MeshBasicMaterial({
            color: 0xffff00,
            transparent: true,
            opacity: 0.8
        });
        
        const impact = new THREE.Mesh(impactGeometry, impactMaterial);
        impact.position.copy(position);
        this.scene.add(impact);
        
        // Animate and remove the impact effect
        let size = 1.0;
        let opacity = 0.8;
        
        const animateImpact = () => {
            size *= 1.1;
            opacity -= 0.05;
            
            impact.scale.set(size, size, size);
            impact.material.opacity = opacity;
            
            if (opacity > 0) {
                requestAnimationFrame(animateImpact);
            } else {
                this.scene.remove(impact);
                impact.geometry.dispose();
                impact.material.dispose();
            }
        };
        
        requestAnimationFrame(animateImpact);
    }
    
    update(fallSpeed, collisionResults) {
        // Reset acceleration
        this.acceleration.set(0, 0, 0);
        
        // Apply control inputs to acceleration
        const moveSpeed = this.controls.boost ? 
            this.movementSpeed * this.boostMultiplier : 
            this.movementSpeed;
        
        if (this.controls.left) this.acceleration.x -= moveSpeed;
        if (this.controls.right) this.acceleration.x += moveSpeed;
        if (this.controls.forward) this.acceleration.z -= moveSpeed;
        if (this.controls.backward) this.acceleration.z += moveSpeed;
        
        // Handle regular collision response if not already handled in substep
        if (collisionResults && collisionResults.length > 0) {
            this.handleCollisions(collisionResults);
        }
        
        // Update velocity with acceleration and damping
        this.velocity.add(this.acceleration);
        this.velocity.multiplyScalar(this.damping);
        
        // Strict velocity limit to prevent tunneling
        const currentSpeed = this.velocity.length();
        if (currentSpeed > this.maxVelocity) {
            this.velocity.normalize().multiplyScalar(this.maxVelocity);
        }
        
        // Update position based on velocity
        this.position.add(this.velocity);
        
        // Fall down
        this.position.y -= fallSpeed * 0.1;
        
        // Update model position
        this.model.position.copy(this.position);
        
        // Tilt the ship based on movement
        const targetRotationX = this.velocity.z * 0.5;
        const targetRotationZ = -this.velocity.x * 0.5;
        
        this.model.rotation.x = Math.PI + targetRotationX;
        this.model.rotation.z = targetRotationZ;
        
        // Update camera to follow player with downward view
        this.camera.position.set(
            this.position.x,
            this.position.y + 8, // Position camera higher above player
            this.position.z + 2  // Reduced z-offset for more downward angle
        );
        this.camera.lookAt(new THREE.Vector3(
            this.position.x,
            this.position.y - 10, // Look at a point below the player
            this.position.z
        ));
        
        // Update particle trail
        this.updateParticleTrail(fallSpeed);
        
        // Update collision effect
        this.updateCollisionEffect();
        
        // Decrease invulnerable time
        if (this.invulnerableTime > 0) {
            this.invulnerableTime--;
        }
    }
    
    showCollisionEffect() {
        // Make collision effect visible and position it
        this.collisionEffect.position.copy(this.position);
        this.collisionEffect.material.opacity = 0.7;
        this.collisionEffect.scale.set(1, 1, 1);
    }
    
    updateCollisionEffect() {
        // Fade out collision effect
        if (this.collisionEffect.material.opacity > 0) {
            this.collisionEffect.material.opacity -= 0.05;
            this.collisionEffect.scale.multiplyScalar(1.05);
        }
    }

    updateParticleTrail(fallSpeed) {
        const positions = this.particles.geometry.attributes.position.array;
        const colors = this.particles.geometry.attributes.color.array;
        
        for (let i = 0; i < this.particleLifetimes.length; i++) {
            // Update lifetime
            this.particleLifetimes[i] -= 0.01 * (fallSpeed / 5);
            
            // If particle is "dead", reset it
            if (this.particleLifetimes[i] <= 0) {
                // Reset position to behind the ship
                positions[i * 3] = this.position.x + (Math.random() - 0.5) * 0.3;
                positions[i * 3 + 1] = this.position.y + Math.random() * 0.5 + 0.5;
                positions[i * 3 + 2] = this.position.z + (Math.random() - 0.5) * 0.3;
                
                // Reset color
                colors[i * 3] = Math.random() * 0.5 + 0.5; // R
                colors[i * 3 + 1] = Math.random() * 0.3; // G
                colors[i * 3 + 2] = Math.random() * 0.5; // B
                
                // Reset lifetime
                this.particleLifetimes[i] = 1.0;
            } else {
                // Move particle upward (appears to fall behind as player falls)
                positions[i * 3 + 1] += 0.1;
                
                // Fade out by adjusting color alpha (not implemented in basic material)
                // We could switch to ShaderMaterial for more control
            }
        }
        
        // Update BufferGeometry
        this.particles.geometry.attributes.position.needsUpdate = true;
        this.particles.geometry.attributes.color.needsUpdate = true;
    }

    getPosition() {
        return this.position;
    }
    
    getRadius() {
        return this.radius;
    }
    
    getVelocity() {
        return this.velocity;
    }
    
    getHealth() {
        return this.health;
    }
    
    reset() {
        this.position.set(0, 0, 0);
        this.velocity.set(0, 0, 0);
        this.acceleration.set(0, 0, 0);
        this.health = 100;
        this.invulnerableTime = 0;
        this.controls = {
            left: false,
            right: false,
            forward: false,
            backward: false,
            boost: false
        };
    }
}