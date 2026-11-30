import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3001;
// DATA_DIR permite apontar o banco e os uploads para outro diretório (ex.: testes, produção).
const app = createApp({ dataDir: process.env.DATA_DIR || undefined });

app.listen(port, () => {
  console.log(`MÁXIMO API ouvindo em http://localhost:${port}`);
});
