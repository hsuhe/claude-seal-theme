import { expect, test } from 'claude-code/testing'

// plugin 名稱要跟 plugin.json 一致，場景名稱要跟 register.tsx 的 SCENE_NAME、LIFTED_SCENE_NAME 一致。
const PLUGIN = 'seal-theme'
const SCENE = 'seal-floe'
const LIFTED_SCENE = 'seal-floe-lifted'

const backdrop = (surface: 'desktop' | 'mobile' | 'terminal', scene = SCENE) =>
  ({
    plugin: PLUGIN,
    component: 'Backdrop',
    requestId: 'bg',
    surface,
    viewport: { columns: 100, rows: 30 },
    props: { scene, plugin: PLUGIN, glass: false },
  }) as any

const sceneSource = async (
  $: any,
  surface: 'desktop' | 'mobile',
  scene = SCENE,
): Promise<string> => {
  const ui = await $.ui.mount(backdrop(surface, scene))
  const svg = await ui.find({ type: 'Svg' })
  await ui.unmount()

  return (svg as any).props.source as string
}

const regOutput = (value: string): string =>
  `\r\nHKEY_CURRENT_USER\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize\r\n    EnableTransparency    REG_DWORD    ${value}\r\n\r\n`

// glass 是物件時，Windows 透明效果一關，桌面版的遮罩就變成完全不透明，整張背景被蓋掉，所以只有確定有開才能用。
const TRANSPARENCY_CASES = [
  { name: '透明效果開', run: { exitCode: 0, stdout: regOutput('0x1'), stderr: '' }, backdrop: { scene: SCENE, glass: { blur: 0, opacity: 0 } } },
  { name: '透明效果關', run: { exitCode: 0, stdout: regOutput('0x0'), stderr: '' }, backdrop: { scene: LIFTED_SCENE, glass: false } },
  { name: '登錄檔沒有這個值', run: { exitCode: 1, stdout: '', stderr: 'ERROR' }, backdrop: { scene: LIFTED_SCENE, glass: false } },
  { name: '指令跑不起來（非 Windows）', run: undefined, backdrop: { scene: LIFTED_SCENE, glass: false } },
]

for (const { name, run, backdrop: expected } of TRANSPARENCY_CASES) {
  test(`session 開始時設定主題：${name}`, async ($, on) => {
    let sent: any
    on('process.run', () => {
      if (run === undefined) {
        throw new Error('ENOENT')
      }
      return { value: run as any }
    })
    on('theme.set', ($, e) => {
      sent = e
      return { value: { isDrawn: true } as any }
    })
    on('session.start', () => ({ cwd: '/work' }))
    await $.session.start({ surface: 'desktop', isInteractive: true, cwd: '/work' })
    expect(sent.backdrop).toEqual(expected)
  })
}

// 桌面版把場景放進 pattern，鋪在高度是 calc(100% - 抬升量) 的 rect 上，海底停在輸入框上緣。
test('透明效果關閉時，桌面版的場景抬到輸入框上方', async $ => {
  const source = await sceneSource($, 'desktop', LIFTED_SCENE)
  expect(source.length < 131072).toBe(true)
  expect(/[\d.](vw|vh|vmin|vmax)\b/.test(source)).toBe(false)
  expect(source).toContain('viewBox="0 0 1600 800" preserveAspectRatio="xMidYMax slice"')
  expect(source).toContain('.lift-art { height: calc(100% - 84px); }')
  // pattern 裡的百分比會用外層的尺寸算，都要先換成畫布上的數字。
  const inner = source.slice(source.indexOf('<pattern id="lift-scene"'), source.lastIndexOf('</pattern>'))
  expect(/="[\d.]+%"/.test(inner)).toBe(false)
})

// 底座和問題框底板是實心的 surface-1：海床要跟它同色才接得起來，深色的海水也要沉到同一個顏色，底板才不明顯。
test('透明效果關閉時，海床和深處的海水跟底座同色', async $ => {
  const source = await sceneSource($, 'desktop', LIFTED_SCENE)
  const water = [...source.matchAll(/<stop class="w\d"[^>]*stop-color="(#[0-9a-f]{6})/g)].map(match => match[1]!)
  expect(water).toEqual(['#1c5d7c', '#103a52', '#081c28', '#081c28'])
  expect(source).toContain('class="near" fill="#081c28"')
  expect(source).toContain('.near { fill: #b6d3e1;')
  expect(source).toContain('class="mid" fill="#0a202d"')
  expect(source).toContain('fill="#0c2533" opacity=".6"')
  expect(source).not.toContain('class="vig"')
})

test('手機版一律鋪滿畫面', async $ => {
  expect(await sceneSource($, 'mobile', LIFTED_SCENE)).toBe(await sceneSource($, 'mobile'))
})

for (const surface of ['desktop', 'mobile'] as const) {
  test(`${surface} 畫出背景 SVG，大小在上限內`, async $ => {
    const source = await sceneSource($, surface)
    expect(source.startsWith('<svg')).toBe(true)
    expect(source.length < 131072).toBe(true)
  })

  // plugin-authoring 的 look.md 要求場景給 viewBox 和 xMidYMid slice，才能蓋滿各種比例的視窗。
  test(`${surface} 場景根節點有 viewBox 和 xMidYMid slice`, async $ => {
    const source = await sceneSource($, surface)
    const root = source.slice(0, source.indexOf('>') + 1)
    expect(/ viewBox="0 0 \d+ \d+"/.test(root)).toBe(true)
    expect(root).toContain('preserveAspectRatio="xMidYMid slice"')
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

test('終端機不畫背景場景', async $ => {
  const ui = await $.ui.mount(backdrop('terminal'))
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
})
