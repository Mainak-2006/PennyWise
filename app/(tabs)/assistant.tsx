import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';

import { useAccounts } from '@components/ui/AccountsProvider';
import { useBudgets } from '@components/ui/BudgetsProvider';
import { useGoals } from '@components/ui/GoalsProvider';
import { useTabBarClearance } from '@components/ui/tabBarInsets';
import { KeyBoardViewProvider, useKeyboardView } from '@components/ui/KeyBoardViewProvider';
import { useTransactions } from '@components/ui/TransactionsProvider';
import {
  ASSISTANT_QUICK_PROMPTS,
  ASSISTANT_SUGGESTIONS,
  askAssistant,
  type AssistantAction,
  type TransactionDraft,
} from '@services/assistant';
import { CATEGORIES, formatAmount, formatDate } from '@services/transactions';

type DraftStatus = 'pending' | 'saving' | 'saved' | 'error' | 'dismissed';

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  bullets?: string[];
  draft?: TransactionDraft;
  draftStatus?: DraftStatus;
  savedTransactionId?: string;
  actions?: AssistantAction[];
  suggestions?: string[];
};

let nextMessageId = 1;
function createMessageId(): string {
  nextMessageId += 1;
  return `msg-${Date.now()}-${nextMessageId}`;
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: createMessageId(),
    role: 'assistant',
    text: "Hi! I'm your personal finance assistant. I run entirely on your device — your data never leaves your phone. Log a transaction in plain English or ask about your money.",
    suggestions: ASSISTANT_SUGGESTIONS.slice(0, 4),
  };
}

type MessageBubbleProps = {
  message: ChatMessage;
  accounts: { id: string; name: string }[];
  onUpdateDraft: (id: string, patch: Partial<TransactionDraft>) => void;
  onSaveDraft: (id: string) => void;
  onDismissDraft: (id: string) => void;
  onRestoreDraft: (id: string) => void;
  onPressAction: (action: AssistantAction) => void;
  onPressSuggestion: (prompt: string) => void;
};

