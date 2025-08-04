import express from 'express';
import http from 'http';
import users from './users';
import { requireAuth } from './middleware';
import cors from 'cors';

const app = express();

app.use(express.json());
app.use(cors({ origin: '*' }))


app.use('/users', users);

const server = http.createServer(app);

server.listen(process.env.PORT || 3000, () => {
  console.log('🚀 Listening');
});