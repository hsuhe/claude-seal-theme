# seal-theme 開發筆記

Claude Code 的主題 mod。Claude Code 載入 `hooks/hooks.json` 列的 `hooks/register.tsx`，它再 import 背景場景 `hooks/scene.ts` 和配色工具 `hooks/make-colors.js`。

## 改動之後要做的事

- 改了 `hooks/scene.ts`，要跑 `node scripts/previews.ts` 重新產生 `assets/` 的四張 README 預覽圖，跟改動一起 commit。CI 會跑 `node scripts/previews.ts --check`，忘了會失敗。
- 場景裡每個會動的東西，都要在原本的屬性裡有停放位置。使用者要求減少動態效果時，桌面版會把動畫拿掉再畫。
- 場景不能用 vw、vh 這類視窗單位，用了桌面版會把整張當成靜止圖。`tests/look.test.ts` 會檢查。
- `SCENE` 的根節點要有 `viewBox` 和 `preserveAspectRatio="xMidYMid slice"`，這是 plugin-authoring 的 look.md 要求的寫法，手機版和預覽圖畫的就是它。場景裡的百分比是相對畫布（viewBox）算的，視窗比例不同時從兩側或上下裁掉，要放在畫面裡的東西別太靠邊。`tests/look.test.ts` 會檢查根節點。
- 桌面版畫的是 `liftedScene()`：整張場景等比例縮到輸入框上方，海底停在輸入框(或它上面那一列)的上緣。桌面版會蓋掉根節點的尺寸(class、style 屬性都沒用)，內層 svg 的 CSS height 在 Chromium 也不生效，所以場景放進 pattern，鋪在 CSS 高度是 `calc(100% - 抬升量)` 的 rect 上。
- pattern 裡的百分比會用外層的尺寸算，`liftedScene()` 會把 `x`、`cx`、`width`、`y`、`cy`、`height` 的百分比換成畫布上的數字。場景加了其他屬性的百分比(例如 `r`)，要一起換，`tests/look.test.ts` 會檢查 pattern 裡沒有百分比。
- 抬升量在 `register.tsx`：輸入框上方沒有橫列時 84，有橫列(其他外掛畫的列，例如"想事情中")時 152，是桌面版 125% 縮放下從截圖量的 CSS px。桌面版改了輸入框的高度，要重新量。有沒有橫列看 `AbovePromptList` 的 rows，記在 `$.state` 的 `band`，型別合約在 `types/index.d.ts`。
- `register.tsx` 送出的 backdrop 要維持 `glass: false`。glass 是物件時(包括 `{}` 和 `{ opacity: 0 }`)，只要 Windows 的透明效果關閉，桌面版就把遮罩改成完全不透明，整張背景被蓋掉，引擎也不報錯，`isDrawn` 照樣是 true。`glass: false` 不受透明效果開關影響。`tests/look.test.ts` 會檢查。
- 場景不加遮罩。`glass: false` 時桌面版讓輸入框底座維持實心，底色就是 `surface-1`，值在 `scene.ts` 的 `DOCK_DARK`、`DOCK_LIGHT`。深色取海床最底下(`.near` 疊上暗角)的顏色(`#081c28`)，海底跟底座接在一起。淺色的 `surface-1` 不能比 `surface-0` 深(make-colors 會拒絕)，接不上海床的藍，所以淺色多抬 40，空出來那條從 `.near` 的淺色漸層到底座色。改了海床的顏色，要重新取樣再改這幾個值。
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
