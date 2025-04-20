import * as THREE from 'three';

export class ObstacleFactory {
    constructor(debugMode = false) {
        this.debugMode = debugMode;
        this.obstacleColors = [0x8844aa, 0x4488aa, 0x44aa88, 0xaa8844, 0xaa4488];
    }

    getRandomColor() {
        return this.obstacleColors[Math.floor(Math.random() * this.obstacleColors.length)];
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

    addColliderVisualization(obstacle, chunk) {
        if (!this.debugMode) return;
        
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
}