// $.state 的型別合約：輸入框上方有沒有橫列，決定桌面版背景要抬多高。
export type Band = boolean

declare module 'claude-code' {
  interface PluginState {
    'seal-theme': { band: boolean }
  }
}
