
export enum BookType {
  CASH_BOOK = 'CASH_BOOK',
  PASS_BOOK = 'PASS_BOOK'
}

export enum BalanceType {
  DEBIT = 'Dr.',
  CREDIT = 'Cr.'
}

export enum TransactionType {
  CHEQUE_ISSUED_NOT_PRESENTED = 'CHEQUE_ISSUED_NOT_PRESENTED',
  CHEQUE_DEPOSITED_NOT_CREDITED = 'CHEQUE_DEPOSITED_NOT_CREDITED',
  BANK_CHARGES = 'BANK_CHARGES',
  INTEREST_ALLOWED = 'INTEREST_ALLOWED',
  DIRECT_DEPOSIT = 'DIRECT_DEPOSIT',
  DISHONOUR_OF_CHEQUE = 'DISHONOUR_OF_CHEQUE',
  DIVIDEND_COLLECTED = 'DIVIDEND_COLLECTED',
  STANDING_INSTRUCTION_PAYMENT = 'STANDING_INSTRUCTION_PAYMENT',
  INTEREST_ON_OVERDRAFT = 'INTEREST_ON_OVERDRAFT',
  CASH_BOOK_ERROR_OVERCAST = 'CASH_BOOK_ERROR_OVERCAST',
  CUSTOM = 'CUSTOM'
}

export interface BRSTransaction {
  id: string;
  type: TransactionType;
  customLabel?: string;
  amount: number;
  date: string;
  adjustment: 'ADD' | 'SUBTRACT';
  reason: string;
}

export interface BRSState {
  startingBook: BookType;
  startingBalanceType: BalanceType;
  startingAmount: number;
  date: string;
  transactions: BRSTransaction[];
}

export interface TransactionInfo {
  label: string;
  description: string;
  icon: string;
}
