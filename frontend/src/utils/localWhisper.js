// Main-thread helpers for the free, on-device Whisper voice fallback.
//
// Used only when the browser has no Web Speech API (e.g. Firefox):
// the mic is recorded with MediaRecorder, decoded/resampled to the
// 16 kHz mono Float32 samples Whisper expects, then transcribed by
// src/workers/whisper.worker.js. Nothing is uploaded and no user
// API key or credits are touched.

const TARGET_SAMPLE_RATE = 16000

let worker = null
let pending = null
let nextId = 1

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('../workers/whisper.worker.js', import.meta.url), {
      type: 'module',
    })
    worker.addEventListener('message', (event) => {
      if (!pending || event.data?.id !== pending.id) return
      const { type, text, message, progress } = event.data
      if (type === 'progress') {
        pending.onProgress?.(progress)
      } else if (type === 'transcribing') {
        pending.onProgress?.(null)
      } else if (type === 'result') {
        pending.resolve(text || '')
        pending = null
      } else if (type === 'error') {
        pending.reject(new Error(message || 'Local transcription failed.'))
        pending = null
      }
    })
    worker.addEventListener('error', (event) => {
      if (!pending) return
      pending.reject(new Error(event.message || 'Local transcription failed to start.'))
      pending = null
    })
  }
  return worker
}

export function isLocalWhisperSupported() {
  return (
    typeof Worker !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== 'undefined'
  )
}

/**
 * Transcribe 16 kHz mono Float32 samples with the local Whisper worker.
 * onProgress receives a 0-100 download percentage while the model is
 * fetched for the first time, then null once inference starts.
 */
export function transcribeWithLocalWhisper(samples, onProgress) {
  const instance = getWorker()
  const audio = samples instanceof Float32Array ? samples : new Float32Array(samples)
  const id = nextId++
  return new Promise((resolve, reject) => {
    pending = { id, resolve, reject, onProgress }
    const copy = new Float32Array(audio)
    instance.postMessage({ type: 'transcribe', id, audio: copy.buffer }, [copy.buffer])
  })
}

// Decode a recorded blob (webm/opus, mp4/aac, ...) and resample it to
// 16 kHz mono Float32Array — the exact format Whisper expects.
export async function decodeAudioTo16kHzMono(blob) {
  const AudioContextCtor = window.AudioContext || window.webkitAudioContext
  if (!AudioContextCtor) throw new Error('Audio decoding is not supported in this browser.')

  const arrayBuffer = await blob.arrayBuffer()
  const decodeContext = new AudioContextCtor()
  let decoded
  try {
    decoded = await decodeContext.decodeAudioData(arrayBuffer)
  } finally {
    decodeContext.close().catch(() => {})
  }

  const frameCount = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE))
  const offline = new OfflineAudioContext(1, frameCount, TARGET_SAMPLE_RATE)
  const source = offline.createBufferSource()
  source.buffer = decoded
  source.connect(offline.destination)
  source.start()
  const rendered = await offline.startRendering()
  return rendered.getChannelData(0).slice()
}
