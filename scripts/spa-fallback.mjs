// GitHub Pages tidak mengenal routing SPA: salin index.html menjadi 404.html
import { copyFileSync } from 'node:fs'
copyFileSync('dist/index.html', 'dist/404.html')
