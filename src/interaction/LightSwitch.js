import * as THREE from 'three';
import { Interactable } from './Interactable.js';

export class LightSwitch {
  constructor(interactionManager, lighting, materialLibrary) {
    this.interactionManager = interactionManager;
    this.lighting = lighting;
    this.mats = materialLibrary;
    this.group = new THREE.Group();
    this.group.name = 'Light_Switches';
  }

  createSwitch(roomId, roomName, pos, normal = new THREE.Vector3(0, 0, 1)) {
    const switchGroup = new THREE.Group();
    switchGroup.position.copy(pos);

    // Orient switch to align with wall normal
    if (Math.abs(normal.x) > 0.5) {
      switchGroup.rotation.y = normal.x > 0 ? Math.PI / 2 : -Math.PI / 2;
    } else if (normal.z < 0) {
      switchGroup.rotation.y = Math.PI;
    }

    // Wall plate (plastic/metal ivory plate)
    const plateGeo = new THREE.BoxGeometry(0.09, 0.13, 0.015);
    const plateMat = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      roughness: 0.4,
      metalness: 0.1,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.castShadow = true;
    switchGroup.add(plate);

    // Rocker toggle switch
    const toggleGeo = new THREE.BoxGeometry(0.025, 0.05, 0.02);
    const toggleMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.5,
      metalness: 0.2,
    });
    const toggle = new THREE.Mesh(toggleGeo, toggleMat);
    toggle.position.set(0, 0, 0.01);
    switchGroup.add(toggle);

    const getPrompt = () => {
      const isOn = this.lighting.isRoomLightOn(roomId);
      return isOn ? `[ E ] Turn Off ${roomName} Light` : `[ E ] Turn On ${roomName} Light`;
    };

    const interactable = new Interactable(plate, {
      id: `switch_${roomId}`,
      name: `${roomName} Switch`,
      prompt: getPrompt(),
      maxDistance: 2.5,
      onInteract: () => {
        const newState = this.lighting.toggleRoomLight(roomId);
        // Flip rocker visual angle
        toggle.rotation.x = newState ? 0.2 : -0.2;
        interactable.setPrompt(getPrompt());
        return true;
      },
    });

    this.interactionManager.register(interactable);
    this.group.add(switchGroup);
    return switchGroup;
  }
}
