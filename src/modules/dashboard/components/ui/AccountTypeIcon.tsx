import {
  CircleDollarSign,
  Coins,
  CreditCard,
  Landmark,
  PiggyBank,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import type { AccountType } from '@services/accounts';

const ICONS: Record<AccountType, LucideIcon> = {
  cash: Coins,
  bank: Landmark,
  card: CreditCard,
  savings: PiggyBank,
  investment: TrendingUp,
  other: CircleDollarSign,
};

export function AccountTypeIcon({
  type,
  size = 22,
  color = '#173F35',
}: {
  type: AccountType;
  size?: number;
  color?: string;
}) {
  const Icon = ICONS[type] ?? Wallet;
  return <Icon size={size} color={color} />;
}
