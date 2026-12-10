// The position endpoints, one file each (moved out of routes/positions.ts unchanged); the router imports them from here.
export { listPositions } from "./position.list.js";
export { listClientPositions } from "./position.clientList.js";
export { getPosition } from "./position.read.js";
export { generatePositionCode } from "./position.generateCode.js";
export { createPosition } from "./position.create.js";
export { updatePosition } from "./position.update.js";
export { deletePosition } from "./position.delete.js";
export { assignCandidate } from "./position.assign.js";
export { removeCandidate } from "./position.unassign.js";
export { getPositionAssignments } from "./position.assignments.js";
export { getCandidateAssignments } from "./position.candidateAssignments.js";
