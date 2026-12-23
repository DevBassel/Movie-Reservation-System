import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import schedule from 'node-schedule';
import { OrderService } from './order.service';

@Injectable()
export class OrderExpiryService implements OnModuleInit, OnModuleDestroy {
  private job: schedule.Job | null = null;

  constructor(private readonly orderService: OrderService) {}

  onModuleInit() {
    this.job = schedule.scheduleJob('*/10 * * * *', () => {
      void this.expireOrders();
    });
  }

  onModuleDestroy() {
    this.job?.cancel();
    this.job = null;
  }

  async expireOrders(now: Date = new Date()) {
    try {
      return await this.orderService.expireOverdueOrders(now);
    } catch (error) {
      console.error('failed to expire overdue orders', error?.message ?? error);
      return 0;
    }
  }
}
