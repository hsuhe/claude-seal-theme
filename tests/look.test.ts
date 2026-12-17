import { expect, mock, test } from 'claude-code/testing'

// plugin 名稱要跟 plugin.json 一致，場景名稱要跟 register.tsx 的 SCENE_NAME 一致。
const PLUGIN = 'seal-theme'
const SCENE = 'seal-floe'

const backdrop = (surface: 'desktop' | 'mobile' | 'terminal') =>
  ({
    plugin: PLUGIN,
    component: 'Backdrop',
    requestId: 'bg',
    surface,
    viewport: { columns: 100, rows: 30 },
    props: { scene: SCENE, plugin: PLUGIN, glass: false },
  }) as any

const sceneSource = async ($: any, surface: 'desktop' | 'mobile'): Promise<string> => {
  const ui = await $.ui.mount(backdrop(surface))
  const svg = await ui.find({ type: 'Svg' })
  await ui.unmount()

  return (svg as any).props.source as string
}

test('session 開始時設定海豹主題與背景場景', async ($, on) => {
  let sent: any
  on('theme.set', ($, e) => {
    sent = e
    return { value: { isDrawn: true } as any }
  })
  on('session.start', () => ({ cwd: '/work' }))
  await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
  expect(sent.backdrop.scene).toBe(SCENE)
  // glass 是物件時，Windows 透明效果一關，桌面版的遮罩就變成完全不透明，整張背景被蓋掉。
  expect(sent.backdrop.glass).toBe(false)
})

for (const surface of ['desktop', 'mobile'] as const) {
  test(`${surface} 畫出背景 SVG，大小在上限內`, async $ => {
    const source = await sceneSource($, surface)
    expect(source.startsWith('<svg')).toBe(true)
    expect(source.length < 131072).toBe(true)
  })

  // 桌面版審核會動的背景圖時，只要出現 vw／vh 就整張當成靜止圖，動畫全被拿掉。
  test(`${surface} 場景裡沒有 vw、vh 這類視窗單位`, async $ => {
    const source = await sceneSource($, surface)
    expect(/[\d.](vw|vh|vmin|vmax)\b/.test(source)).toBe(false)
  })

  test(`${surface} 場景有 reduced-motion 規則`, async $ => {
    const source = await sceneSource($, surface)
    expect(source).toContain('@media (prefers-reduced-motion: reduce)')
  })
}

// plugin-authoring 的 look.md 要求場景給 viewBox 和 xMidYMid slice，才能蓋滿各種比例的視窗。手機版畫的是原本的場景。
test('mobile 場景根節點有 viewBox 和 xMidYMid slice', async $ => {
  const source = await sceneSource($, 'mobile')
  const root = source.slice(0, source.indexOf('>') + 1)
  expect(/ viewBox="0 0 \d+ \d+"/.test(root)).toBe(true)
  expect(root).toContain('preserveAspectRatio="xMidYMid slice"')
})

// 桌面版把場景放進 pattern，鋪在高度是 calc(100% - 抬升量) 的 rect 上，海底停在輸入框上緣。
test('desktop 場景抬到輸入框上方', async $ => {
  const source = await sceneSource($, 'desktop')
  expect(source).toContain('viewBox="0 0 1600 800" preserveAspectRatio="xMidYMax slice"')
  expect(source).toContain('.lift-art { height: calc(100% - 84px); }')
  // 淺色模式多抬一段，留給從海床漸層到底座的那一條。
  expect(source).toContain('.lift-art { height: calc(100% - 124px); }')
})

// pattern 裡的百分比會用外層的尺寸算，場景裡的百分比都要先換成畫布上的數字。
test('desktop 場景的 pattern 裡沒有百分比長度', async $ => {
  const source = await sceneSource($, 'desktop')
  const inner = source.slice(source.indexOf('<pattern id="lift-scene"'), source.lastIndexOf('</pattern>'))
  expect(inner.length > 1000).toBe(true)
  expect(/="[\d.]+%"/.test(inner)).toBe(false)
})

const aboveList = (rows: number) =>
  ({
    plugin: PLUGIN,
    component: 'AbovePromptList',
    requestId: 'above',
    surface: 'desktop',
    viewport: { columns: 100, rows: 30 },
    props: {
      rows: Array.from({ length: rows }, () => ({
        plugin: 'other',
        tree: { type: 'Text', props: {}, children: ['想事情中'] },
      })),
      hasSurvey: false,
      isCollapsed: false,
      isWorking: true,
      maxRows: 4,
      bodyColumns: 100,
    },
  }) as any

// 輸入框上方多一列時，海底停在那一列的上緣；那一列不見了就回到輸入框上緣。
test('desktop 輸入框上方有橫列時抬得比較高', async ($, on) => {
  const clock = mock.clock(on)
  const above = await $.ui.mount(aboveList(1))
  await clock.advance(1)
  expect(await sceneSource($, 'desktop')).toContain('.lift-art { height: calc(100% - 152px); }')
  await above.unmount()
  await $.ui.mount(aboveList(0))
  await clock.advance(1)
  expect(await sceneSource($, 'desktop')).toContain('.lift-art { height: calc(100% - 84px); }')
})

test('終端機不畫背景場景', async $ => {
  const ui = await $.ui.mount(backdrop('terminal'))
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})