function MessageBubble({
  message,
  accounts,
  onUpdateDraft,
  onSaveDraft,
  onDismissDraft,
  onRestoreDraft,
  onPressAction,
  onPressSuggestion,
}: MessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <View className="mb-4 flex-row justify-end">
        <View className="max-w-[85%] rounded-[24px] rounded-br-md bg-[#173F35] px-4 py-3">
          <Text className="text-[15px] leading-6 text-white">{message.text}</Text>
        </View>
      </View>
    );
  }

  const draft = message.draft;
  const status: DraftStatus = message.draftStatus ?? 'pending';
  const interactive = status === 'pending' || status === 'error';
  const draftCategories = draft ? CATEGORIES[draft.type] : [];
  const selectedAccountName = draft
    ? accounts.find((account) => account.id === draft.accountId)?.name
    : undefined;

  return (
    <View className="mb-4 flex-row items-start gap-2.5">
      <View className="mt-1 h-8 w-8 items-center justify-center rounded-full bg-[#E5F0E8]">
        <Sparkles size={16} color="#173F35" />
      </View>

      <View className="flex-1 rounded-[24px] rounded-tl-md border border-gray-100 bg-white px-4 py-3.5">
        <Text className="text-[14px] leading-6 text-[#173F35]">{message.text}</Text>

        {message.bullets && message.bullets.length > 0 ? (
          <View className="mt-3 gap-2 border-t border-gray-100 pt-3">
            {message.bullets.map((bullet, index) => (
              <View key={`${index}-${bullet}`} className="flex-row items-start gap-2">
                <View className="mt-2 h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                <Text className="flex-1 text-[13px] leading-5 text-gray-700">{bullet}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {draft && status !== 'dismissed' ? (
          <View className="mt-3 rounded-2xl border border-[#D6E6DB] bg-[#F6FAF7] p-3.5">
            <View className="flex-row items-center justify-between">
              <View
                className={`rounded-full px-2.5 py-1 ${
                  draft.type === 'income' ? 'bg-[#DCFCE7]' : 'bg-[#FDECEC]'
                }`}>
                <Text
                  className={`text-[11px] font-bold ${
                    draft.type === 'income' ? 'text-[#1B7A4B]' : 'text-[#C0392B]'
                  }`}>
                  {draft.type === 'income' ? 'Income' : 'Expense'}
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <CalendarDays size={12} color="#71917C" />
                <Text className="text-xs font-medium text-gray-500">{formatDate(draft.date)}</Text>
              </View>
            </View>

            <Text className="mt-2 text-2xl font-extrabold text-[#173F35]">
              {formatAmount(draft.amount)}
            </Text>
            <Text className="mt-0.5 text-sm text-gray-600">{draft.note}</Text>

            {status === 'saved' ? (
              <View className="mt-3 flex-row items-center justify-between rounded-xl bg-[#E5F0E8] px-3 py-2.5">
                <View className="flex-row items-center gap-2">
                  <CheckCircle2 size={17} color="#1B7A4B" />
                  <Text className="text-xs font-bold text-[#1B7A4B]">
                    Saved{selectedAccountName ? ` to ${selectedAccountName}` : ''}
                  </Text>
                </View>
                {message.savedTransactionId ? (
                  <Pressable
                    onPress={() =>
                      onPressAction({
                        label: 'View',
                        route: '/transactions/[id]',
                        params: { id: message.savedTransactionId! },
                      })
                    }
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="View saved transaction">
                    <Text className="text-xs font-bold text-[#173F35]">View →</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <>
                {accounts.length > 1 ? (
                  <>
                    <Text className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-[1.2px] text-[#71917C]">
                      Account
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      {accounts.map((account) => {
                        const selected = draft.accountId === account.id;
                        return (
                          <Pressable
                            key={account.id}
                            disabled={!interactive}
                            onPress={() => onUpdateDraft(message.id, { accountId: account.id })}
                            className={`rounded-full border px-3 py-1.5 ${
                              selected
                                ? 'border-[#173F35] bg-[#173F35]'
                                : 'border-gray-200 bg-white'
                            }`}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            accessibilityLabel={`Use account ${account.name}`}>
                            <Text
                              className={`text-xs font-semibold ${
                                selected ? 'text-white' : 'text-[#173F35]'
                              }`}>
                              {account.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                ) : null}

                <Text className="mb-2 mt-3 text-[10px] font-bold uppercase tracking-[1.2px] text-[#71917C]">
                  Category
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {draftCategories.map((category) => {
                    const selected = draft.category === category;
                    return (
                      <Pressable
                        key={category}
                        disabled={!interactive}
                        onPress={() => onUpdateDraft(message.id, { category })}
                        className={`rounded-full border px-2.5 py-1.5 ${
                          selected ? 'border-[#173F35] bg-[#173F35]' : 'border-gray-200 bg-white'
                        }`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`Category ${category}`}>
                        <Text
                          className={`text-[11px] font-semibold ${
                            selected ? 'text-white' : 'text-[#173F35]'
                          }`}>
                          {category}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {status === 'error' ? (
                  <Text className="mt-3 text-xs font-semibold text-[#C0392B]">
                    Couldn&apos;t save this transaction. Please try again.
                  </Text>
                ) : null}

                <View className="mt-3.5 flex-row gap-2">
                  <Pressable
                    onPress={() => onSaveDraft(message.id)}
                    disabled={!interactive}
                    className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 ${
                      interactive ? 'bg-[#173F35]' : 'bg-[#9DB4A8]'
                    }`}
                    accessibilityRole="button"
                    accessibilityLabel="Save transaction">
                    {status === 'saving' ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Check size={16} color="#FFFFFF" />
                    )}
                    <Text className="text-sm font-bold text-white">
                      {status === 'saving' ? 'Saving...' : status === 'error' ? 'Retry' : 'Save'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onDismissDraft(message.id)}
                    disabled={!interactive}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5"
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss transaction draft">
                    <Text className="text-sm font-semibold text-gray-600">Cancel</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        ) : null}

        {draft && status === 'dismissed' ? (
          <View className="mt-3 flex-row items-center gap-3">
            <Text className="text-xs text-gray-400">Draft cancelled</Text>
            <Pressable
              onPress={() => onRestoreDraft(message.id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Restore draft">
              <Text className="text-xs font-bold text-[#173F35]">Undo</Text>
            </Pressable>
          </View>
        ) : null}

        {message.actions && message.actions.length > 0 ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {message.actions.map((action) => (
              <Pressable
                key={`${action.label}-${action.route}`}
                onPress={() => onPressAction(action)}
                className="flex-row items-center gap-1 rounded-full bg-[#E5F0E8] px-3.5 py-2"
                accessibilityRole="button"
                accessibilityLabel={action.label}>
                <Text className="text-xs font-bold text-[#173F35]">{action.label}</Text>
                <ChevronRight size={14} color="#173F35" />
              </Pressable>
            ))}
          </View>
        ) : null}

        {message.suggestions && message.suggestions.length > 0 ? (
          <View className="mt-3 gap-2">
            {message.suggestions.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => onPressSuggestion(prompt)}
                className="flex-row items-center justify-between rounded-xl border border-gray-100 bg-[#F6FAF7] px-3 py-2.5"
                accessibilityRole="button"
                accessibilityLabel={`Ask ${prompt}`}>
                <Text className="flex-1 pr-2 text-xs font-semibold text-[#173F35]">{prompt}</Text>
                <ChevronRight size={14} color="#71917C" />
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function Assistant() {
  const router = useRouter();
  const { accounts } = useAccounts();
  const { transactions, addTransaction } = useTransactions();
  const { budgets } = useBudgets();
  const { goals } = useGoals();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);
  const { keyboardVisible } = useKeyboardView();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabBarClearance = useTabBarClearance(12);

  useEffect(() => {
    if (!keyboardVisible) return;
    const timer = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    return () => clearTimeout(timer);
  }, [keyboardVisible]);

  const assistantContext = useMemo(
    () => ({
      accounts: accounts.map((account) => ({
        id: account.id,
        name: account.name,
        type: account.type,
        balance: account.balance,
      })),
      transactions: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: t.amount,
        accountId: t.accountId,
        toAccountId: t.toAccountId,
        category: t.category,
        note: t.note,
        date: t.date,
      })),
      budgets: budgets.map((budget) => ({
        id: budget.id,
        category: budget.category,
        limit: budget.limit,
      })),
      goals: goals.map((goal) => ({
        id: goal.id,
        name: goal.name,
        targetAmount: goal.targetAmount,
        savedAmount: goal.savedAmount,
        targetDate: goal.targetDate,
        autoSave: goal.autoSave
          ? {
              enabled: goal.autoSave.enabled,
              amount: goal.autoSave.amount,
              frequency: goal.autoSave.frequency,
              nextRunDate: goal.autoSave.nextRunDate,
            }
          : undefined,
      })),
    }),
    [accounts, transactions, budgets, goals]
  );

  const sendPrompt = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      const reply = askAssistant(text, assistantContext);
      const userMessage: ChatMessage = {
        id: createMessageId(),
        role: 'user',
        text,
      };
      const assistantMessage: ChatMessage = {
        id: createMessageId(),
        role: 'assistant',
        text: reply.text,
        bullets: reply.bullets,
        draft: reply.draft,
        draftStatus: reply.draft ? 'pending' : undefined,
        actions: reply.actions,
        suggestions: reply.suggestions,
      };

      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setInput('');
    },
    [assistantContext]
  );

  const handleUpdateDraft = useCallback((id: string, patch: Partial<TransactionDraft>) => {
    setMessages((prev) =>
      prev.map((message) =>
        message.id === id &&
        message.draft &&
        (message.draftStatus === 'pending' || message.draftStatus === 'error')
          ? { ...message, draft: { ...message.draft, ...patch }, draftStatus: 'pending' }
          : message
      )
    );
  }, []);

  const handleSaveDraft = useCallback(
    async (id: string) => {
      const target = messages.find((message) => message.id === id);
      if (
        !target?.draft ||
        target.draftStatus === 'saving' ||
        target.draftStatus === 'saved' ||
        !target.draft.accountId
      ) {
        return;
      }

      const draft = target.draft;
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, draftStatus: 'saving' } : m)));

      try {
        const saved = await addTransaction(draft);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === id ? { ...m, draftStatus: 'saved', savedTransactionId: saved.id } : m
          )
        );
      } catch {
        setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, draftStatus: 'error' } : m)));
      }
    },
    [messages, addTransaction]
  );

  const handleDismissDraft = useCallback((id: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, draftStatus: 'dismissed' } : m)));
  }, []);

  const handleRestoreDraft = useCallback((id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id && m.draft ? { ...m, draftStatus: 'pending' } : m))
    );
  }, []);

  const handlePressAction = useCallback(
    (action: AssistantAction) => {
      router.push({ pathname: action.route, params: action.params } as Href);
    },
    [router]
  );

  const composerBottomPadding = keyboardVisible ? 10 : tabBarClearance;

  return (
    <KeyBoardViewProvider style={{ flex: 1, backgroundColor: '#F6FAF7' }}>
      <View className="flex-1 bg-[#F6FAF7] pt-14">
        <View className="flex-row items-start justify-between px-6">
          <View>
            <Text className="text-3xl font-extrabold text-[#173F35]">Assistant</Text>
            <View className="mt-1.5 flex-row items-center gap-1.5">
              <ShieldCheck size={14} color="#4E7B61" />
              <Text className="text-xs font-medium text-[#4E7B61]">
                Private • runs offline on your device
              </Text>
            </View>
          </View>
          {messages.length > 1 ? (
            <Pressable
              onPress={() => {
                setMessages([createWelcomeMessage()]);
                setInput('');
              }}
              className="h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white"
              accessibilityLabel="Clear conversation"
              accessibilityRole="button">
              <RotateCcw size={19} color="#173F35" />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-1">
          <ScrollView
            ref={scrollRef}
            className="flex-1"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 22, paddingBottom: 12 }}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                accounts={accounts}
                onUpdateDraft={handleUpdateDraft}
                onSaveDraft={(id) => void handleSaveDraft(id)}
                onDismissDraft={handleDismissDraft}
                onRestoreDraft={handleRestoreDraft}
                onPressAction={handlePressAction}
                onPressSuggestion={sendPrompt}
              />
            ))}
          </ScrollView>

          {!keyboardVisible ? (
            <View className="pb-3">
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}>
                {ASSISTANT_QUICK_PROMPTS.map((prompt) => (
                  <Pressable
                    key={prompt}
                    onPress={() => sendPrompt(prompt)}
                    className="rounded-full border border-[#D6E6DB] bg-white px-3.5 py-2"
                    accessibilityRole="button"
                    accessibilityLabel={`Quick prompt: ${prompt}`}>
                    <Text className="text-xs font-semibold text-[#173F35]">{prompt}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View className="px-4" style={{ paddingBottom: composerBottomPadding }}>
            <View className="flex-row items-center gap-2 rounded-full border border-gray-200 bg-white py-1.5 pl-5 pr-1.5">
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Ask or type an expense..."
                placeholderTextColor="#8FA399"
                returnKeyType="send"
                onSubmitEditing={() => sendPrompt(input)}
                blurOnSubmit={false}
                className="flex-1 py-2 text-[15px] text-[#173F35]"
                accessibilityLabel="Assistant message input"
              />
              <Pressable
                onPress={() => sendPrompt(input)}
                disabled={!input.trim()}
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  input.trim() ? 'bg-[#173F35]' : 'bg-[#E5F0E8]'
                }`}
                accessibilityRole="button"
                accessibilityLabel="Send message">
                <Send size={17} color={input.trim() ? '#FFFFFF' : '#71917C'} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </KeyBoardViewProvider>
  );
}
