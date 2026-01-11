
import React from 'react';
import { TransactionType, TransactionInfo, BookType, BalanceType } from './types';

export const TRANSACTION_METADATA: Record<TransactionType, TransactionInfo> = {
  [TransactionType.CHEQUE_ISSUED_NOT_PRESENTED]: {
    label: 'Cheques issued but not yet presented',
    description: 'We wrote checks and reduced our records, but the bank hasn\'t paid them yet.',
    icon: 'fa-file-invoice-dollar'
  },
  [TransactionType.CHEQUE_DEPOSITED_NOT_CREDITED]: {
    label: 'Cheques deposited but not yet cleared',
    description: 'We added these to our books, but the bank is still processing them.',
    icon: 'fa-piggy-bank'
  },
  [TransactionType.BANK_CHARGES]: {
    label: 'Bank charges not recorded in Cash Book',
    description: 'The bank took money for services, reducing the Pass Book balance without our knowledge.',
    icon: 'fa-percent'
  },
  [TransactionType.INTEREST_ALLOWED]: {
    label: 'Interest allowed/credited by Bank',
    description: 'The bank gave us interest, increasing our balance, but we haven\'t recorded it.',
    icon: 'fa-chart-line'
  },
  [TransactionType.DIRECT_DEPOSIT]: {
    label: 'Direct deposit by a customer',
    description: 'A customer paid money directly into our account at the bank.',
    icon: 'fa-user-tag'
  },
  [TransactionType.DISHONOUR_OF_CHEQUE]: {
    label: 'Dishonour of a cheque previously deposited',
    description: 'A cheque we deposited bounced. The bank reversed the entry, reducing our balance.',
    icon: 'fa-exclamation-triangle'
  },
  [TransactionType.DIVIDEND_COLLECTED]: {
    label: 'Dividends collected by Bank',
    description: 'The bank received share dividends on our behalf and added it to our account.',
    icon: 'fa-coins'
  },
  [TransactionType.STANDING_INSTRUCTION_PAYMENT]: {
    label: 'Payment as per Standing Instruction',
    description: 'The bank paid a bill (like insurance) automatically as per our instructions.',
    icon: 'fa-clock'
  },
  [TransactionType.INTEREST_ON_OVERDRAFT]: {
    label: 'Interest on Bank Overdraft charged',
    description: 'Bank charged interest on the extra money we borrowed. This reduces the balance.',
    icon: 'fa-hand-holding-dollar'
  },
  [TransactionType.CASH_BOOK_ERROR_OVERCAST]: {
    label: 'Error: Payment side of Cash Book overcast',
    description: 'We accidentally added up our payments column as more than it actually was.',
    icon: 'fa-bug'
  },
  [TransactionType.CUSTOM]: {
    label: 'Add My Own Transaction',
    description: 'Create a custom entry if your specific scenario isn\'t listed here.',
    icon: 'fa-plus-circle'
  }
};

export const getAdjustmentType = (
  type: TransactionType,
  startingBook: BookType,
  isOverdraft: boolean
): 'ADD' | 'SUBTRACT' => {
  let adjustment: 'ADD' | 'SUBTRACT';

  switch (type) {
    case TransactionType.CHEQUE_ISSUED_NOT_PRESENTED:
    case TransactionType.INTEREST_ALLOWED:
    case TransactionType.DIRECT_DEPOSIT:
    case TransactionType.DIVIDEND_COLLECTED:
    case TransactionType.CASH_BOOK_ERROR_OVERCAST:
      adjustment = 'ADD';
      break;
    case TransactionType.CHEQUE_DEPOSITED_NOT_CREDITED:
    case TransactionType.BANK_CHARGES:
    case TransactionType.DISHONOUR_OF_CHEQUE:
    case TransactionType.STANDING_INSTRUCTION_PAYMENT:
    case TransactionType.INTEREST_ON_OVERDRAFT:
      adjustment = 'SUBTRACT';
      break;
    default:
      adjustment = 'ADD'; // Default for CUSTOM, user can decide in UI if needed
  }

  if (startingBook === BookType.PASS_BOOK) {
    adjustment = adjustment === 'ADD' ? 'SUBTRACT' : 'ADD';
  }
  
  return adjustment;
};
