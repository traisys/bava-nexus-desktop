export const IPC_CHANNELS = {
  PREFERENCES_GET: 'bavanexus:preferences:get',
  PREFERENCES_UPDATE: 'bavanexus:preferences:update',
  APP_GET_VERSION: 'bavanexus:app:getVersion',
  APP_GET_PLATFORM_INFO: 'bavanexus:app:getPlatformInfo',
  AGENTS_LIST: 'bavanexus:agents:list',
  AGENTS_SEND_INSTRUCTION: 'bavanexus:agents:sendInstruction',
  AGENTS_RESOLVE_APPROVAL: 'bavanexus:agents:resolveApproval',
  AGENTS_STOP: 'bavanexus:agents:stop',
  AGENTS_GET_LOGS: 'bavanexus:agents:getLogs',
  AGENTS_CLEAR_LOGS: 'bavanexus:agents:clearLogs',
  AGENTS_LIST_FILES: 'bavanexus:agents:listFiles',
  AGENTS_STATE_EVENT: 'bavanexus:agents:stateEvent',
  AGENTS_LOG_EVENT: 'bavanexus:agents:logEvent'
} as const;
