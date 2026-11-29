import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages phục vụ trang ở /<tên repo>/. Lấy tên repo từ GITHUB_REPOSITORY ("owner/repo")
// để trang vẫn chạy khi repo đổi tên. Chạy local thì base là '/'.
const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1]
const base = process.env.GITHUB_ACTIONS === 'true' && repositoryName ? `/${repositoryName}/` : '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
})
