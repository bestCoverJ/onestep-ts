import { readFile } from 'node:fs/promises'
import { createApp, effectScope, nextTick, ref } from 'vue'
import { surfaceVisibility } from '../src/plugins/visibility'
import { useCachedResource } from '../src/plugins/system/useCachedResource'
import { describe, expect, it, vi } from 'vitest'
import { cloneDesktop, emptyDesktop, placeDesktopItem, validateDesktop, widgetOptions, widgetSizes } from '../src/launcher/desktopLayout'
import { dropCandidate, moveAlong, undoLayout } from '../src/launcher/desktopMove'
import { canSplitWindow, fitWindow, windowPreset, windowPresets } from '../src/launcher/windowGeometry'
import { systemIcon } from '../src/launcher/systemIcon'
import { clockParts } from '../src/plugins/system/clock'
import { defaultSettings, validateSettings } from '../src/plugins/settings'
import { readBackup } from '../src/plugins/backup'
import { validatePreferences } from '../src/launcher/workspace'

function example() {
  const layout = emptyDesktop()
  const home = layout.pages[0]
  const first = placeDesktopItem([], { id: 'a', kind:'widget', size:'square', key:'onestep.clock:shortcut', options:{ clockFace:'analog' } })!
  const second = placeDesktopItem([first], { ...first, id: 'b', options: {clockFace:'digital'} })!
  home.items.push(first,second)
  return { layout, first, second, home }
}

describe('direct desktop manipulation', () => {
  it('previews without changing the source and preserves mobile layout on desktop', () => {
    const { layout, first, home } = example()
    const before = cloneDesktop(layout)
    const target = dropCandidate(layout,first,home.id,'desktop',{x:5,y:1})!
    expect(layout).toEqual(before)
    expect(target.placed.mobile).toEqual(first.mobile)
    const next = target.apply()
    expect(validateDesktop(next)).toEqual(next)
    expect(layout).toEqual(before)
  })
  it('swaps exact matches in one transaction and carries per-instance options', () => {
    const { layout, first, second, home } = example()
    const next = dropCandidate(layout, first, home.id, 'mobile', second.mobile)!.apply()
    expect(next.pages[0].items).toEqual([{...first, mobile:second.mobile},{...second,mobile:first.mobile}])
    expect(validateDesktop(next)).toEqual(next)
    const changed = cloneDesktop(next)
    changed.pages[0].items[0].options = {clock12:true}
    const undone = undoLayout(layout,next,changed)!
    expect(undone.pages[0].items[0]).toEqual({...first, options:{clock12:true}})
    changed.pages[0].items.pop()
    expect(undoLayout(layout,next,changed)).toBeUndefined()
  })
  it('rejects partial collisions, invalid positions and missing pages', () => {
    const { layout, first, home } = example()
    for (const x of [1,3,-1,10,0.5]) expect(dropCandidate(layout,first,home.id,'desktop',{x,y:0})).toBeUndefined()
    expect(dropCandidate(layout,first,'deleted','desktop',{x:0,y:0})).toBeUndefined()
    expect(dropCandidate(layout,first,home.id,'mobile',{x:0,y:59})).toBeUndefined()
    expect(moveAlong(home.items,first,'desktop',1,0)).toEqual({x:4,y:0})
    expect(moveAlong(home.items,first,'mobile',1,0)).toBeUndefined()
  })
  it('validates the other viewport on a cross-page move', () => {
    const { layout, first } = example()
    layout.pages.push({id:'next',items:[{...first,id:'c'}]})
    const next = dropCandidate(layout,first,'next','desktop',{x:5,y:0})!.apply()
    expect(next.pages[1].items[1].mobile).toEqual({x:2,y:0})
    expect(next.activePageId).toBe('next')
    expect(validateDesktop(next)).toEqual(next)
  })
  it('keeps compact legacy cards and rejects settings meant for another widget', () => {
    for(const key of ['onestep.bookmarks:shortcut','onestep.search:shortcut']) {
      expect(widgetSizes(key)).toEqual(['wide','square','tile'])
    }
    expect(widgetSizes('dev.test:shortcut')).toEqual(['tile','square'])
    expect(widgetOptions('onestep.bookmarks:shortcut',{group:''})).toEqual({group:''})
    expect(() => widgetOptions('onestep.search:shortcut',{group:'private'})).toThrow()
    expect(() => widgetOptions('onestep.clock:shortcut',{clockFace:'bad'})).toThrow()
  })
})

