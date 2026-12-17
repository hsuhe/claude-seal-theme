import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { DOCK_DARK, DOCK_LIGHT, liftedScene, SCENE } from './scene.js'

const SCENE_NAME = 'seal-floe'

// 桌面版的海底停在哪：距視窗底部的 CSS px，在 125% 縮放下從截圖量的。
// 輸入框上方沒有橫列時停在輸入框上緣；有橫列(例如其他外掛畫的"想事情中")時停在橫列上緣。
const LIFT_BARE = 84
const LIFT_BAND = 152
const BARE = liftedScene(LIFT_BARE)
const BANDED = liftedScene(LIFT_BAND)

// 輸入框上方有沒有橫列：AbovePromptList 的 rows 一變就寫進來，Backdrop 讀它，寫入時跟著重畫。
const band = atom({ plugin: 'seal-theme', key: 'band' } as const, false)
let lastBand: boolean | undefined

// 白天是冰原與海霧，夜晚是深海；灰階都帶一點海豹的藍灰色。
const { theme, problems } = makeColors({
  label: '海豹',
  roles: { accent: '#2f7fa3', danger: '#c0453b', success: '#3d8a6a', warning: '#b3801f', pro: '#7a6aa8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e9eff3',
        'surface-1': DOCK_LIGHT,
        'surface-2': '#f8fafc',
        'text-primary': '#1c2a33',
        'text-secondary': '#3d4f5b',
        'text-muted': '#55666f',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0e1820',
        // 輸入框底座的底色就是 surface-1(glass: false 時桌面版讓它維持實心)。
        // 取海床最底下的顏色，海底跟底座才會接在一起，不是一條灰黑色的帶子。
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

const LOOK: ThemeSetArgs = {
  colors: theme,
  // glass 一定要是 false：glass 是物件時，Windows 的透明效果一關，桌面版就把遮罩改成完全不透明，
  // 整張背景被蓋掉，引擎照收、不報錯。glass: false 不受透明效果開關影響。文字清楚度由上面深色模式的文字顏色負責。
  backdrop: { scene: SCENE_NAME, glass: false },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // 開發期間：若有一行會讓 Desktop 整個不畫這個主題，就跳出提示。
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    // 這時 App 常常還沒接上，theme.set 會回 isDrawn: false；但主題整個 session 有效，
    // App 接上後照樣會畫，所以不把 reason 放到狀態列（放了也沒人清，終端機還會一直掛著）。
    await $.theme.set(LOOK)

    return next(e)
  })

  // render 裡不能寫 state，排到下一拍再寫。只有桌面版用抬升版場景。
  on('ui.render', { component: 'AbovePromptList' }, async ($, e, next) => {
    const has = e.props.rows.length > 0

    if (e.surface === 'desktop' && has !== lastBand) {
      lastBand = has
      $.clock.after(0, () => void update($, band, () => has))
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.scene !== SCENE_NAME) {
      return next(e)
    }

    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    // 桌面版把場景抬到輸入框上方；手機版的輸入框不一樣，照原本鋪滿畫面。
    const source = e.surface === 'desktop' ? ((await read($, band)) ? BANDED : BARE) : SCENE

    return (
      <Svg
        source={source}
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
