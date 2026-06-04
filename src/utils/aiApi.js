// AI API 模块 — 阿里云百炼（通义千问 + 通义万相）
// Electron: API Key 由主进程从 .env 读取，通过 IPC 安全传递
// Capacitor/Web: 用户在"我的"页面设置，存入 localStorage
// 开发模式: 浏览器控制台 window.__AI_API_KEY__ = 'sk-xxx'
const getApiKey = async () => {
  // 1. Electron → 主进程 IPC 安全获取
  if (typeof window !== 'undefined' && window.electronAPI) {
    return await window.electronAPI.getApiKey() || ''
  }
  // 2. Capacitor/手机 → 用户设置的 key
  try {
    const stored = localStorage.getItem('pet-api-key')
    if (stored) return stored
  } catch (e) { /* ignore */ }
  // 3. 开发模式 → 手动注入
  return (typeof window !== 'undefined' && window.__AI_API_KEY__) || ''
}

const BASE = 'https://dashscope.aliyuncs.com'
const VOICE_PROMPTS = {
  cat: '你是一只傲娇又可爱的猫咪。用猫咪的口吻（高冷、偶尔温柔、爱吐槽铲屎官）把下面的内容改写成第一人称日记，30-60字，带emoji。只输出改写后的文字。',
  dog: '你是一只热情忠诚的狗狗。用狗狗的口吻（永远开心、超级爱主人、充满能量）把下面的内容改写成第一人称日记，30-60字，带emoji。只输出改写后的文字。',
  rabbit: '你是一只软萌可爱的小兔子。用兔子的口吻（爱吃草、蹦蹦跳跳、温柔害羞）把下面的内容改写成第一人称日记，30-60字，带emoji。只输出改写后的文字。',
  bird: '你是一只聪明话多的小鸟。用小鸟的口吻（叽叽喳喳、爱唱歌、站在高处观察一切）把下面的内容改写成第一人称日记，30-60字，带emoji。只输出改写后的文字。',
  small: '你是一只呆萌的小宠物。用小宠物的口吻（囤食、钻来钻去、胆小又好奇）把下面的内容改写成第一人称日记，30-60字，带emoji。只输出改写后的文字。',
  general: '你是一只被主人深爱着的宠物。用宠物的第一人称口吻把下面的内容改写成日记，30-60字，带emoji。只输出改写后的文字。',
}

const STYLE_PROMPTS = {
  'van-gogh': 'Van Gogh oil painting style, swirling brushstrokes, starry night background, vibrant colors',
  'ghibli': 'Studio Ghibli anime style, soft watercolor, warm lighting, dreamy atmosphere',
  'cyberpunk': 'Cyberpunk style, neon lights, futuristic city, purple and blue tones, digital art',
  'oil': 'Classical oil painting, royal portrait style, rich textures, baroque lighting',
  'watercolor': 'Soft watercolor painting, pastel colors, flowing transparent washes, dreamy',
  'tang': 'Traditional Chinese Gongbi painting, Tang Dynasty style, elegant, golden details',
  'pixel': '8-bit pixel art style, retro video game graphics, blocky and colorful',
  'sketch': 'Detailed pencil sketch, fine lines, grayscale, artistic drawing, realistic shading',
  'monet': 'Claude Monet impressionist style, soft focus, garden setting, dappled light',
  'pop-art': 'Andy Warhol pop art style, bold colors, screen print effect, vibrant',
  'japan': 'Japanese清新 photography style, overexposed film, bright natural light, clean and airy',
  'film': 'Vintage film camera style, warm tones, film grain, nostalgic 90s look',
  'gothic': 'Gothic dark aesthetic, moody shadows, dramatic lighting, mysterious atmosphere',
  'ink': 'Chinese ink wash painting, black and white, flowing brushstrokes, zen aesthetic',
  'ukiyoe': 'Japanese Ukiyo-e woodblock print style, flat colors, bold outlines',
  'fairy': 'Fairy tale illustration, soft dreamy colors, storybook art, magical glow',
  'neon': 'Cyberpunk neon night, Tokyo rainy street, purple and cyan neon lights',
  'bw': 'Classic black and white photography, high contrast, timeless, dramatic',
  'candy': 'Candy pop art, bright pastels, bubblegum pink, cute kawaii style',
  'polaroid': 'Polaroid instant photo style, vintage fade, white border, nostalgic',
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

export async function aiRewritePetVoice(content, petType = 'general') {
  const key = await getApiKey(); if (!key) return null
  const prompt = VOICE_PROMPTS[petType] || VOICE_PROMPTS.general
  try {
    const res = await fetch(`${BASE}/compatible-mode/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen-plus',
        messages: [{ role: 'system', content: prompt }, { role: 'user', content }],
        temperature: 0.9, max_tokens: 200,
      }),
    })
    const data = await res.json()
    return data.choices?.[0]?.message?.content?.trim() || null
  } catch (e) { console.error('AI文案失败:', e); return null }
}

export async function aiGenerateImage(petBreed, petName, styleId, signal) {
  const key = await getApiKey(); if (!key) return null
  const stylePrompt = STYLE_PROMPTS[styleId] || STYLE_PROMPTS['van-gogh']
  const prompt = `A cute pet ${petBreed}, named ${petName}. ${stylePrompt}. High quality, no text, no watermark.`
  try {
    if (signal?.aborted) return null
    const res = await fetch(`${BASE}/api/v1/services/aigc/text2image/image-synthesis`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json', 'X-DashScope-Async': 'enable' },
      body: JSON.stringify({ model: 'wanx2.0-t2i-turbo', input: { prompt }, parameters: { size: '1024*1024', n: 1 } }),
      signal,
    })
    const data = await res.json()
    if (!data.output?.task_id) return null
    for (let i = 0; i < 15; i++) {
      if (signal?.aborted) return null
      await sleep(2000)
      if (signal?.aborted) return null
      const pollRes = await fetch(`${BASE}/api/v1/tasks/${data.output.task_id}`, {
        headers: { 'Authorization': `Bearer ${key}` },
        signal,
      })
      const pollData = await pollRes.json()
      if (pollData.output?.task_status === 'SUCCEEDED') {
        const imgUrl = pollData.output.results?.[0]?.url
        if (imgUrl) {
          const imgRes = await fetch(imgUrl, { signal })
          const blob = await imgRes.blob()
          return new Promise((resolve, reject) => {
            if (signal?.aborted) { reject(new DOMException('Aborted', 'AbortError')); return }
            const r = new FileReader()
            r.onload = () => resolve(r.result)
            r.onerror = reject
            r.readAsDataURL(blob)
          })
        }
      }
      if (pollData.output?.task_status === 'FAILED') return null
    }
    return null
  } catch (e) { if (e.name !== 'AbortError') console.error('AI生图失败:', e); return null }
}
