import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { DOCK_DARK, DOCK_LIGHT, liftedScene, SCENE } from './scene.js'

const SCENE_NAME = 'seal-floe'
const LIFTED_SCENE_NAME = 'seal-floe-lifted'

// 透明效果關閉時，海底停在輸入框上緣：距視窗底部的 CSS px，在 125% 縮放下從截圖量的。
const LIFTED_SCENE = liftedScene(84)

// 白天是冰原與海霧，夜晚是深海；灰階都帶一點海豹的藍灰色。
const { theme, problems } = makeColors({
  label: '海豹',
  roles: { accent: '#2f7fa3', danger: '#c0453b', success: '#3d8a6a', warning: '#b3801f', pro: '#7a6aa8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#b2d0de',
        'surface-1': DOCK_LIGHT,
        'surface-2': '#f8fafc',
        'text-primary': '#1c2a33',
        'text-secondary': '#2f414c',
        'text-muted': '#3f505a',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e1820',
        // 透明效果關閉時，輸入框底座和問題框底板都是實心的 surface-1，跟海床同色。
        'surface-1': DOCK_DARK,
        // surface-2 也是使用者訊息泡泡的實心底色：比原本的 #19262f 淺一階。
        'surface-2': '#213241',
        'surface-3': '#233544',
        'text-primary': '#f6fafc',
        'text-secondary': '#dbe6eb',
        'text-muted': '#bccad2',
      },
    },
  },
})

// glass 是物件時，桌面版才會把輸入框底座和問題框底板變透明。但 Windows 的透明效果一關，
// 桌面版就把 glass 的遮罩改成完全不透明，整張背景被蓋掉，引擎照收、不報錯。
// 所以先查設定：有開才用 glass 物件；沒開或查不到(非 Windows)就用不受影響的 glass: false，配抬高的場景。
// blur 和 opacity 都是 0：背景上不加霧也不加遮罩。文字清楚度由上面深色模式的文字顏色負責。
const lookFor = (isTransparencyOn: boolean): ThemeSetArgs => ({
  colors: theme,
  backdrop: isTransparencyOn
    ? { scene: SCENE_NAME, glass: { blur: 0, opacity: 0 } }
    : { scene: LIFTED_SCENE_NAME, glass: false },
})

// 用絕對路徑，不會誤跑到專案資料夾裡同名的執行檔。
const TRANSPARENCY_QUERY = [
  'C:\\Windows\\System32\\reg.exe',
  'query',
  'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize',
  '/v',
  'EnableTransparency',
]

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // 開發期間：若有一行會讓 Desktop 整個不畫這個主題，就跳出提示。
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    const isTransparencyOn = await $.process.run(TRANSPARENCY_QUERY, { timeoutMs: 3000 }).then(
      ({ exitCode, stdout }) =>
        exitCode === 0 && /EnableTransparency\s+REG_DWORD\s+0x1\b/.test(stdout),
      () => false,
    )
    // 這時 App 常常還沒接上，theme.set 會回 isDrawn: false；但主題整個 session 有效，
    // App 接上後照樣會畫，所以不把 reason 放到狀態列（放了也沒人清，終端機還會一直掛著）。
    await $.theme.set(lookFor(isTransparencyOn))

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.scene !== SCENE_NAME && e.props.scene !== LIFTED_SCENE_NAME) {
      return next(e)
    }

    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    // 手機版的輸入框不一樣，一律鋪滿畫面。
    const isLifted = e.props.scene === LIFTED_SCENE_NAME && e.surface === 'desktop'
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={isLifted ? LIFTED_SCENE : SCENE}
        alt="極光下的冰海：五隻海豹在水面下游來游去，其中一隻追著一群小魚；海面漂著冰山，海底有海藻、岩石和海星"
        isInteractive
      />
    )
  })

  // 按說話者統一：使用者訊息是實心泡泡；Claude 的回覆跟「下一步」框一樣，無底色、只有淡白框線，海豹游過看得到。
  // 邊框顏色取自截圖實測（App 那條淡白線疊在背景上約是 #324b5b）；邊框必須用實色，帶透明度的色碼畫不出來。
  // 只在桌面版做；邊框顏色是固定的（沒辦法跟著深淺模式換），以深色模式為準。
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'desktop') {
      return next(e)
    }

    const { Box } = $.ui.resolve(e)

    return (
      <Box borderStyle="round" borderColor="#324b5b" paddingX="md" paddingY="sm">
        {await next(e)}
      </Box>
    )
  })
}
