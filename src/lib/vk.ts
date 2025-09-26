import { VK } from 'vk-io';
import { Bots } from './db';

export function getActiveVK() {
  const bot = Bots.active();
  if (!bot) throw new Error('No active bot configured');
  return { bot, vk: new VK({ token: bot.token as string }) };
}

export function getVKForBot(bot_id:number) {
  const bot = Bots.get(bot_id);
  if (!bot) throw new Error('Bot not found');
  return { bot, vk: new VK({ token: bot.token as string }) };
}

export async function sendMessageWithBot(bot_id:number, user_id:number, text:string) {
  const { vk } = getVKForBot(bot_id);
  return vk.api.messages.send({
    user_id,
    random_id: Date.now() + Math.floor(Math.random()*1e6),
    message: text
  });
}
