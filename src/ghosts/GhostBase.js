import * as THREE from 'three';
import { GHOST_STATES, GHOST_CONFIG, GHOST_TYPES } from './GhostConfig.js';
import { GHOST_EVENTS } from './GhostEvents.js';
import { GhostModelFactory } from './GhostModels.js';
import { GhostAnimationController } from './GhostAnimations.js';

export class GhostBase {
  constructor(type, scene, navigation, events, floorPlan) {
    this.type = type;
    this.scene = scene;
    this.navigation = navigation;
    this.events = events;
    this.floorPlan = floorPlan;

    this.config = GHOST_CONFIG.types[type] || GHOST_CONFIG.types.wanderer;
    this.id = `${type}_${THREE.MathUtils.generateUUID().slice(0, 8)}`;

    // State Machine
    this.state = GHOST_STATES.DORMANT;
    this.stateTimer = 0;

    // Spatial Position & Heading
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.yaw = 0;
    this.radius = 0.35; // Collision radius

    // Navigation & Pathfinding
    this.path = [];
    this.waypointIdx = 0;
    this.pathRecalcTimer = 0;
    this.currentRoom = 'Unknown';
    this.targetRoom = 'Unknown';

    // Build 3D Humanoid Model & Animation Controller
    if (this.type === GHOST_TYPES.NIGHTMARE) {
      this.meshData = GhostModelFactory.createNightmareMesh();
    } else {
      this.meshData = GhostModelFactory.createWandererMesh();
    }
    this.mesh = this.meshData.root;
    this.animator = new GhostAnimationController(this.meshData, this.type);
    this.scene.add(this.mesh);

    // Grab & Attack
    this.grabTimer = 0;
    this.grabDuration = 0.8; // Brief reaction window before death

    // Stuck Detection & Recovery (Phase 6)
    this.stuckTimer = 0;
    this.stuckThreshold = 2.5; // Seconds of no movement before stuck
    this.stuckRecoveryCooldown = 0;
    this.lastRecoveryTime = 0;
    this.lastRecoveryPos = this.position.clone();
  }

  setState(newState) {
    if (this.state === newState) return;
    const oldState = this.state;
    this.state = newState;
    this.stateTimer = 0;

    if (newState === GHOST_STATES.PURSUING) {
      this.events.emit(GHOST_EVENTS.GHOST_PURSUING, { ghost: this });
    } else if (newState === GHOST_STATES.GRABBING) {
      this.events.emit(GHOST_EVENTS.GHOST_GRABBING, { ghost: this });
    } else if (newState === GHOST_STATES.DISAPPEARING) {
      this.events.emit(GHOST_EVENTS.GHOST_DESPAWNED, { ghost: this });
    }
  }

  spawn(pos) {
    this.position.copy(pos);
    this.position.y = 0.0;
    this.mesh.position.copy(this.position);
    this.mesh.visible = true;

    this.setState(GHOST_STATES.SPAWNING);
    this.events.emit(GHOST_EVENTS.GHOST_SPAWNED, { ghost: this, pos: this.position.clone() });
  }

  despawn() {
    this.setState(GHOST_STATES.DORMANT);
    this.mesh.visible = false;
    this.path = [];
  }

  destroy() {
    this.despawn();
    this.scene.remove(this.mesh);
  }

  // Check if player is detected based on distance, field-of-view, and line-of-sight
  canDetectPlayer(playerPos) {
    const dist = this.position.distanceTo(playerPos);
    if (dist > this.config.detectionRange) return false;

    // Proximity detection: if player is very close (e.g. within 3m), detect regardless of FOV
    if (dist < 3.0) {
      return this.navigation.hasLineOfSight(this.getEyePosition(), playerPos);
    }

    // Field-of-view check
    const toPlayer = new THREE.Vector3().subVectors(playerPos, this.position);
    toPlayer.y = 0;
    toPlayer.normalize();

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const angleDeg = THREE.MathUtils.radToDeg(forward.angleTo(toPlayer));

    if (angleDeg <= this.config.detectionFov / 2) {
      return this.navigation.hasLineOfSight(this.getEyePosition(), playerPos);
    }
    return false;
  }

  getEyePosition() {
    return new THREE.Vector3(this.position.x, 1.6, this.position.z);
  }

