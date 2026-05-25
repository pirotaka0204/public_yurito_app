import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { setGlobalOptions } from 'firebase-functions/v2'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { GoogleGenAI } from '@google/genai'
import * as logger from 'firebase-functions/logger'
import { extractJson } from './utils.js'

initializeApp()
setGlobalOptions({ maxInstances: 10, region: 'asia-northeast1' })

function buildPrompt(year: string): string {
  return `この画像は学校の週間時間割または複数日のスケジュール表です。
日付ごとに分けて、以下のJSON形式で抽出してください。
日付は YYYY-MM-DD 形式で出力してください。
年が画像から読み取れない場合は ${year} 年を使用してください。
祝日・休日のみの日も含めて全日程を出力してください。
ラベルはひらがな・カタカナ・漢字を使ってください。
空きコマ・授業なし・読み取れない活動はそのblockを省略してください（nullにしない）。
下校時刻は全学年分でなく最初の1件のみ出力してください。

【重要】学校での全ての活動は以下のようにまとめてください：
- 朝の会・給食・体育・国語・算数など全ての授業・行事・その他の学校活動を、label が「授業」の1つの placeに統合する
- 各科目や活動は block.label に個別に記入する
- 1時間目・2時間目などの時限番号や時間帯を place.label に使わない
- 「いえ」などの学校以外の場所は別の place として出力する

JSONのみ出力し、説明文は含めないでください。

出力形式:
{
  "schedules": [
    {
      "date": "2026-04-27",
      "title": "4月27日(月)",
      "places": [
        {
          "label": "授業",
          "blocks": [
            { "label": "朝の会" },
            { "label": "国語" },
            { "label": "算数" },
            { "label": "体育" }
          ]
        },
        {
          "label": "いえ",
          "blocks": [
            { "label": "おやつ" }
          ]
        }
      ]
    }
  ]
}`
}


export { generateStoryJob } from './generateStory.js'

export const parseScheduleJob = onDocumentCreated(
  {
    document: 'users/{uid}/importJobs/{jobId}',
    timeoutSeconds: 300,
    memory: '512MiB',
    secrets: ['GEMMA_API_KEY'],
  },
  async (event) => {
    const uid = event.params.uid
    const jobId = event.params.jobId
    const jobData = event.data?.data() as {
      imagePath?: string
      date?: string
    } | undefined

    if (!jobData?.imagePath || !jobData?.date) {
      logger.error('imagePath or date is missing', { uid, jobId })
      return
    }

    const imagePath = jobData.imagePath as string
    const date = jobData.date as string
    const db = getFirestore()
    const jobRef = db.collection('users').doc(uid).collection('importJobs').doc(jobId)

    try {
      // Update job status to processing
      await jobRef.update({
        status: 'processing',
        updatedAt: new Date(),
      })

      // Download image from Firebase Storage
      const bucket = getStorage().bucket()
      const [buffer] = await bucket.file(imagePath).download()
      const base64 = buffer.toString('base64')

      const apiKey = process.env.GEMMA_API_KEY
      if (!apiKey) {
        throw new Error('GEMMA_API_KEY is not set')
      }

      // Call Gemma API
      const year = date.slice(0, 4)
      const ai = new GoogleGenAI({ apiKey })
      const result = await ai.models.generateContent({
        model: 'gemma-4-31b-it',
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: 'image/jpeg', data: base64 } },
              { text: buildPrompt(year) },
            ],
          },
        ],
      })

      // Extract and parse JSON
      const text = result.text ?? ''
      const jsonStr = extractJson(text)
      const parsed = JSON.parse(jsonStr) as { schedules: unknown }

      if (!Array.isArray(parsed.schedules)) {
        throw new Error('schedules is not an array')
      }

      // Update job with success result
      await jobRef.update({
        status: 'done',
        schedules: parsed.schedules,
        updatedAt: new Date(),
      })

      logger.info('parseScheduleJob completed', { uid, jobId, count: parsed.schedules.length })
    } catch (e) {
      const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e)
      logger.error('parseScheduleJob failed', { uid, jobId, error: detail, cause: e })

      try {
        // Always update job status to error
        await jobRef.update({
          status: 'error',
          error: detail,
          updatedAt: new Date(),
        })
      } catch (updateError) {
        logger.error('Failed to update job status to error', { uid, jobId, updateError })
      }
    }
  }
)
