import { apiClient } from './client';
import { TelegramLinkResponse } from '../types';

export const telegramApi = {
  getTelegramLink: async (): Promise<string> => {
    const response = await apiClient.post<TelegramLinkResponse>(
      '/api/v1/notifications/telegram/link/'
    );
    const url = response.data?.bot_url || response.data?.link;
    if (url) {
      return url;
    }
    if (response.data?.token) {
      const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'myeventlyBot';
      return `https://t.me/${botUsername}?start=${response.data.token}`;
    }
    throw new Error('Telegram ulanish havolasi topilmadi');
  },
};
