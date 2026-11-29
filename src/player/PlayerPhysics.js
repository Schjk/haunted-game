import * as THREE from 'three';

export class PlayerPhysics {
  constructor(floorPlan, collisionSystem) {
    this.floorPlan = floorPlan;
    this.collisions = collisionSystem;

    // Player physical dimensions
    this.eyeHeight = 1.7; // Camera height above feet
    this.playerHeight = 1.8;
    this.radius = 0.32; // Collision cylinder radius

    // Kinematics
    this.position = new THREE.Vector3(4.25, 0, 3.2); // Feet position on floor (Y = 0)
    this.velocity = new THREE.Vector3(0, 0, 0);

    // Tuned movement constants
    this.walkSpeed = 2.8; // m/s
    this.sprintSpeed = 5.0; // m/s
    this.accel = 16.0;
    this.damping = 10.0;
    this.gravity = 18.0; // m/s^2
    this.jumpForce = 5.2; // m/s

    // State
    this.isGrounded = true;
    this.canJump = true;
    this.lastSafePosition = this.position.clone();
    this.lastSafeRoom = 'Living Room';
  }

  jump() {
    if (this.isGrounded && this.canJump) {
      this.velocity.y = this.jumpForce;
      this.isGrounded = false;
      this.canJump = false;
      return true;
    }
    return false;
  }

  update(dt, inputDir, isSprinting, cameraYaw) {
    // 1. Calculate intended horizontal acceleration in camera space
    const targetSpeed = isSprinting ? this.sprintSpeed : this.walkSpeed;

    const wishDir = new THREE.Vector3();
    if (inputDir.lengthSq() > 0.001) {
      // Rotate input direction by camera yaw
      const forward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
      const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));

      wishDir.addScaledVector(forward, inputDir.z); // forward/backward
      wishDir.addScaledVector(right, inputDir.x); // strafe
      wishDir.normalize();
    }

    const targetVelX = wishDir.x * targetSpeed;
    const targetVelZ = wishDir.z * targetSpeed;

    // Smooth horizontal acceleration / friction damping
    this.velocity.x += (targetVelX - this.velocity.x) * Math.min(this.accel * dt, 1.0);
    this.velocity.z += (targetVelZ - this.velocity.z) * Math.min(this.accel * dt, 1.0);

    // 2. Apply Gravity & Vertical Movement
    if (!this.isGrounded) {
      this.velocity.y -= this.gravity * dt;
      // Terminal velocity clamp
      this.velocity.y = Math.max(this.velocity.y, -25.0);
    }

    // 3. Move Horizontally with Smooth Wall-Sliding Collision
    const deltaX = this.velocity.x * dt;
    const deltaZ = this.velocity.z * dt;

    if (Math.abs(deltaX) > 0.0001 || Math.abs(deltaZ) > 0.0001) {
      const currentPos = this.position.clone();
      const nextPos = currentPos.clone().add(new THREE.Vector3(deltaX, 0, deltaZ));

      // Resolve collision with sliding
      const resolvedPos = this.collisions.resolveMovement(currentPos, nextPos, this.radius);
      this.position.x = resolvedPos.x;
      this.position.z = resolvedPos.z;
    }

    // 4. Move Vertically & Ground / Floor Detection
    this.position.y += this.velocity.y * dt;

    // Floor height in the apartment is Y = 0 (with threshold steps up to Y = 0.04)
    const targetFloorY = 0.0;

    if (this.position.y <= targetFloorY + 0.02) {
      this.position.y = targetFloorY;
      this.velocity.y = 0;
      this.isGrounded = true;
      this.canJump = true;

      // Update safe position for recovery
      if (this.floorPlan && this.floorPlan.isInsideApartment(this.position)) {
        this.lastSafePosition.copy(this.position);
        this.lastSafeRoom = this.floorPlan.getCurrentRoom(this.position);
      }
    } else {
      this.isGrounded = false;
    }

    // 5. EMERGENCY RECOVERY MECHANISM
    // If player somehow clips below the floor or outside the apartment bounds
    if (this.position.y < -1.2 || (this.floorPlan && !this.floorPlan.isInsideApartment(this.position) && this.position.y > 0.5)) {
      console.warn(`[RECOVERY] Player fell or clipped outside apartment at (${this.position.x.toFixed(2)}, ${this.position.y.toFixed(2)}, ${this.position.z.toFixed(2)}). Recovering to last safe position in ${this.lastSafeRoom}.`);
      this.position.copy(this.lastSafePosition);
      this.position.y = 0.0;
      this.velocity.set(0, 0, 0);
      this.isGrounded = true;
      this.canJump = true;
    }

    return this.position;
  }

  getEyePosition() {
    return new THREE.Vector3(
      this.position.x,
      this.position.y + this.eyeHeight,
      this.position.z
    );
  }

  teleport(x, z) {
    this.position.set(x, 0, z);
    this.velocity.set(0, 0, 0);
    this.isGrounded = true;
    this.canJump = true;
    this.lastSafePosition.copy(this.position);
  }
}
