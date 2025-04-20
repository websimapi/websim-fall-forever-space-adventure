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
        
        // Add collision properties
        this.isInvulnerable = false;
        this.invulnerabilityTime = 1000; // ms
        this.collisionSlowdown = 0.5; // 50% speed reduction on hit
        this.collisionRecoveryRate = 0.02; // How fast speed recovers
        this.collisionRadius = 1.0;
        this.currentSpeedMultiplier = 1.0;
        
        // Create player spaceship
        this.createPlayerModel();
        
        // Particle trail effect
        this.createParticleTrail();
        
        // Add collision feedback effect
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
        // Create a sphere to show collision radius
        const collisionGeometry = new THREE.SphereGeometry(this.collisionRadius, 16, 16);
        const collisionMaterial = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            transparent: true,
            opacity: 0,
            wireframe: true
        });
        this.collisionSphere = new THREE.Mesh(collisionGeometry, collisionMaterial);
        this.model.add(this.collisionSphere);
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

    handleCollision() {
        if (!this.isInvulnerable) {
            // Apply slowdown
            this.currentSpeedMultiplier = this.collisionSlowdown;
            
            // Make player invulnerable briefly
            this.isInvulnerable = true;
            
            // Visual feedback
            this.showCollisionEffect();
            
            // Reset invulnerability after delay
            setTimeout(() => {
                this.isInvulnerable = false;
            }, this.invulnerabilityTime);
        }
    }

    showCollisionEffect() {
        // Flash the collision sphere
        const flashDuration = 200;
        const flashCount = 3;
        
        const flash = (count) => {
            if (count <= 0) {
                this.collisionSphere.material.opacity = 0;
                return;
            }
            
            this.collisionSphere.material.opacity = 0.5;
            setTimeout(() => {
                this.collisionSphere.material.opacity = 0;
                setTimeout(() => flash(count - 1), flashDuration);
            }, flashDuration);
        };
        
        flash(flashCount);
        
        // Make ship model flash red
        this.model.traverse((child) => {
            if (child.material) {
                child.material.emissive = new THREE.Color(0xff0000);
                setTimeout(() => {
                    child.material.emissive = child.material.originalEmissive || new THREE.Color(0x000000);
                }, this.invulnerabilityTime);
            }
        });
    }

    update(fallSpeed) {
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
        
        // Update velocity with acceleration and damping
        this.velocity.add(this.acceleration);
        this.velocity.multiplyScalar(this.damping);
        
        // Limit max velocity
        if (this.velocity.length() > this.maxVelocity) {
            this.velocity.normalize().multiplyScalar(this.maxVelocity);
        }
        
        // Gradually recover speed after collision
        if (this.currentSpeedMultiplier < 1.0) {
            this.currentSpeedMultiplier = Math.min(
                1.0, 
                this.currentSpeedMultiplier + this.collisionRecoveryRate
            );
        }
        
        // Apply speed multiplier to movement
        this.velocity.multiplyScalar(this.currentSpeedMultiplier);
        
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

    getCollisionRadius() {
        return this.collisionRadius;
    }

    isCurrentlyInvulnerable() {
        return this.isInvulnerable;
    }

    reset() {
        this.position.set(0, 0, 0);
        this.velocity.set(0, 0, 0);
        this.acceleration.set(0, 0, 0);
        this.controls = {
            left: false,
            right: false,
            forward: false,
            backward: false,
            boost: false
        };
    }
}