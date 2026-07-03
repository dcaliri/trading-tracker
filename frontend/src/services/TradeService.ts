import { tradesApi } from '../api/client';

export const TradeService = {
  createTrade: (data: any) => tradesApi.create(data),
};
