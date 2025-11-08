import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { json } from 'express';
import { routesRouter } from './server/routes';
import { bankingRouter } from './server/banking';
import { complianceRouter } from './server/compliance';
import { poolsRouter } from './server/pools';

dotenv.config();

const app = express();
app.use(cors());
app.use(json());

app.use('/routes', routesRouter);
app.use('/banking', bankingRouter);
app.use('/compliance', complianceRouter);
app.use('/pools', poolsRouter);

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Backend API listening on http://localhost:${port}`);
});
