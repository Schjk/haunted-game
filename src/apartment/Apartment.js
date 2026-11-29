import * as THREE from 'three';
import { MaterialLibrary } from './Materials.js';
import { FloorPlan } from './FloorPlan.js';
import { Doors } from './Doors.js';
import { Furniture } from './Furniture.js';
import { Lighting } from './Lighting.js';
import { CollisionSystem } from './Collisions.js';
import { DoorController } from '../interaction/DoorController.js';
import { InteractiveFurniture } from '../interaction/InteractiveFurniture.js';
import { LightSwitch } from '../interaction/LightSwitch.js';

export class Apartment {
  constructor(scene, interactionManager = null) {
    this.scene = scene;
    this.interactionManager = interactionManager;
    this.group = new THREE.Group();
    this.group.name = 'Apartment_Root';
    this.scene.add(this.group);

    // Initialize core libraries
    this.materials = new MaterialLibrary();
    this.floorPlan = new FloorPlan(this.materials);
    this.lighting = new Lighting(this.scene);

    // Initialize interaction systems if interactionManager provided
    if (this.interactionManager) {
      this.doorController = new DoorController(this.interactionManager, this.floorPlan, this.materials);
      this.interactiveFurniture = new InteractiveFurniture(this.interactionManager, this.materials, this.lighting);
      this.lightSwitchManager = new LightSwitch(this.interactionManager, this.lighting, this.materials);

      // Create interactive light switches on walls near doorways
      this.buildLightSwitches();
    }

    this.doors = new Doors(this.materials, this.floorPlan, this.doorController);
    this.furniture = new Furniture(this.materials, this.floorPlan, this.interactiveFurniture, this.lighting);
    this.collisions = new CollisionSystem(this.floorPlan.colliders);

    // Add sub-groups to root
    this.group.add(this.floorPlan.group);
    this.group.add(this.doors.group);
    this.group.add(this.furniture.group);
    if (this.lightSwitchManager) {
      this.group.add(this.lightSwitchManager.group);
    }
  }

  buildLightSwitches() {
    // 1. Living Room Light Switch (near hallway archway)
    this.lightSwitchManager.createSwitch(
      'livingRoom',
      'Living Room',
      new THREE.Vector3(0.09, 1.35, 1.6),
      new THREE.Vector3(1, 0, 0)
    );

    // 2. Kitchen Light Switch (near doorway)
    this.lightSwitchManager.createSwitch(
      'kitchen',
      'Kitchen',
      new THREE.Vector3(0.09, 1.35, -2.4),
      new THREE.Vector3(1, 0, 0)
    );

    // 3. Master Bedroom Light Switch (inside entrance)
    this.lightSwitchManager.createSwitch(
      'masterBedroom',
      'Master Bedroom',
      new THREE.Vector3(-0.7, 1.35, -7.09),
      new THREE.Vector3(0, 0, -1)
    );

    // 4. Second Bedroom Light Switch (inside entrance)
    this.lightSwitchManager.createSwitch(
      'secondBedroom',
      'Bedroom',
      new THREE.Vector3(-3.09, 1.35, 3.5),
      new THREE.Vector3(-1, 0, 0)
    );

    // 5. Bathroom Light Switch (inside entrance)
    this.lightSwitchManager.createSwitch(
      'bathroom',
      'Bathroom',
      new THREE.Vector3(-3.09, 1.35, -0.9),
      new THREE.Vector3(-1, 0, 0)
    );

    // 6. Main Hallway Light Switch (near south entrance)
    this.lightSwitchManager.createSwitch(
      'hallway',
      'Hallway',
      new THREE.Vector3(-0.09, 1.35, 5.5),
      new THREE.Vector3(-1, 0, 0)
    );

    // 7. Storage Room Light Switch (outside locked door in hallway)
    this.lightSwitchManager.createSwitch(
      'storageRoom',
      'Storage',
      new THREE.Vector3(-2.91, 1.35, -4.4),
      new THREE.Vector3(1, 0, 0)
    );
  }

  update(time) {
    if (this.lighting) {
      this.lighting.update(time);
    }
  }

  getCurrentRoom(pos) {
    return this.floorPlan.getCurrentRoom(pos);
  }

  getCollisions() {
    return this.collisions;
  }
}
