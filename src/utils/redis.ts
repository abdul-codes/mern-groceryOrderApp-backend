import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

const redisPort = Number(process.env.REDIS_PORT)
const redisClient = createClient({
    password: process.env.REDIS_PASSWORD,
    socket: {
        host: process.env.REDIS_HOST,
        port: redisPort
    }});

redisClient.connect()
    .then(() => console.log('Connected to Redis'))
    .catch(err => console.error('Redis connection error:', err));

export default redisClient

