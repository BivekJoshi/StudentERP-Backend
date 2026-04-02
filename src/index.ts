import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();
import studentsRouter from './routes/students';
import errorHandler from './middleware/errorHandler';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/students', studentsRouter);

// centralized error handler
app.use(errorHandler);

const port = Number(process.env.PORT || 4000);
app.get('/', (_req, res) => res.send('StudentERP Backend'));
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