describe('clock and persistence', () => {
  it('keeps noon and midnight distinct and interpolates the hands', () => {
    const at = (h:number,m=0,s=0) => clockParts(new Date(2026,11,14,h,m,s),true)
    expect(at(0)).toMatchObject({time:'12:00',period:'上午'})
    expect(at(12)).toMatchObject({time:'12:00',period:'下午'})
    expect(at(3).angles).toEqual([90,0,0])
    expect(at(6,30).angles[0]).toBe(195)
    expect(at(23,59,59).angles[1]).toBeCloseTo(359.9)
  })
  it('keeps SVG typography independent of UnoCSS attributify rem scaling', async () => {
    const source = await readFile(new URL('../src/plugins/system/ClockCard.vue',import.meta.url),'utf8')
    expect(source).not.toMatch(/font-size="\d+"/)
    expect(source).toMatch(/\.dial-numerals\s*\{[^}]*font-size:\s*23px/)
  })
  it('accepts v2 settings without face and seconds and round trips v3 options', () => {
    const old = {clock12:true,suggestions:false,searchEngine:'bing',weather:defaultSettings.weather}
    expect(validateSettings(old)).toMatchObject({clock12:true,clockFace:'analog',seconds:true})
    expect(() => validateSettings({...old,seconds:'true'})).toThrow()
    const layout = validatePreferences({version:1,pins:[],theme:'light',disabledPlugins:[]})
    const legacy = { format:'onestep-workspace',version:2,recordHistory:false,layout,bookmarks:[],settings:old }
    const next = readBackup(JSON.stringify(legacy))
    expect(next.version).toBe(3)
    next.layout.desktop = example().layout
    expect(readBackup(JSON.stringify(next))).toEqual(next)
  })
})

describe('application artwork', () => {
  it.each(['light','dark'] as const)('embeds independent %s glyphs with local paint references', theme => {
    const images = new Set<string>()
    for (const icon of ['launcher','settings','clock','search','weather','bookmarks','market','developer-docs'] as const) {
      const url = systemIcon(icon,theme)
      const svg = decodeURIComponent(url.split(',')[1])
      expect(svg).toContain('<svg xmlns=')
      expect(svg).toMatch(/<path\s/)
      expect(svg).not.toMatch(/<use|<filter|filter="|<symbol/)
      for (const [,id] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(svg).toContain('id="' + id + '"')
      images.add(url)
    }
    expect(images.size).toBe(8)
  })
})

describe('desktop window limits', () => {
  it('clamps each built-in app to its own minimum before it reaches the work area edges', () => {
    expect(Object.keys(windowPresets)).toHaveLength(8)
    for (const { initial, minimum } of Object.values(windowPresets)) {
      expect(fitWindow(initial, minimum)).toEqual(initial)
      expect(fitWindow({ width: 1, height: 1 }, minimum)).toEqual(minimum)
      const available = { width: 310, height: 140 }
      expect(fitWindow(initial, minimum, available)).toEqual(available)
    }
    expect(windowPreset('onestep.search:main').minimum).toEqual({ width: 380, height: 164 })
    expect(windowPreset('external:main').minimum).toEqual({ width: 360, height: 260 })
  })

  it('allows a split only if both margins and the window fit', () => {
    const { minimum } = windowPreset('onestep.host:settings')
    expect(canSplitWindow({ width: 1104, height: 446 }, minimum)).toBe(true)
    expect(canSplitWindow({ width: 1103, height: 446 }, minimum)).toBe(false)
    expect(canSplitWindow({ width: 1104, height: 445 }, minimum)).toBe(false)
  })
})

describe('window and widget resource sharing', () => {
  it('shares one flight, keeps it alive for visible subscribers and aborts on last hide', async () => {
    const scope = effectScope()
    const requests: AbortSignal[] = []
    const fetchValue = vi.fn((signal: AbortSignal) => {
      requests.push(signal)
      return new Promise<string>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
    })
    const shown = [ref(true), ref(true), ref(true)]
    try {
      for (const visible of shown) {
        const app = createApp({}).provide(surfaceVisibility, visible)
        app.runWithContext(() => scope.run(() => useCachedResource(ref('weather.sample'), 60000, fetchValue, ref(false))))
      }
      expect(fetchValue).toHaveBeenCalledTimes(1)
      shown[0].value = shown[1].value = false
      await nextTick()
      expect(requests[0].aborted).toBe(false)
      shown[2].value = false
      await nextTick()
      expect(requests[0].aborted).toBe(true)
      shown[0].value = shown[2].value = true
      await nextTick()
      expect(fetchValue).toHaveBeenCalledTimes(2)
    } finally {
      scope.stop()
    }
    expect(requests[1].aborted).toBe(true)
  })
})
