/* global process */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  // BASE_PATH lets CI build the dev preview under /dev/; production stays at /.
  base: process.env.BASE_PATH || '/',
})
