export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
}

export interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
      };
    };
    refund?: { entity?: { id?: string; payment_id?: string } };
  };
}
