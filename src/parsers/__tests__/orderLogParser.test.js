import { describe, it, expect } from 'vitest';
import { parseOrderLog, normalizeHeader } from '../orderLogParser';

describe('orderLogParser', () => {
  describe('normalizeHeader', () => {
    it('should convert headers to lowercase and strip spaces and special characters', () => {
      expect(normalizeHeader('Transaction ID')).toBe('transactionid');
      expect(normalizeHeader('order_id')).toBe('orderid');
      expect(normalizeHeader('Invoice#')).toBe('invoice');
      expect(normalizeHeader('  Trx  ID  ')).toBe('trxid');
      expect(normalizeHeader('payment-method')).toBe('paymentmethod');
    });
  });

  describe('parseOrderLog', () => {
    it('should map various TrxID headers explicitly to trxId (trimmed & uppercased)', () => {
      const rawRows = [
        { 'trx id': '  bks001  ', 'order id': 'ORD1' },
        { 'transaction id': 'ngd002', 'order_id': 'ORD2' },
        { 'txnid': 'rkt003', 'orderno': 'ORD3' },
        { 'trxid': '  bks004', 'invoice': 'ORD4' },
      ];

      const parsed = parseOrderLog(rawRows);
      expect(parsed.length).toBe(4);

      expect(parsed[0].trxId).toBe('BKS001');
      expect(parsed[0].orderId).toBe('ORD1');

      expect(parsed[1].trxId).toBe('NGD002');
      expect(parsed[1].orderId).toBe('ORD2');

      expect(parsed[2].trxId).toBe('RKT003');
      expect(parsed[2].orderId).toBe('ORD3');

      expect(parsed[3].trxId).toBe('BKS004');
      expect(parsed[3].orderId).toBe('ORD4');
    });

    it('should strip special characters and lowercase other fields', () => {
      const rawRows = [
        { 'Transaction ID': 'BKS001', 'Order ID': 'ORD1', 'Payment Method': 'bKash' }
      ];

      const parsed = parseOrderLog(rawRows);
      expect(parsed[0].trxId).toBe('BKS001');
      expect(parsed[0].orderId).toBe('ORD1');
      expect(parsed[0].paymentmethod).toBe('bKash');
    });
  });
});
