import { Pressable, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronRight } from 'lucide-react-native';

import { formatDate, formatSignedAmount, type Transaction } from '@services/transactions';

type TransactionRowProps = {
  transaction: Transaction;
  accountName?: string;
  toAccountName?: string;
  onPress?: () => void;
};

const TYPE_STYLE = {
  income: { Icon: ArrowDownLeft, background: '#E5F0E8', color: '#1B7A4B' },
  expense: { Icon: ArrowUpRight, background: '#FDECEC', color: '#C0392B' },
  transfer: { Icon: ArrowLeftRight, background: '#EAF0F8', color: '#2F5C9E' },
} as const;

export function TransactionRow({
  transaction,
  accountName,
  toAccountName,
  onPress,
}: TransactionRowProps) {
  const { Icon, background, color } = TYPE_STYLE[transaction.type];
  const subtitle =
    transaction.type === 'transfer'
      ? `${accountName ?? 'Account'} → ${toAccountName ?? 'Account'}`
      : [transaction.category, accountName].filter(Boolean).join(' • ');

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="mb-3 flex-row items-center rounded-3xl border border-gray-100 bg-white px-4 py-4"
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${transaction.type}: ${formatSignedAmount(transaction)}`}>
      <View
        style={{ backgroundColor: background }}
        className="h-12 w-12 items-center justify-center rounded-2xl">
        <Icon size={22} color={color} />
      </View>

      <View className="ml-4 flex-1">
        <Text className="text-base font-semibold text-[#173F35]" numberOfLines={1}>
          {transaction.note ||
            (transaction.type === 'transfer' ? 'Transfer' : transaction.category)}
        </Text>
        <Text className="mt-1 text-xs font-medium text-gray-500" numberOfLines={1}>
          {subtitle}
        </Text>
        <Text className="mt-1 text-[11px] text-gray-400">{formatDate(transaction.date)}</Text>
      </View>

      <View className="ml-3 items-end">
        <Text className="text-base font-bold" style={{ color }}>
          {formatSignedAmount(transaction)}
        </Text>
      </View>

      {onPress && <ChevronRight size={18} color="#AAB9AD" className="ml-1" />}
    </Pressable>
  );
}
