import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Đường dẫn tương đối để chạy được ở https://<user>.github.io/<repo>/ với mọi tên repo.
  base: './',
  plugins: [react()],
});
