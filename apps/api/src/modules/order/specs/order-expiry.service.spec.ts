import { OrderExpiryService } from '../order-expiry.service';

describe('OrderExpiryService', () => {
  let service: OrderExpiryService;
  let orderService: any;

  beforeEach(() => {
    orderService = {
      expireOverdueOrders: jest.fn(),
    };
    service = new OrderExpiryService(orderService);
  });

  it('delegates expiry to OrderService', async () => {
    const now = new Date();
    orderService.expireOverdueOrders.mockResolvedValue(3);

    await expect(service.expireOrders(now)).resolves.toBe(3);
    expect(orderService.expireOverdueOrders).toHaveBeenCalledWith(now);
  });

  it('swallows expiry errors and returns 0', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    orderService.expireOverdueOrders.mockRejectedValue(new Error('db down'));

    await expect(service.expireOrders()).resolves.toBe(0);
    consoleSpy.mockRestore();
  });
});
