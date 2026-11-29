import * as THREE from 'three';

export class GhostNavigation {
  constructor(floorPlan, doorController) {
    this.floorPlan = floorPlan;
    this.doorController = doorController;

    this.nodes = new Map();
    this.edges = [];
    this.buildGraph();
  }

  addNode(id, x, z, room) {
    this.nodes.set(id, {
      id,
      pos: new THREE.Vector3(x, 0, z),
      room,
      neighbors: [],
    });
  }

  addEdge(fromId, toId, doorId = null) {
    const from = this.nodes.get(fromId);
    const to = this.nodes.get(toId);
    if (!from || !to) return;

    const edge = {
      from,
      to,
      dist: from.pos.distanceTo(to.pos),
      doorId,
    };
    from.neighbors.push(edge);
    to.neighbors.push({
      from: to,
      to: from,
      dist: edge.dist,
      doorId,
    });
    this.edges.push(edge);
  }

  buildGraph() {
    // 1. Living Room
    this.addNode('living_center', 4.25, 4.0, 'Living Room');
    this.addNode('living_tv', 4.25, 2.0, 'Living Room');
    this.addNode('living_balc_door', 4.25, 7.4, 'Living Room');
    this.addNode('living_hall_arch', 0.8, 3.1, 'Living Room');

    this.addEdge('living_center', 'living_tv');
    this.addEdge('living_center', 'living_balc_door');
    this.addEdge('living_center', 'living_hall_arch');

    // 2. Main Hallway
    this.addNode('hall_living', -0.8, 3.1, 'Main Hallway');
    this.addNode('hall_south', -1.5, 5.0, 'Main Hallway');
    this.addNode('hall_bed2', -1.5, 2.8, 'Main Hallway');
    this.addNode('hall_center', -1.5, 0.0, 'Main Hallway');
    this.addNode('hall_bath', -1.5, -1.6, 'Main Hallway');
    this.addNode('hall_kitchen', -0.8, -3.6, 'Main Hallway');
    this.addNode('hall_storage', -1.5, -5.2, 'Main Hallway');
    this.addNode('hall_master', -1.5, -6.5, 'Main Hallway');

    this.addEdge('hall_south', 'hall_bed2');
    this.addEdge('hall_bed2', 'hall_living');
    this.addEdge('hall_bed2', 'hall_center');
    this.addEdge('hall_center', 'hall_bath');
    this.addEdge('hall_bath', 'hall_kitchen');
    this.addEdge('hall_kitchen', 'hall_storage');
    this.addEdge('hall_storage', 'hall_master');

    // Connect Hallway to Living Room (Open Archway - always open)
    this.addEdge('living_hall_arch', 'hall_living');

    // 3. Kitchen
    this.addNode('kitchen_door', 1.2, -3.6, 'Kitchen');
    this.addNode('kitchen_center', 3.2, -3.5, 'Kitchen');
    this.addNode('kitchen_counters', 3.5, -5.2, 'Kitchen');

    this.addEdge('kitchen_door', 'kitchen_center');
    this.addEdge('kitchen_center', 'kitchen_counters');
    // Connect Hallway to Kitchen (Open Doorway - always open)
    this.addEdge('hall_kitchen', 'kitchen_door');

    // 4. Master Bedroom
    this.addNode('master_door', -1.5, -7.8, 'Master Bedroom');
    this.addNode('master_center', -2.0, -9.5, 'Master Bedroom');
    this.addNode('master_bed_foot', -2.0, -11.5, 'Master Bedroom');

    this.addEdge('master_door', 'master_center');
    this.addEdge('master_center', 'master_bed_foot');
    // Doorway connection
    this.addEdge('hall_master', 'master_door', 'masterBedroom');

    // 5. Second Bedroom
    this.addNode('bed2_door', -3.8, 2.8, 'Second Bedroom');
    this.addNode('bed2_center', -4.8, 3.8, 'Second Bedroom');

    this.addEdge('bed2_door', 'bed2_center');
    this.addEdge('hall_bed2', 'bed2_door', 'secondBedroom');

    // 6. Bathroom
    this.addNode('bath_door', -3.8, -1.6, 'Bathroom');
    this.addNode('bath_center', -5.0, -1.6, 'Bathroom');

    this.addEdge('bath_door', 'bath_center');
    this.addEdge('hall_bath', 'bath_door', 'bathroom');

    // 7. Storage Room (Locked door)
    this.addNode('storage_door', -3.8, -5.2, 'Storage Room (Locked)');
    this.addNode('storage_center', -5.2, -5.2, 'Storage Room (Locked)');

    this.addEdge('storage_door', 'storage_center');
    this.addEdge('hall_storage', 'storage_door', 'door_storage_locked');

    // 8. Balcony
    this.addNode('balc_door', 4.25, 8.6, 'Balcony');
    this.addNode('balc_center', 4.25, 10.0, 'Balcony');

    this.addEdge('balc_door', 'balc_center');
    this.addEdge('living_balc_door', 'balc_door', 'door_balcony_sliding');
  }

