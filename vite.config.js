import { defineConfig, loadEnv } from 'vite';
import { geminiPick } from './server/geminiPick.js';

export default defineConfig(({ mode }) => {
  // No VITE_ prefix, so Vite keeps this key out of the browser code.
  const { GEMINI_API_KEY } = loadEnv(mode, process.cwd(), 'GEMINI_');
  return { plugins: [geminiPick(GEMINI_API_KEY?.trim())] };
});
