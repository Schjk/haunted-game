import * as THREE from 'three';
import { GHOST_STATES, GHOST_TYPES } from './GhostConfig.js';

export class GhostAnimationController {
  constructor(meshData, type) {
    this.meshData = meshData;
    this.type = type;
    this.root = meshData.root;
    this.animTime = Math.random() * 10;
    this.fadeProgress = 1.0;
  }

  setOpacity(val) {
    const alpha = Math.max(0, Math.min(1, val)) * (this.meshData.baseOpacity || 0.85);
    if (this.meshData.skinMat) this.meshData.skinMat.opacity = alpha;
    if (this.meshData.dressMat) this.meshData.dressMat.opacity = alpha;
    if (this.meshData.shadowMat) this.meshData.shadowMat.opacity = alpha;
  }

  update(dt, state, moveSpeed = 1.0) {
    this.animTime += dt;

    if (this.type === GHOST_TYPES.WANDERER) {
      this.updateWandererAnimation(dt, state, moveSpeed);
    } else if (this.type === GHOST_TYPES.NIGHTMARE) {
      this.updateNightmareAnimation(dt, state, moveSpeed);
    }
  }

  // ==========================================================================
  // THE WANDERER: Pronounced Asymmetrical Injured-Leg Limp Gait
  // ==========================================================================
  updateWandererAnimation(dt, state, moveSpeed) {
    const { pelvis, spine, head, leftArm, rightArm, lForearm, rForearm, leftLeg, rightLeg, lShinGroup, rShinGroup } = this.meshData;

    // Reset base transforms
    pelvis.position.y = 0.95;
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    const isMoving = (state === GHOST_STATES.WANDERING || state === GHOST_STATES.STALKING || state === GHOST_STATES.PURSUING);

    if (isMoving) {
      // Gait cadence: faster in pursuit
      const cadence = (state === GHOST_STATES.PURSUING) ? 4.2 : 2.5;
      const t = this.animTime * cadence;
      const phase = (t % (Math.PI * 2)); // 0 to 2PI

      // 1. HEALTHY LEFT LEG: Smooth forward step
      // Forward swing during first half of cycle
      const leftStep = Math.sin(phase);
      leftLeg.rotation.x = leftStep * 0.45;
      lShinGroup.rotation.x = Math.max(0, -leftStep * 0.5);

      // 2. INJURED RIGHT LEG: Stiff, dragged, outward sweep
      // Inability to properly bend knee means hip must hitch and swing leg outward
      const dragPhase = Math.sin(phase + Math.PI);
      rightLeg.rotation.x = dragPhase * 0.28;
      rightLeg.rotation.z = -0.15 + Math.sin(phase) * 0.12; // Outward sweep/arc
      // Knee remains stiff/twisted
      rShinGroup.rotation.x = 0.1;

      // 3. ASYMMETRICAL PELVIS & TORSO DROP (THE VISIBLE LIMP!)
      // When putting weight on the injured right leg (phase around 3PI/2):
      // Heavy drop in height and heavy tilt to the injured right side
      const dropWeight = Math.max(0, -Math.sin(phase));
      const limpDropY = dropWeight * 0.12;
      pelvis.position.y = 0.95 - limpDropY;

      // Heavy right-side tilt
      pelvis.rotation.z = dropWeight * 0.18;
      // Spine counter-leans with lurch
      spine.rotation.z = -dropWeight * 0.12;
      spine.rotation.x = 0.14 + dropWeight * 0.1; // Forward dip on limp

      // Head twitches with the impact of the limp
      head.rotation.z = dropWeight * 0.2 + (Math.sin(this.animTime * 12) * 0.04);
      head.rotation.x = -0.05 + dropWeight * 0.12;

      // 4. ARMS: Counter-balancing the limp
      leftArm.rotation.x = -leftStep * 0.35;
      // Injured right arm held defensively forward
      rightArm.rotation.x = -0.3 + dragPhase * 0.2;
      rForearm.rotation.x = -0.4;
    } else {
      // IDLE / DORMANT: Shivering, unbalanced stance favoring healthy left leg
      pelvis.position.y = 0.92;
      pelvis.rotation.z = 0.12; // Leaning away from damaged right leg
      const idleSway = Math.sin(this.animTime * 1.6) * 0.03;
      spine.rotation.z = -0.08 + idleSway;
      spine.rotation.x = 0.08;
      head.rotation.z = Math.sin(this.animTime * 0.8) > 0.9 ? 0.18 : -0.05;

      leftLeg.rotation.x = 0.05;
      rightLeg.rotation.x = -0.12; // Dragged behind
      rightLeg.rotation.z = -0.2;

      leftArm.rotation.x = Math.sin(this.animTime * 1.5) * 0.08;
      rightArm.rotation.x = -0.25;
    }

    // Grabbing action: arms lunge forward
    if (state === GHOST_STATES.GRABBING) {
      spine.rotation.x = 0.32;
      leftArm.rotation.set(-Math.PI / 2 + 0.15, 0, -0.15);
      rightArm.rotation.set(-Math.PI / 2 + 0.15, 0, 0.15);
      lForearm.rotation.x = 0;
      rForearm.rotation.x = 0;
      head.rotation.x = -0.25;
    }
  }

