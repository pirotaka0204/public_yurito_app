import { describe, it, expect } from 'vitest'
import { getLocationType, isCardAvailableAt } from '../locationTypes'

describe('getLocationType', () => {
  it('L1: がっこう → school', () => {
    expect(getLocationType('がっこう')).toBe('school')
  })
  it('L2: しょうがっこう → school（がっこう を含む）', () => {
    expect(getLocationType('しょうがっこう')).toBe('school')
  })
  it('L3: 学校 → school', () => {
    expect(getLocationType('学校')).toBe('school')
  })
  it('L4: デイ → day', () => {
    expect(getLocationType('デイ')).toBe('day')
  })
  it('L5: でい → day', () => {
    expect(getLocationType('でい')).toBe('day')
  })
  it('L6: デイサービス → day', () => {
    expect(getLocationType('デイサービス')).toBe('day')
  })
  it('L7: こうえん → outside', () => {
    expect(getLocationType('こうえん')).toBe('outside')
  })
  it('L8: そと → outside', () => {
    expect(getLocationType('そと')).toBe('outside')
  })
  it('L9: 外出 → outside（外 を含む）', () => {
    expect(getLocationType('外出')).toBe('outside')
  })
  it('L10: いえ → home（デフォルト）', () => {
    expect(getLocationType('いえ')).toBe('home')
  })
  it('L11: 空文字 → home（デフォルト）', () => {
    expect(getLocationType('')).toBe('home')
  })
  it('L12: おうち → home（デフォルト）', () => {
    expect(getLocationType('おうち')).toBe('home')
  })
  it('L13: がっこうのこうえん → school（school を outside より先に判定）', () => {
    expect(getLocationType('がっこうのこうえん')).toBe('school')
  })
})

describe('isCardAvailableAt', () => {
  it('F1: availableAt=undefined → どこでも表示', () => {
    expect(isCardAvailableAt(undefined, 'school')).toBe(true)
  })
  it('F2: availableAt=[] → どこでも表示', () => {
    expect(isCardAvailableAt([], 'school')).toBe(true)
  })
  it('F3: availableAt=[school], current=school → 表示', () => {
    expect(isCardAvailableAt(['school'], 'school')).toBe(true)
  })
  it('F4: availableAt=[school], current=home → 非表示', () => {
    expect(isCardAvailableAt(['school'], 'home')).toBe(false)
  })
  it('F5: availableAt=[school,home], current=home → 表示', () => {
    expect(isCardAvailableAt(['school', 'home'], 'home')).toBe(true)
  })
  it('F6: availableAt=[school,day,home], current=outside → 非表示', () => {
    expect(isCardAvailableAt(['school', 'day', 'home'], 'outside')).toBe(false)
  })
  it('F7: current=null（placeLabel 未指定）→ どこでも表示', () => {
    expect(isCardAvailableAt(['school'], null)).toBe(true)
  })
})
