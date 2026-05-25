import { describe, it, expect } from 'vitest'
import { buildPlaces } from '../buildPlaces'
import type { ParsedSchedule } from '@/types/importJob'

describe('buildPlaces', () => {
  it('T1: 授業 place → がっこう Place にまとめられる', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [{ label: '授業', blocks: [{ label: '国語' }, { label: '算数' }] }],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(1)
    expect(places[0].label).toBe('がっこう')
    expect(places[0].blocks).toHaveLength(2)
    expect(places[0].blocks[0].label).toBe('国語')
    expect(places[0].blocks[1].label).toBe('算数')
  })

  it('T2: 行事 place → がっこう Place に統合される', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }] },
        { label: '行事', blocks: [{ label: '運動会' }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(1)
    expect(places[0].label).toBe('がっこう')
    expect(places[0].blocks).toHaveLength(2)
  })

  it('T3: 下校 place は無視され、下校ブロックは生成されない', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }] },
        { label: '下校', blocks: [{ label: '14:25' }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(1)
    expect(places[0].blocks).toHaveLength(1)
    expect(places[0].blocks[0].label).toBe('国語')
  })

  it('T4: 下校 place のみでも下校ブロックは生成されない', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }] },
        { label: '下校', blocks: [{ label: '下校時刻不明' }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places[0].blocks.every((b) => !b.label.includes('下校'))).toBe(true)
  })

  it('T5: いえ などの学校非関連は別 Place として独立して出力される', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }] },
        { label: 'いえ', blocks: [{ label: 'あそぶ' }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(2)
    expect(places[1].label).toBe('いえ')
    expect(places[1].blocks[0].label).toBe('あそぶ')
  })

  it('T6: label が null / 空文字のブロックはフィルタリングされる', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }, { label: '' }, { label: null }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places[0].blocks).toHaveLength(1)
    expect(places[0].blocks[0].label).toBe('国語')
  })

  it('T7: place が全部 授業 のみ → Place が1つ（がっこう）のみ', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }, { label: '算数' }, { label: '理科' }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(1)
    expect(places[0].label).toBe('がっこう')
    expect(places[0].blocks).toHaveLength(3)
  })

  it('T8: places が空配列 → 空配列を返す', () => {
    const ps: ParsedSchedule = { date: '2026-04-27', title: '4月27日', places: [] }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(0)
  })

  it('T9: order は 0 始まりの連番、color は COLORS から循環する', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }] },
        { label: 'いえ', blocks: [{ label: 'あそぶ' }] },
        { label: 'こうえん', blocks: [{ label: 'そとあそび' }] },
      ],
    }
    const COLORS = ['blue', 'green', 'orange', 'purple', 'teal']
    const places = buildPlaces(ps, 'sid')
    places.forEach((p, i) => {
      expect(p.order).toBe(i)
      expect(p.color).toBe(COLORS[i % COLORS.length])
    })
  })

  it('T10: scheduleId が全 Place に、placeId が全 Block に継承される', () => {
    const scheduleId = 'test-schedule-id'
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }, { label: '算数' }] },
        { label: 'いえ', blocks: [{ label: 'あそぶ' }] },
      ],
    }
    const places = buildPlaces(ps, scheduleId)
    places.forEach((place) => {
      expect(place.scheduleId).toBe(scheduleId)
      place.blocks.forEach((block) => {
        expect(block.placeId).toBe(place.id)
      })
    })
  })

  it('T11: 数字系ラベル（1,2,3,4 など）はがっこう Place に統合される', () => {
    const ps: ParsedSchedule = {
      date: '2026-04-27',
      title: '4月27日',
      places: [
        { label: '授業', blocks: [{ label: '国語' }] },
        { label: '1,2,3,4', blocks: [{ label: '科目A' }] },
      ],
    }
    const places = buildPlaces(ps, 'sid')
    expect(places).toHaveLength(1)
    expect(places[0].label).toBe('がっこう')
    expect(places[0].blocks).toHaveLength(2)
    expect(places[0].blocks.map((b) => b.label)).toEqual(['国語', '科目A'])
  })
})
