import { describe, it, expect } from 'vitest'
import { translations } from './locale-dictionary'

type Dictionary = Record<string, string>

type ModuleExports = Record<string, Record<string, Dictionary>>

// Every `locale-dictionary-<domain>-{en,zh}.ts` module, found on disk so a
// module forgotten in the aggregators fails here instead of silently missing.
const enModules = import.meta.glob<Record<string, Dictionary>>('./locale-dictionary-*-en.ts', { eager: true })
const zhModules = import.meta.glob<Record<string, Dictionary>>('./locale-dictionary-*-zh.ts', { eager: true })

function moduleKeys(modules: ModuleExports): string[] {
  return Object.values(modules).flatMap((mod) => Object.values(mod).flatMap((dict) => Object.keys(dict)))
}

describe('Dictionary modules', () => {
  const en = translations.en as Dictionary
  const zh = translations['zh-CN'] as Dictionary

  it('merges every domain module without key collisions', () => {
    const enKeys = moduleKeys(enModules)
    expect(enKeys.length).toBeGreaterThan(0)
    expect(new Set(enKeys).size).toBe(enKeys.length)
    expect(Object.keys(en).sort()).toEqual([...enKeys].sort())
  })

  it('aligns zh-CN keys with en keys, module by module', () => {
    const zhKeys = moduleKeys(zhModules)
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort())
    expect([...zhKeys].sort()).toEqual(Object.keys(zh).sort())
    for (const [key, value] of Object.entries(zh)) {
      expect(value, key).not.toBe('')
    }
  })

  it('uses in zh-CN only placeholders that the en string defines', () => {
    const placeholders = (s: string) => [...s.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort()
    for (const key of Object.keys(en)) {
      expect(placeholders(en[key]), key).toEqual(expect.arrayContaining(placeholders(zh[key])))
    }
  })
})

describe('Terminology (docs/CONTEXT.md)', () => {
  const en = translations.en as Dictionary
  const zh = translations['zh-CN'] as Dictionary

  it('names the four pages with four parallel nouns', () => {
    expect([zh.navSkills, zh.navSources, zh.navGroups, zh.navTargets]).toEqual(['技能', '来源', '分组', '目标'])
    expect([zh.skillsTitle, zh.sourcesTitle, zh.groupsTitle, zh.targetsTitle]).toEqual(['技能', '来源', '分组', '目标'])
    expect([en.navSkills, en.navSources, en.navGroups, en.navTargets]).toEqual(['Skills', 'Sources', 'Groups', 'Targets'])
  })

  it('uses one application name in every locale', () => {
    expect(en.appTitle).toBe('Skill Manager')
    expect(zh.appTitle).toBe('Skill Manager')
    expect(Object.values(zh).some((v) => v.includes('技能管理器'))).toBe(false)
  })

  it('separates Skill Check, Source Check, and Target Inspect', () => {
    expect([en.btnCheckSync, en.btnCheckSource, en.btnInspect]).toEqual(['Check', 'Check', 'Inspect'])
    expect([zh.btnCheckSync, zh.btnCheckSource, zh.btnInspect]).toEqual(['检查同步', '检查来源', '巡检'])
  })

  it('labels detected Agents and stale observations consistently', () => {
    expect([en.statusDetected, zh.statusDetected]).toEqual(['Detected', '已检测'])
    expect([en.statusStale, en.statusSyncStale, en.distributionStale]).toEqual(['Stale', 'Stale', 'Stale'])
    expect([zh.statusStale, zh.statusSyncStale, zh.distributionStale]).toEqual(['已过期', '已过期', '已过期'])
  })

  it('contains no term the glossary rejects', () => {
    const rejectedEn = [/\bInstalled\b/, /\bRescan/i, /\bdeployed\b/i, /Agent director/i, /Distribution Target/i]
    const rejectedZh = [/Agent 目录/, /分发目标/, /技能分发/, /已安装/, /扫描/]
    for (const [key, value] of Object.entries(en)) {
      for (const pattern of rejectedEn) expect(value, key).not.toMatch(pattern)
    }
    for (const [key, value] of Object.entries(zh)) {
      for (const pattern of rejectedZh) expect(value, key).not.toMatch(pattern)
    }
  })
})
