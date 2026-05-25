import { describe, it, expect } from 'vitest'
import { extractJson } from '../utils.js'

describe('extractJson', () => {
  it('T1: ```json フェンスブロックから JSON を抽出する', () => {
    const input = '```json\n{"schedules": []}\n```'
    expect(extractJson(input)).toBe('{"schedules": []}')
  })

  it('T2: ``` フェンスブロック（言語指定なし）から JSON を抽出する', () => {
    const input = '```\n{"schedules": []}\n```'
    expect(extractJson(input)).toBe('{"schedules": []}')
  })

  it('T3: プレーンな JSON オブジェクトをそのまま返す', () => {
    const input = '{"schedules": []}'
    expect(extractJson(input)).toBe('{"schedules": []}')
  })

  it('T4: 説明文 + JSON が混在している場合は JSON 部分を抽出する', () => {
    const input = 'こちらが結果です。\n{"schedules": [{"date": "2026-04-27"}]}\n以上です。'
    const result = extractJson(input)
    expect(result).toContain('"schedules"')
    expect(result).toContain('"date"')
  })

  it('T5: JSON が含まれない場合は元のテキストをそのまま返す', () => {
    const input = 'この画像からは時間割を読み取れませんでした。'
    expect(extractJson(input)).toBe(input)
  })
})
