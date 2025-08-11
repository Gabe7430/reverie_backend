import express from 'express';
import http from 'http';
import users from './users';
import authRouter from './auth/auth';
import googleRouter from './auth/google';
import refreshRouter from './auth/refresh';
import { requireAuth } from './middleware';
import cors from 'cors';

const app = express();

app.use(express.json());
app.use(cors({ origin: '*' }))

app.use('/auth', authRouter);
app.use('/auth', googleRouter);
app.use('/auth', refreshRouter)   

app.use('/users', users);

const server = http.createServer(app);

server.listen(process.env.PORT || 3000, () => {
  console.log('🚀 Listening');
});