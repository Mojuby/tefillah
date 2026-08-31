import { BankAccount } from '@/types/donation';

/**
 * The account donors transfer to. Same details for everyone, regardless of country.
 */
export const BANK_ACCOUNT: BankAccount = {
  accountName: 'MojubaOluwa Amakurugbonwo',
  accountNumber: '04567838888',
  bankName: 'GT Bank',
  // Optional extras — leave undefined to hide the row.
  sortCode: undefined,
  swiftCode: undefined,
  note: undefined,
};

export function getAccountFields(account: BankAccount): { label: string; value: string; copyable: boolean }[] {
  const fields: { label: string; value: string; copyable: boolean }[] = [
    { label: 'Account name', value: account.accountName, copyable: true },
    { label: 'Account number', value: account.accountNumber, copyable: true },
    { label: 'Bank', value: account.bankName, copyable: false },
  ];

  if (account.sortCode) {
    fields.push({ label: 'Sort code', value: account.sortCode, copyable: true });
  }
  if (account.swiftCode) {
    fields.push({ label: 'SWIFT / BIC', value: account.swiftCode, copyable: true });
  }

  return fields;
}