  // ==========================================================================
  // THE NIGHTMARE: Levitation & Supernatural Hover-Drift
  // ==========================================================================
  updateNightmareAnimation(dt, state, moveSpeed) {
    const { torsoGroup, head, leftArm, rightArm, lForearm, rForearm, eyeLight } = this.meshData;

    // Base elevation: FLOATING above floor
    const baseHoverY = 1.35;
    // Gentle hovering oscillation (floating vertically like an apparition)
    const hoverFloat = Math.sin(this.animTime * 2.2) * 0.07;
    torsoGroup.position.y = baseHoverY + hoverFloat;

    // Pulsing crimson eye light
    if (eyeLight) {
      eyeLight.intensity = 0.8 + Math.sin(this.animTime * 3.5) * 0.25;
    }

    const isPursuing = (state === GHOST_STATES.PURSUING);

    if (isPursuing) {
      // Aerodynamic supernatural forward drift
      torsoGroup.rotation.x = 0.28; // Lean heavily into flight
      head.rotation.x = -0.25;

      // Long arms reach forward hungrily
      const reachSway = Math.sin(this.animTime * 5.0) * 0.12;
      leftArm.rotation.set(-Math.PI / 3 + reachSway, 0, -0.2);
      rightArm.rotation.set(-Math.PI / 3 - reachSway, 0, 0.2);
      lForearm.rotation.x = -0.25;
      rForearm.rotation.x = -0.25;
    } else {
      // Patrol hovering drift
      torsoGroup.rotation.x = 0.1;
      torsoGroup.rotation.z = Math.sin(this.animTime * 1.4) * 0.04;
      head.rotation.x = -0.08;
      head.rotation.y = Math.sin(this.animTime * 1.1) * 0.15;

      // Claws slowly swaying as if drifting through water
      const armDrift = Math.sin(this.animTime * 1.8) * 0.15;
      leftArm.rotation.set(-0.2 + armDrift, 0, -0.15);
      rightArm.rotation.set(-0.2 - armDrift, 0, 0.15);
      lForearm.rotation.x = -0.2;
      rForearm.rotation.x = -0.2;
    }

    // Grabbing action: sudden aggressive lurch
    if (state === GHOST_STATES.GRABBING) {
      torsoGroup.rotation.x = 0.38;
      torsoGroup.position.z = 0.15;
      leftArm.rotation.set(-Math.PI / 2 + 0.1, 0, -0.25);
      rightArm.rotation.set(-Math.PI / 2 + 0.1, 0, 0.25);
      lForearm.rotation.x = 0.1;
      rForearm.rotation.x = 0.1;
      head.rotation.x = -0.35;
    }
  }
}
