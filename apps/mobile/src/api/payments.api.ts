import { apiClient } from './client';

export type PaymentIntentResponse = {
  paymentId: string;
  amount: number;
  client_secret: string;
};

export const paymentsApi = {
  pay: async (orderId: number): Promise<PaymentIntentResponse> => {
    const { data } = await apiClient.post<PaymentIntentResponse>('/payment/pay', { orderId });
    return data;
  },
};
