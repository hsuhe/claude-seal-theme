# seal-theme 開發筆記

Claude Code 的主題 mod。Claude Code 載入 `hooks/hooks.json` 列的 `hooks/register.tsx`，它再 import 背景場景 `hooks/scene.ts` 和配色工具 `hooks/make-colors.js`。

## 改動之後要做的事

- 改了 `hooks/scene.ts`，要跑 `node scripts/previews.ts` 重新產生 `assets/` 的四張 README 預覽圖，跟改動一起 commit。CI 會跑 `node scripts/previews.ts --check`，忘了會失敗。
- 場景裡每個會動的東西，都要在原本的屬性裡有停放位置。使用者要求減少動態效果時，桌面版會把動畫拿掉再畫。
- 場景不能用 vw、vh 這類視窗單位，用了桌面版會把整張當成靜止圖。`tests/look.test.ts` 會檢查。
- 場景根節點要有 `viewBox` 和 `preserveAspectRatio="xMidYMid slice"`，這是 plugin-authoring 的 look.md 要求的寫法。場景裡的百分比是相對畫布（viewBox）算的，視窗比例不同時從兩側或上下裁掉，要放在畫面裡的東西別太靠邊。`tests/look.test.ts` 會檢查根節點。
- `register.tsx` 送出的 backdrop 要維持 `glass: false`。glass 是物件時(包括 `{}` 和 `{ opacity: 0 }`)，只要 Windows 的透明效果關閉，桌面版就把遮罩改成完全不透明，整張背景被蓋掉，引擎也不報錯，`isDrawn` 照樣是 true。`glass: false` 不受透明效果開關影響。`tests/look.test.ts` 會檢查。
- 場景不加遮罩。`glass: false` 時桌面版讓輸入框底座維持實心，底色就是深色模式的 `surface-1`，所以 `register.tsx` 的 `surface-1` 取場景底部海水的平均色(`#0c2331`)，跟底座兩側露出來的海水接在一起。改了場景底部的顏色，要重新取樣再改 `surface-1`。
- Claude Code 更新後，`hooks/make-colors.js` 要從 plugin-authoring skill 重新複製一份，原樣不改。
- hooks 做的事情變了，README.md 的 What this plugin runs 和 README.zh-TW.md 的「外掛會執行什麼」要一起改。
- 送出前跑 `claude plugin validate .` 和 `claude plugin test .`。

## 版本與發布

每次改完都要判斷要不要發版，並主動跟使用者說結論，不要等使用者問。

改動會影響已安裝的人拿到的東西，就要發版。這些是 Claude Code 會載入或顯示的檔案：`hooks/` 底下的檔案、`.claude-plugin/plugin.json`、`.claude-plugin/icon.png`。

- 在同一個 PR 把 `.claude-plugin/plugin.json` 的 `version` 升一號，預設升 patch。版本號沒變，`claude plugin update` 就抓不到新版。
- PR 說明寫明合併後要發 `vX.Y.Z`。

只改 README、`assets/`、`tests/`、`scripts/`、`.github/`、`.claude/`（包括這份筆記），不用發版，版本號也不動。

發版在 PR 合併、main 的 CI 通過之後：

1. tag `vX.Y.Z` 打在那個合併 commit 上，GitHub Release 標題也是 `vX.Y.Z`，設為 latest。
2. 說明涵蓋上一個 tag 以來的改動，格式照舊：英文條列（使用者看得到的改動在前，README 和維護在後）、英文的更新指令、`---`、`### 繁體中文` 條列，最後一行是「更新方式：執行上面兩行指令，再重新啟動 Claude Code。」
3. 雲端 session 不能建立 Release，也不能推 tag。這時把說明寫成檔案傳給使用者，並給一段 PowerShell 指令讓使用者自己發：說明放在單引號 here-string（`@'` 到 `'@`）裡，`gh release create` 的 `--target` 寫完整的 commit SHA。
