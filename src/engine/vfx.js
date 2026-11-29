import * as THREE from 'three';

export class VFXManager {
  constructor(parentGroup) {
    this.group = new THREE.Group();
    parentGroup.add(this.group);
    this.particles = [];
    this.rings = [];
    this.shakeIntensity = 0;

    this.shardGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.ringGeo = new THREE.TorusGeometry(1, 0.045, 10, 40);
  }

  triggerShake(amount = 0.25) {
    this.shakeIntensity = Math.min(0.65, Math.max(this.shakeIntensity, amount));
  }

  spawnBurst(position, hexColor = 0xffc845, count = 16, speed = 5.2) {
    const baseMat = new THREE.MeshStandardMaterial({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      transparent: true,
      opacity: 1
    });

    for (let i = 0; i < count; i++) {
      const mat = i % 4 === 0
        ? new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xffe8a3,
            emissiveIntensity: 1.8,
            transparent: true
          })
        : baseMat.clone();

      const mesh = new THREE.Mesh(this.shardGeo, mat);
      mesh.position.copy(position);
      const scale = 0.65 + Math.random() * 1.1;
      mesh.scale.setScalar(scale);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = (0.45 + Math.random() * 0.85) * speed;
      const vel = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.sin(phi) * Math.sin(theta) * spd,
        Math.cos(phi) * spd * 0.75
      );

      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel,
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
        life: 1.0
      });
    }
  }

  spawnShockwave(position, hexColor = 0xffb82e, maxScale = 2.4) {
    const mat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.92
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.copy(position);
    mesh.scale.setScalar(0.18);
    this.group.add(mesh);
    this.rings.push({ mesh, maxScale, life: 1.0 });
  }

  update(dt, cameraOffsetTarget = null) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt * 1.9;
      if (p.life <= 0) {
        this.group.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.multiplyScalar(0.95);
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotSpeed.x * dt;
      p.mesh.rotation.y += p.rotSpeed.y * dt;
      p.mesh.scale.multiplyScalar(0.97);
      p.mesh.material.opacity = p.life;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt * 2.4;
      if (r.life <= 0) {
        this.group.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const nextScale = THREE.MathUtils.lerp(r.mesh.scale.x, r.maxScale, dt * 10);
      r.mesh.scale.setScalar(nextScale);
      r.mesh.material.opacity = r.life;
    }

    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.8);
      if (cameraOffsetTarget) {
        cameraOffsetTarget.set(
          (Math.random() - 0.5) * this.shakeIntensity,
          (Math.random() - 0.5) * this.shakeIntensity,
          0
        );
      }
    } else if (cameraOffsetTarget) {
      cameraOffsetTarget.set(0, 0, 0);
    }
  }

  clear() {
    this.particles.forEach((p) => {
      this.group.remove(p.mesh);
      p.mesh.material.dispose();
    });
    this.rings.forEach((r) => {
      this.group.remove(r.mesh);
      r.mesh.material.dispose();
    });
    this.particles = [];
    this.rings = [];
    this.shakeIntensity = 0;
  }
}