  isPassable(edge) {
    if (!edge.doorId) return true; // Open archway
    if (edge.doorId === 'door_storage_locked') return false; // Permanently locked

    if (this.doorController && this.doorController.doors) {
      const d = this.doorController.doors.find((item) => item.id === edge.doorId);
      if (d) {
        return d.isOpen;
      }
    }
    return true; // Default if no door object found
  }

  getClosestNode(pos) {
    let closest = null;
    let minD = Infinity;

    for (const node of this.nodes.values()) {
      const d = node.pos.distanceTo(pos);
      if (d < minD) {
        minD = d;
        closest = node;
      }
    }
    return closest;
  }

  // A* / Dijkstra pathfinding over apartment waypoint graph
  findPath(startPos, targetPos) {
    const startNode = this.getClosestNode(startPos);
    const targetNode = this.getClosestNode(targetPos);

    if (!startNode || !targetNode) return [targetPos];
    if (startNode === targetNode) return [targetPos];

    // Priority Queue / Open set
    const openSet = [startNode];
    const cameFrom = new Map();
    const gScore = new Map();
    const fScore = new Map();

    for (const node of this.nodes.values()) {
      gScore.set(node, Infinity);
      fScore.set(node, Infinity);
    }
    gScore.set(startNode, 0);
    fScore.set(startNode, startNode.pos.distanceTo(targetNode.pos));

    while (openSet.length > 0) {
      // Find node with lowest fScore
      let current = openSet[0];
      let lowestF = fScore.get(current);
      let currentIdx = 0;

      for (let i = 1; i < openSet.length; i++) {
        const f = fScore.get(openSet[i]);
        if (f < lowestF) {
          lowestF = f;
          current = openSet[i];
          currentIdx = i;
        }
      }

      if (current === targetNode) {
        // Reconstruct path
        const path = [targetPos.clone()];
        let curr = current;
        while (cameFrom.has(curr)) {
          path.unshift(curr.pos.clone());
          curr = cameFrom.get(curr);
        }
        return path;
      }

      openSet.splice(currentIdx, 1);

      for (const edge of current.neighbors) {
        if (!this.isPassable(edge)) {
          continue; // Blocked by closed door
        }

        const neighbor = edge.to;
        const tentativeG = gScore.get(current) + edge.dist;

        if (tentativeG < gScore.get(neighbor)) {
          cameFrom.set(neighbor, current);
          gScore.set(neighbor, tentativeG);
          fScore.set(neighbor, tentativeG + neighbor.pos.distanceTo(targetNode.pos));

          if (!openSet.includes(neighbor)) {
            openSet.push(neighbor);
          }
        }
      }
    }

    // No path found (e.g. locked in room)
    return [startNode.pos.clone()];
  }

  // Get a random wander waypoint
  getRandomNode(excludeRoom = null) {
    const candidates = [];
    for (const node of this.nodes.values()) {
      if (node.room !== 'Storage Room (Locked)' && node.room !== excludeRoom) {
        candidates.push(node);
      }
    }
    if (candidates.length === 0) return this.nodes.get('living_center');
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  // Line of sight check between two points using collision boxes
  hasLineOfSight(fromPos, toPos) {
    const rayDir = new THREE.Vector3().subVectors(toPos, fromPos);
    const dist = rayDir.length();
    rayDir.normalize();

    const ray = new THREE.Ray(fromPos, rayDir);

    if (this.floorPlan && this.floorPlan.colliders) {
      for (const box of this.floorPlan.colliders) {
        const hit = ray.intersectBox(box, new THREE.Vector3());
        if (hit && fromPos.distanceTo(hit) < dist - 0.3) {
          return false; // Obstructed by wall or furniture
        }
      }
    }
    return true;
  }
}