  // Stuck detection and recovery (Phase 6)
  updateStuckDetection(dt, oldPos) {
    const distMoved = Math.hypot(this.position.x - oldPos.x, this.position.z - oldPos.z);

    if (distMoved > 0.05) {
      // Made progress
      this.stuckTimer = 0;
      this.lastRecoveryPos.copy(this.position);
    } else {
      // No progress
      this.stuckTimer += dt;

      if (this.stuckTimer >= this.stuckThreshold && this.stuckRecoveryCooldown <= 0) {
        // Ghost is stuck - attempt recovery
        this.recoverFromStuck();
      }
    }

    if (this.stuckRecoveryCooldown > 0) {
      this.stuckRecoveryCooldown -= dt;
    }
  }

  recoverFromStuck() {
    // Pick a random direction to try moving
    const recoveryAngle = Math.random() * Math.PI * 2;
    const recoveryDist = 1.0;
    const recoveryPos = new THREE.Vector3(
      this.position.x + Math.cos(recoveryAngle) * recoveryDist,
      0,
      this.position.z + Math.sin(recoveryAngle) * recoveryDist
    );

    // Check if recovery position is valid
    if (!this.floorPlan.checkCollision(recoveryPos, this.radius)) {
      this.position.copy(recoveryPos);
      this.stuckTimer = 0;
      this.stuckRecoveryCooldown = 1.0; // Cooldown before next recovery attempt
    } else {
      // Recalculate path to escape
      this.path = this.navigation.findPath(this.position, this.navigation.getRandomNode(this.currentRoom).pos);
      this.waypointIdx = 0;
      this.stuckTimer = 0;
      this.stuckRecoveryCooldown = 2.0;
    }
  }

  // Move along calculated waypoint path
  followPath(speed, dt) {
    if (this.path.length === 0 || this.waypointIdx >= this.path.length) {
      return true; // Reached end of path
    }

    const targetWaypoint = this.path[this.waypointIdx];
    const distToTarget = Math.hypot(targetWaypoint.x - this.position.x, targetWaypoint.z - this.position.z);

    if (distToTarget < 0.45) {
      this.waypointIdx++;
      if (this.waypointIdx >= this.path.length) {
        return true; // Finished path
      }
    }

    // Store old position for stuck detection
    const oldPos = this.position.clone();

    // Direction to next waypoint
    const nextWP = this.path[this.waypointIdx];
    const dx = nextWP.x - this.position.x;
    const dz = nextWP.z - this.position.z;
    const len = Math.hypot(dx, dz);

    if (len > 0.001) {
      const step = Math.min(speed * dt, len);
      const nx = dx / len;
      const nz = dz / len;

      const targetYaw = Math.atan2(-nx, -nz);
      // Smooth turning toward direction of movement
      let diff = targetYaw - this.yaw;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.yaw += diff * Math.min(dt * 6.0, 1.0);

      // Candidate position with obstacle collision test
      const candidateX = this.position.x + nx * step;
      const candidateZ = this.position.z + nz * step;
      const candidatePos = new THREE.Vector3(candidateX, 0, candidateZ);

      // Verify ghost does not clip into walls or solid obstacles
      if (!this.floorPlan.checkCollision(candidatePos, this.radius)) {
        this.position.x = candidateX;
        this.position.z = candidateZ;
      } else {
        // Slide along X or Z if blocked
        if (!this.floorPlan.checkCollision(new THREE.Vector3(candidateX, 0, this.position.z), this.radius)) {
          this.position.x = candidateX;
        } else if (!this.floorPlan.checkCollision(new THREE.Vector3(this.position.x, 0, candidateZ), this.radius)) {
          this.position.z = candidateZ;
        }
      }
    }

    // Check if stuck (Phase 6)
    this.updateStuckDetection(dt, oldPos);

    return false;
  }

  // Update room location
  updateRoom() {
    this.currentRoom = this.floorPlan.getCurrentRoom(this.position);
  }

  // Base update called each animation frame
  update(dt, playerPos, playerRoom) {
    if (this.state === GHOST_STATES.DORMANT) return;

    this.stateTimer += dt;
    this.updateRoom();

    // Sync 3D mesh position and yaw rotation
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;

    // Update procedural humanoid animation
    this.animator.update(dt, this.state, this.config.walkSpeed);
  }
}
