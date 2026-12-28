// Public entry point for city-flight: re-exports the 20-second pilot path,
// 8 fixed still instants, budget rules, and structural/folk audits.
export {
  DURATION,STILLS,STILL_NAMES,BUDGET,
  poseAt,checkPathClear,createStuckAudit,auditStuckPeople,auditHiddenPieces,
  summarize,formatReport
} from '../avenue/flight.mjs'
