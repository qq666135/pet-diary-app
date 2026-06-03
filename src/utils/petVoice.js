// Pet voice - rewrite diary in pet's perspective (AI优先，本地兜底)
import { PET_VOICE_PRESETS } from './storage'
import { aiRewritePetVoice } from './aiApi'
import { getPetType, getPetVoiceLabel } from './helpers'

export async function rewritePetVoice(content, breed) {
  if (!content || !content.trim()) return content
  const type = getPetType(breed)
  const preset = PET_VOICE_PRESETS[type]
  try {
    const aiResult = await aiRewritePetVoice(content, type)
    if (aiResult) return `${preset.emoji} ${aiResult}`
  } catch (e) { /* AI失败，用本地兜底 */ }
  const summary = content.length > 25 ? content.slice(0, 25) + '...' : content
  const template = preset.tones[Math.floor(Math.random() * preset.tones.length)]
  return `${preset.emoji} ${template.replace('{action}', summary)}`
}

export const getPetVoiceTone = getPetVoiceLabel
