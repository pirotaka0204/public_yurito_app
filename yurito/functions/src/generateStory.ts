import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { getFirestore } from 'firebase-admin/firestore'
import { GoogleGenAI } from '@google/genai'
import * as logger from 'firebase-functions/logger'
import { extractJson } from './utils.js'

function buildStoryPrompt(situation: string, blockLabel: string, cardList: string): string {
  return `あなたは自閉症スペクトラムの子ども（小学生）向け視覚支援の専門家です。
予定変更を絵カード＋記号の組み合わせで子どもに分かりやすく伝える「変更まんが」（2〜4コマ）を生成してください。

【関係する活動】${blockLabel}
【状況説明】${situation}

【使用できる絵カード ID 一覧】
${cardList}

【ルール】
- コマ数は2〜4で収める
- 各コマ: cardImageId（上記IDまたはnull）/ label（ひらがな10文字以内）/ symbol（下記から選択またはnull）
- symbol: cross（できない）/ check（OK）/ arrow（つぎ）/ rain（雨）/ sun（晴れ）/ cloud（くもり）/ question（はてな）
- 典型パターン: [変更前カード+cross] → [理由カード（天気等）] → [変更後カード+check]
- cardImageId が見つからなければ null にして label で補完する
- customImageKey は常に null

JSONのみ出力し説明文を含めないでください:
{"panels":[{"order":0,"cardImageId":"daily-taiku","customImageKey":null,"label":"たいいく ない","symbol":"cross"},{"order":1,"cardImageId":null,"customImageKey":null,"label":"あめ","symbol":"rain"},{"order":2,"cardImageId":"place-school","customImageKey":null,"label":"としょかん いく","symbol":"check"}]}`
}

export const generateStoryJob = onDocumentCreated(
  {
    document: 'users/{uid}/storyJobs/{jobId}',
    timeoutSeconds: 120,
    memory: '256MiB',
    region: 'asia-northeast1',
    secrets: ['GEMMA_API_KEY'],
  },
  async (event) => {
    const uid = event.params.uid
    const jobId = event.params.jobId
    const db = getFirestore()
    const jobRef = db.collection('users').doc(uid).collection('storyJobs').doc(jobId)

    const job = event.data?.data() as {
      sourceText?: string
      blockLabel?: string
      blockId?: string
      placeId?: string
      cardList?: { id: string; label: string }[]
    } | undefined

    if (!job?.sourceText || !job?.blockLabel || !job?.cardList) {
      logger.error('storyJob missing required fields', { uid, jobId })
      return
    }

    await jobRef.update({ status: 'processing', updatedAt: Date.now() })

    try {
      const apiKey = process.env.GEMMA_API_KEY
      if (!apiKey) throw new Error('GEMMA_API_KEY is not set')

      const ai = new GoogleGenAI({ apiKey })
      const cardListText = job.cardList.map((c) => `${c.id}: ${c.label}`).join('\n')
      const prompt = buildStoryPrompt(job.sourceText, job.blockLabel, cardListText)

      const result = await ai.models.generateContent({
        model: 'gemma-4-31b-it',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
      })

      const text = result.text ?? ''
      const parsed = JSON.parse(extractJson(text)) as { panels: unknown[] }

      await jobRef.update({ status: 'done', panels: parsed.panels, updatedAt: Date.now() })
    } catch (e) {
      logger.error('generateStoryJob failed', e)
      await jobRef.update({ status: 'error', error: String(e), updatedAt: Date.now() })
    }
  }
)
