import { createClient } from 'redis';
import { RedisClientType } from 'redis';

let client: RedisClientType | null = null;

export async function getRedisClient() {
  if (!client) {

      client = createClient({
        url: process.env.REDIS_URL,
      });
      await client.connect();
  }

  return client;
}

