import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import {
  ChevronLeft,
  Clock,
  Database,
  Download,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react-native';

import { PinVerificationDialog } from '@/modules/dashboard/components/ui/PinVerificationDialog';
import { useBackupRestore } from '@components/ui/BackupRestoreProvider';
import {
  applyBackupData,
  exportBackupFile,
  formatBackupDate,
  getBackupCounts,
  getLastBackupAt,
  readBackupDataFromStorage,
  readBackupFile,
  type BackupCounts,
  type BackupData,
} from '@services/backup';

type DialogState = {
  status: 'success' | 'error';
  title: string;
  message: string;
};

type PendingRestore = {
  data: BackupData;
  counts: BackupCounts;
  name: string;
};

const EMPTY_COUNTS: BackupCounts = {
  accounts: 0,
  transactions: 0,
  budgets: 0,
  goals: 0,
  recurring: 0,
};

function SummaryRow({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 rounded-2xl bg-[#F6FAF7] px-4 py-4">
      <Text className="text-2xl font-extrabold text-[#173F35]">{value}</Text>
      <Text className="mt-1 text-xs font-semibold uppercase tracking-[1px] text-[#71917C]">
        {label}
      </Text>
    </View>
  );
}

export default function Backup() {
  const router = useRouter();
  const { bumpDataEpoch } = useBackupRestore();

  const [counts, setCounts] = useState<BackupCounts>(EMPTY_COUNTS);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [busyAction, setBusyAction] = useState<'export' | 'restore' | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [pendingRestore, setPendingRestore] = useState<PendingRestore | null>(null);

  const refreshSummary = useCallback(async () => {
    setLoadingSummary(true);
    try {
      const [data, last] = await Promise.all([readBackupDataFromStorage(), getLastBackupAt()]);
      setCounts(getBackupCounts(data));
      setLastBackupAt(last);
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshSummary();
    }, [refreshSummary])
  );

  const totalItems = useMemo(
    () => counts.accounts + counts.transactions + counts.budgets + counts.goals + counts.recurring,
    [counts]
  );

  const handleExport = async () => {
    if (busyAction) return;
    setBusyAction('export');
    try {
      const result = await exportBackupFile();
      setLastBackupAt(result.exportedAt);
      setDialog({
        status: 'success',
        title: 'Backup exported',
        message: `Your data was saved as ${result.fileName}. Keep this file somewhere private.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to export your backup.';
      // User-cancelled share sheets can throw on some platforms; treat unknown errors as actionable.
      setDialog({
        status: 'error',
        title: "Couldn't export backup",
        message,
      });
    } finally {
      setBusyAction(null);
      void refreshSummary();
    }
  };

  const handlePickRestoreFile = async () => {
    if (busyAction) return;
    setBusyAction('restore');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.uri) {
        setDialog({
          status: 'error',
          title: "Couldn't read file",
          message: 'No backup file was selected.',
        });
        return;
      }

      const name = (asset.name || '').toLowerCase();
      const mime = (asset.mimeType || '').toLowerCase();
      const looksJson =
        name.endsWith('.json') ||
        mime.includes('json') ||
        mime === 'text/plain' ||
        mime === 'application/octet-stream' ||
        mime === '';
      if (!looksJson) {
        setDialog({
          status: 'error',
          title: 'Invalid backup file',
          message: 'Please select a PennyWise .json backup file.',
        });
        return;
      }

      const parsed = await readBackupFile(asset.uri);
      if (!parsed.ok) {
        setDialog({
          status: 'error',
          title: 'Invalid backup file',
          message: parsed.error,
        });
        return;
      }

      setPendingRestore({
        data: parsed.data,
        counts: parsed.counts,
        name: asset.name || 'Selected backup',
      });
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Something went wrong while opening the selected file.';
      setDialog({
        status: 'error',
        title: "Couldn't open backup",
        message,
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || busyAction) return;
    setBusyAction('restore');
    try {
      await applyBackupData(pendingRestore.data);
      bumpDataEpoch();
      await refreshSummary();
      setPendingRestore(null);
      setDialog({
        status: 'success',
        title: 'Backup restored',
        message:
          'Your accounts, transactions, budgets, goals, and recurring rules were restored from the backup.',
      });
    } catch {
      setDialog({
        status: 'error',
        title: "Couldn't restore backup",
        message: 'Your existing data was left unchanged. Please try again.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <View className="flex-1 bg-[#F6FAF7]">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 56,
          paddingBottom: 24,
        }}>
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => router.back()}
            className="h-11 w-11 items-center justify-center rounded-2xl border border-gray-200 bg-white"
            accessibilityLabel="Go back"
            accessibilityRole="button">
            <ChevronLeft size={22} color="#173F35" />
          </Pressable>
          <Text className="text-2xl font-extrabold text-[#173F35]">Backup</Text>
        </View>

        <View className="mt-8 rounded-3xl border border-gray-100 bg-white p-5">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              <Database size={20} color="#173F35" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-semibold uppercase tracking-[1.5px] text-[#71917C]">
                Your data
              </Text>
              <Text className="mt-1 text-sm text-gray-500">
                {totalItems > 0 ? 'Included in a backup file' : 'No data to back up yet'}
              </Text>
            </View>
          </View>

          <View className="mt-5 flex-row gap-3">
            <SummaryRow label="Accounts" value={counts.accounts} />
            <SummaryRow label="Transactions" value={counts.transactions} />
          </View>
          <View className="mt-3 flex-row gap-3">
            <SummaryRow label="Budgets" value={counts.budgets} />
            <SummaryRow label="Goals" value={counts.goals} />
          </View>
          <View className="mt-3 flex-row gap-3">
            <SummaryRow label="Recurring" value={counts.recurring} />
            <SummaryRow label="Total items" value={totalItems} />
          </View>

          <View className="mt-5 flex-row items-center gap-2">
            <Clock size={15} color="#71917C" />
            <Text className="text-sm text-gray-500">
              {loadingSummary
                ? 'Checking backup status...'
                : lastBackupAt
                  ? `Last backup: ${formatBackupDate(lastBackupAt)}`
                  : 'Last backup: never'}
            </Text>
          </View>
        </View>

        <View className="mt-6 gap-3">
          <Pressable
            onPress={() => void handleExport()}
            disabled={busyAction !== null}
            className={`flex-row items-center gap-4 rounded-3xl border px-5 py-5 ${
              busyAction ? 'border-gray-100 bg-gray-50' : 'border-gray-100 bg-white'
            }`}
            accessibilityRole="button"
            accessibilityLabel="Export backup">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              {busyAction === 'export' ? (
                <ActivityIndicator color="#173F35" />
              ) : (
                <Download size={20} color="#173F35" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-[#173F35]">Export backup</Text>
              <Text className="mt-1 text-sm leading-5 text-gray-500">
                Save a JSON file with your accounts, transactions, budgets, goals, and recurring
                rules. Keep it private (unencrypted, PIN not included).
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => void handlePickRestoreFile()}
            disabled={busyAction !== null}
            className={`flex-row items-center gap-4 rounded-3xl border px-5 py-5 ${
              busyAction ? 'border-gray-100 bg-gray-50' : 'border-[#F3D6D6] bg-white'
            }`}
            accessibilityRole="button"
            accessibilityLabel="Restore backup">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-[#FDECEC]">
              {busyAction === 'restore' ? (
                <ActivityIndicator color="#C0392B" />
              ) : (
                <Upload size={20} color="#C0392B" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-[#C0392B]">Restore backup</Text>
              <Text className="mt-1 text-sm leading-5 text-gray-500">
                Replace current data with a PennyWise backup file. This can’t be undone.
              </Text>
            </View>
          </Pressable>
        </View>

        <View className="mt-6 rounded-3xl border border-gray-100 bg-white p-5">
          <View className="flex-row items-start gap-3">
            <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-2xl bg-[#E5F0E8]">
              <ShieldCheck size={18} color="#173F35" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-semibold text-[#173F35]">Keep your backup private</Text>
              <Text className="mt-1 text-sm leading-6 text-gray-500">
                Backup files are plain JSON and contain your financial data. Store them somewhere
                you trust. Your PIN is never included in a backup.
              </Text>
            </View>
          </View>
        </View>

        <Text className="mt-8 text-center text-xs text-gray-400">
          PennyWise • Your finances, your control.
        </Text>
      </ScrollView>

      <Modal
        visible={pendingRestore !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!busyAction) setPendingRestore(null);
        }}>
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <Pressable
            className="absolute inset-0"
            onPress={() => {
              if (!busyAction) setPendingRestore(null);
            }}
          />

          <View className="w-full max-w-[340px] rounded-[28px] bg-white px-6 pb-6 pt-6">
            <View className="flex-row items-start justify-between">
              <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-[#FDECEC]">
                <Upload size={26} color="#C0392B" />
              </View>
              <Pressable
                onPress={() => {
                  if (!busyAction) setPendingRestore(null);
                }}
                hitSlop={12}
                className="h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                accessibilityLabel="Close">
                <X size={16} color="#6B7280" />
              </Pressable>
            </View>

            <Text className="mt-5 text-xl font-extrabold text-[#173F35]">Restore this backup?</Text>
            <Text className="mt-2 text-sm leading-6 text-gray-500">
              This will replace the data currently on this device with the selected backup. Your PIN
              will not be changed.
            </Text>

            {pendingRestore ? (
              <View className="mt-4 rounded-2xl bg-[#F6FAF7] px-4 py-4">
                <Text className="text-sm font-semibold text-[#173F35]" numberOfLines={1}>
                  {pendingRestore.name}
                </Text>
                <Text className="mt-2 text-sm leading-6 text-gray-500">
                  {pendingRestore.counts.accounts} accounts • {pendingRestore.counts.transactions}{' '}
                  transactions
                  {'\n'}
                  {pendingRestore.counts.budgets} budgets • {pendingRestore.counts.goals} goals
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => void handleConfirmRestore()}
              disabled={busyAction !== null}
              className="mt-6 h-12 w-full items-center justify-center rounded-2xl bg-[#C0392B]"
              accessibilityRole="button"
              accessibilityLabel="Confirm restore">
              {busyAction === 'restore' ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-base font-semibold text-white">Restore backup</Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => {
                if (!busyAction) setPendingRestore(null);
              }}
              disabled={busyAction !== null}
              className="mt-3 h-12 w-full items-center justify-center rounded-2xl border border-gray-200 bg-white"
              accessibilityRole="button"
              accessibilityLabel="Cancel restore">
              <Text className="text-base font-semibold text-[#173F35]">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <PinVerificationDialog
        visible={dialog !== null}
        status={dialog?.status ?? 'error'}
        title={dialog?.title ?? ''}
        message={dialog?.message ?? ''}
        actionLabel={dialog?.status === 'success' ? 'Done' : 'Try again'}
        onAction={() => setDialog(null)}
        onDismiss={() => setDialog(null)}
      />
    </View>
  );
}
