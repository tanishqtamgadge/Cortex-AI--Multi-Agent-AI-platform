// Local Whisper speech-to-text running entirely in this Web Worker.
// The transformers library (and its ONNX model) is loaded lazily on the
// first transcription, so it costs nothing for users who never use voice.
// No API key and no user credits/tokens are involved: after the first
// download the model is served from the browser cache and audio never
// leaves the device.
import { env, pipeline } from '@huggingface/transformers'

env.allowLocalModels = false
env.allowRemoteModels = true

const MODEL_ID = 'Xenova/whisper-tiny.en'

let transcriberPromise = null

function getTranscriber(reportProgress) {
  if (!transcriberPromise) {
    transcriberPromise = pipeline('automatic-speech-recognition', MODEL_ID, {
      // q8 (~40 MB download) keeps first-use fast while staying accurate
      // enough for short dictated prompts.
      dtype: 'q8',
      progress_callback: (info) => {
        if (info?.status === 'progress' && Number.isFinite(info.progress)) {
          reportProgress(Math.round(info.progress))
        }
      },
    }).catch((error) => {
      // Allow a retry next time instead of caching the failure forever.
      transcriberPromise = null
      throw error
    })
  }
  return transcriberPromise
}

self.addEventListener('message', async (event) => {
  const { id, audio } = event.data || {}
  try {
    const transcriber = await getTranscriber((progress) => {
      self.postMessage({ type: 'progress', id, progress })
    })
    self.postMessage({ type: 'transcribing', id })

    const samples = new Float32Array(audio)
    const output = await transcriber(samples, {
      // Support recordings longer than Whisper's 30s window.
      chunk_length_s: 30,
      stride_length_s: 5,
    })

    self.postMessage({ type: 'result', id, text: (output?.text || '').trim() })
  } catch (error) {
    self.postMessage({
      type: 'error',
      id,
      message: error instanceof Error ? error.message : 'Local transcription failed.',
    })
  }
})
