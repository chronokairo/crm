export { CHRONOKAT } from './features/atendimento-ao-cliente';
export { createChronokatFrontendRouter, createChronokatBackendRouter } from './features/function-calling';
export type { ChronokatIntent, ChronokatRouteResult } from './features/function-calling';
export type { ChronokatBackendDecision, ChronokatBackendIntent, ChronokatFileMeta } from './features/function-calling';

export {
  ToolSectorHarness, normalize, matchesAny, parseAccept, fileMatchesAccept, getToolsWithChronokatUpload,
  requestChat, loadConfig, saveConfig, STATIC_LOCAL_PROVIDERS,
  MarkdownRenderer, ChatInputBar, MessageBubble, SuggestionsSidebar,
  useAttachments, useChatModels, useAiSuggestions,
} from '@chronokairo/kairos-shared';

export type {
  SectorToolDefinition, SectorToolSet, SectorRouteResult,
  ChatQueueProgress, ChatRequestResult,
  SavedConfig, ProviderInfo, ActiveChatConfig,
  Attachment, UsedSource, Message,
  ChronokatTranscriptDefaults, ChronokatUploadConfig, ChronokatUploadToolDefinition,
} from '@chronokairo/kairos-shared';