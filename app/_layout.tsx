import '../global.css';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AccountsProvider } from '@components/ui/AccountsProvider';
import { AppProvider } from '@components/ui/AppProvider';
import { BackupRestoreProvider, useBackupRestore } from '@components/ui/BackupRestoreProvider';
import { BudgetsProvider } from '@components/ui/BudgetsProvider';
import { GoalsProvider } from '@components/ui/GoalsProvider';
import { RecurringProvider } from '@components/ui/RecurringProvider';
import { TransactionsProvider } from '@components/ui/TransactionsProvider';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: 'index',
};

function DataProviders() {
  const { dataEpoch } = useBackupRestore();

  return (
    <AccountsProvider key={`accounts-${dataEpoch}`}>
      <TransactionsProvider key={`transactions-${dataEpoch}`}>
        <BudgetsProvider key={`budgets-${dataEpoch}`}>
          <GoalsProvider key={`goals-${dataEpoch}`}>
            <RecurringProvider key={`recurring-${dataEpoch}`}>
              <Stack screenOptions={{ headerShown: false }} />
            </RecurringProvider>
          </GoalsProvider>
        </BudgetsProvider>
      </TransactionsProvider>
    </AccountsProvider>
  );
}

export default function Layout() {
  return (
    <AppProvider>
      <BackupRestoreProvider>
        <DataProviders />
      </BackupRestoreProvider>
    </AppProvider>
  );
}
