import * as THREE from 'three';
import { GHOST_STATES, GHOST_TYPES } from './GhostConfig.js';
import { GHOST_EVENTS } from './GhostEvents.js';
import { GhostBase } from './GhostBase.js';

// ============================================================================
// 1. THE WANDERER — SLOW, INJURED, TERRIFYING ROAMER
// ============================================================================
export class WandererGhost extends GhostBase {
  constructor(scene, navigation, events, floorPlan) {
    super(GHOST_TYPES.WANDERER, scene, navigation, events, floorPlan);
    this.searchTimer = 0;
  }

  update(dt, playerPos, playerRoom) {
    super.update(dt, playerPos, playerRoom);
    if (this.state === GHOST_STATES.DORMANT) return;

    const distToPlayer = this.position.distanceTo(playerPos);

    switch (this.state) {
      case GHOST_STATES.SPAWNING:
        if (this.stateTimer >= 1.5) {
          this.setState(GHOST_STATES.WANDERING);
          this.pickNewWanderDestination();
        }
        break;

      case GHOST_STATES.WANDERING:
        // Detection check: proximity & line of sight
        if (this.canDetectPlayer(playerPos)) {
          this.events.emit(GHOST_EVENTS.GHOST_DETECTED_PLAYER, { ghost: this, room: this.currentRoom });
          this.setState(GHOST_STATES.STALKING);
          this.recalcPathTo(playerPos);
          break;
        }

        // Move along path with slow injured limp
        if (this.followPath(this.config.walkSpeed, dt)) {
          this.setState(GHOST_STATES.IDLE);
        }
        break;

      case GHOST_STATES.IDLE:
        if (this.canDetectPlayer(playerPos)) {
          this.setState(GHOST_STATES.STALKING);
          this.recalcPathTo(playerPos);
          break;
        }
        // Pause and look around room before limping onward
        if (this.stateTimer >= 3.0) {
          this.setState(GHOST_STATES.WANDERING);
          this.pickNewWanderDestination();
        }
        break;

      case GHOST_STATES.STALKING:
        // When closing in within 5m or player flees, accelerate to frantic limping pursuit
        if (distToPlayer <= 5.0) {
          this.setState(GHOST_STATES.PURSUING);
          break;
        }

        this.pathRecalcTimer += dt;
        if (this.pathRecalcTimer >= 1.4) {
          this.pathRecalcTimer = 0;
          this.recalcPathTo(playerPos);
        }
        this.followPath(this.config.walkSpeed * 1.15, dt);

        if (distToPlayer <= this.config.grabRange) {
          this.setState(GHOST_STATES.GRABBING);
        }
        break;

      case GHOST_STATES.PURSUING:
        this.pathRecalcTimer += dt;
        if (this.pathRecalcTimer >= 0.5) {
          this.pathRecalcTimer = 0;
          this.recalcPathTo(playerPos);
        }

        // Pursues with desperate lurching limp (speed 1.85 m/s, balanced against player sprint 5.0 m/s)
        this.followPath(this.config.pursueSpeed, dt);

        if (distToPlayer <= this.config.grabRange) {
          this.setState(GHOST_STATES.GRABBING);
        }
        break;

      case GHOST_STATES.GRABBING:
        this.grabTimer += dt;
        // Turn to face player directly as she lunges forward
        const toP = new THREE.Vector3().subVectors(playerPos, this.position);
        this.yaw = Math.atan2(-toP.x, -toP.z);
        break;
    }
  }

  pickNewWanderDestination() {
    const node = this.navigation.getRandomNode(this.currentRoom);
    if (node) {
      this.targetRoom = node.room;
      this.path = this.navigation.findPath(this.position, node.pos);
      this.waypointIdx = 0;
    }
  }

  recalcPathTo(pos) {
    this.path = this.navigation.findPath(this.position, pos);
    this.waypointIdx = 0;
  }
}

// ============================================================================
// 2. THE NIGHTMARE — FLOATING LEVITATING HUNTER
// ============================================================================
export class NightmareGhost extends GhostBase {
  constructor(scene, navigation, events, floorPlan) {
    super(GHOST_TYPES.NIGHTMARE, scene, navigation, events, floorPlan);
    this.hoverHeight = this.config.hoverHeight || 0.38;
  }

  spawn(pos) {
    super.spawn(pos);
    this.setState(GHOST_STATES.APPEARING);
    this.events.emit(GHOST_EVENTS.GHOST_APPEARED, {
      ghost: this,
      room: this.currentRoom,
      isApex: true,
      text: 'A freezing chill fills the apartment. The Nightmare floats into the dark...',
    });
  }

  update(dt, playerPos, playerRoom) {
    super.update(dt, playerPos, playerRoom);
    if (this.state === GHOST_STATES.DORMANT) return;

    const distToPlayer = this.position.distanceTo(playerPos);

    switch (this.state) {
      case GHOST_STATES.APPEARING:
        // Slow sinister floating turn toward player during manifestation
        const toP = new THREE.Vector3().subVectors(playerPos, this.position);
        this.yaw = Math.atan2(-toP.x, -toP.z);

        if (this.stateTimer >= 2.4) {
          this.setState(GHOST_STATES.PURSUING);
          this.recalcPathTo(playerPos);
        }
        break;

      case GHOST_STATES.WANDERING:
        if (this.canDetectPlayer(playerPos)) {
          this.events.emit(GHOST_EVENTS.GHOST_DETECTED_PLAYER, { ghost: this, room: this.currentRoom });
          this.setState(GHOST_STATES.PURSUING);
          this.recalcPathTo(playerPos);
          break;
        }

        // Glides smoothly along waypoint path
        if (this.followPath(this.config.walkSpeed, dt)) {
          this.pickNewWanderDestination();
        }
        break;

      case GHOST_STATES.PURSUING:
        // Rapid path refresh
        this.pathRecalcTimer += dt;
        if (this.pathRecalcTimer >= 0.35) {
          this.pathRecalcTimer = 0;
          this.recalcPathTo(playerPos);
        }

        // Floats and drifts with supernatural speed (3.0 m/s - faster than Wanderer, but escapable via sprinting 5.0 m/s)
        this.followPath(this.config.pursueSpeed, dt);

        if (distToPlayer <= this.config.grabRange) {
          this.setState(GHOST_STATES.GRABBING);
        }
        break;

      case GHOST_STATES.GRABBING:
        this.grabTimer += dt;
        const toPlayer = new THREE.Vector3().subVectors(playerPos, this.position);
        this.yaw = Math.atan2(-toPlayer.x, -toPlayer.z);
        break;
    }
  }

  pickNewWanderDestination() {
    const node = this.navigation.getRandomNode(this.currentRoom);
    if (node) {
      this.targetRoom = node.room;
      this.path = this.navigation.findPath(this.position, node.pos);
      this.waypointIdx = 0;
    }
  }

  recalcPathTo(pos) {
    this.path = this.navigation.findPath(this.position, pos);
    this.waypointIdx = 0;
  }
}
