/* Worker de transcrição NO APARELHO (Whisper via transformers.js). O áudio nunca sai do navegador.
   O modelo é baixado uma vez do Hugging Face (ou da pasta configurada) e fica em cache. */
import { pipeline, env } from './transformers.min.js';

env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0-dev.20250409-89f8206ba4/dist/';
if (!self.crossOriginIsolated) env.backends.onnx.wasm.numThreads = 1;

let asr = null, modeloAtual = null;

self.onmessage = async (e) => {
  const { tipo, audio, modelo, hostModelos } = e.data;
  if (tipo !== 'transcrever') return;
  try {
    if (hostModelos) { env.remoteHost = hostModelos; }
    if (!asr || modeloAtual !== modelo) {
      self.postMessage({ tipo: 'status', msg: 'Baixando o modelo de voz (só no 1º uso)…' });
      asr = await pipeline('automatic-speech-recognition', modelo, {
        dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
        progress_callback: (p) => {
          if (p.status === 'progress' && p.total) self.postMessage({ tipo: 'progresso', arquivo: p.file, pct: Math.round(p.loaded / p.total * 100) });
        }
      });
      modeloAtual = modelo;
    }
    self.postMessage({ tipo: 'status', msg: 'Transcrevendo no aparelho… (pode levar alguns minutos)' });
    const out = await asr(audio, { language: 'portuguese', task: 'transcribe', chunk_length_s: 30, stride_length_s: 5, return_timestamps: false });
    self.postMessage({ tipo: 'fim', texto: (out.text || '').trim() });
  } catch (err) {
    self.postMessage({ tipo: 'erro', msg: String(err && err.message || err) });
  }
};
