import { app } from './app.js';
import { env } from './config/env.js';

app.listen(env.PORT, (error) => {
  if (error) {
    console.error(`Não foi possível abrir a porta ${env.PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Servidor rodando na porta ${env.PORT}`);
});
