import express from 'express';
import { createRouter } from './routes';

const PORT = Number(process.env.PORT ?? 3000);

const app = express();
app.use(express.json());
app.use(createRouter());

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
