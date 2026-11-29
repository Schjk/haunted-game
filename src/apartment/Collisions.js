import * as THREE from 'three';

export class CollisionSystem {
  constructor(colliders = []) {
    this.colliders = colliders;
  }

  addCollider(box3) {
    this.colliders.push(box3);
  }

  // Check if a sphere / cylinder at position with radius intersects any collider
  checkCollision(position, radius = 0.35) {
    const min = new THREE.Vector3(
      position.x - radius,
      position.y - 0.5,
      position.z - radius
    );
    const max = new THREE.Vector3(
      position.x + radius,
      position.y + 0.5,
      position.z + radius
    );
    const playerBox = new THREE.Box3(min, max);

    for (let i = 0; i < this.colliders.length; i++) {
      if (this.colliders[i].intersectsBox(playerBox)) {
        return true;
      }
    }
    return false;
  }

  // Smooth collision response with wall-sliding:
  // Attempts to move to targetPos. If collision occurs on both axes, tries moving only on X, then only on Z.
  resolveMovement(currentPos, intendedPos, radius = 0.35) {
    // 1. Try full movement
    if (!this.checkCollision(intendedPos, radius)) {
      return intendedPos;
    }

    // 2. Slide along Z wall (move only in X)
    const testX = new THREE.Vector3(intendedPos.x, currentPos.y, currentPos.z);
    if (!this.checkCollision(testX, radius)) {
      return testX;
    }

    // 3. Slide along X wall (move only in Z)
    const testZ = new THREE.Vector3(currentPos.x, currentPos.y, intendedPos.z);
    if (!this.checkCollision(testZ, radius)) {
      return testZ;
    }

    // 4. Blocked completely
    return currentPos;
  }

  // Debug helper to render collision wireframe boxes if needed
  createDebugHelper() {
    const group = new THREE.Group();
    group.name = 'Collision_Debug_Wireframes';

    for (const box of this.colliders) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const geo = new THREE.BoxGeometry(size.x, size.y, size.z);
      const wire = new THREE.WireframeGeometry(geo);
      const line = new THREE.LineSegments(
        wire,
        new THREE.LineBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.25 })
      );
      line.position.copy(center);
      group.add(line);
    }
    return group;
  }
}
