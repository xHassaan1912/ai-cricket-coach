export {
  coachLanguageSchema,
  deepCoachMetricSchema,
  deepCoachRequestSchema,
  deepCoachResponseSchema,
  deepCoachSectionsSchema,
  type CoachLanguage,
  type DeepCoachRequest,
  type DeepCoachResponse,
  type DeepCoachSections,
} from "./types";
export { useVoiceCoach } from "./hooks/useVoiceCoach";
export { requestDeepCoach } from "./api/requestDeepCoach";
export { CoachWorkspace } from "./components/CoachWorkspace";
