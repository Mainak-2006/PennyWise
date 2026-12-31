import { useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react-native';

import { currentMonthKey, formatMonthLabel, shiftMonth } from '@services/analytics';
import { formatDate, isValidISODate } from '@services/transactions';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export type DatePickerMode = 'date' | 'month';

export type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  mode?: DatePickerMode;
  allowClear?: boolean;
  clearLabel?: string;
  minimumDate?: string;
  maximumDate?: string;
  hasError?: boolean;
  variant?: 'field' | 'pill';
};

function toISODate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseYearMonth(value: string): [number, number] | null {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;
  return [year, monthIndex];
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function isWithinRange(value: string, minimum?: string, maximum?: string): boolean {
  if (minimum && value < minimum) return false;
  if (maximum && value > maximum) return false;
  return true;
}

export function DatePicker({
  value,
  onChange,
  label,
  placeholder = 'Select date',
  mode = 'date',
  allowClear = false,
  clearLabel = 'Clear',
  minimumDate,
  maximumDate,
  hasError = false,
  variant = 'field',
}: DatePickerProps) {
  const [visible, setVisible] = useState(false);
  const today = mode === 'month' ? currentMonthKey() : formatTodayISO();
  const initialMonth = parseYearMonth(value || today) ?? parseYearMonth(today)!;
  const [viewYear, setViewYear] = useState(initialMonth[0]);
  const [viewMonth, setViewMonth] = useState(initialMonth[1]);

  const openPicker = () => {
    const parsed = parseYearMonth(value || today) ?? parseYearMonth(today)!;
    setViewYear(parsed[0]);
    setViewMonth(parsed[1]);
    setVisible(true);
  };

  const displayValue = useMemo(() => {
    if (!value) return '';
    if (mode === 'month') return formatMonthLabel(value);
    return isValidISODate(value) ? formatDate(value) : value;
  }, [value, mode]);

  const shiftVisibleMonth = (offset: number) => {
    const next = parseYearMonth(
      shiftMonth(`${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`, offset)
    );
    if (!next) return;
    setViewYear(next[0]);
    setViewMonth(next[1]);
  };

  const select = (nextValue: string) => {
    onChange(nextValue);
    setVisible(false);
  };

  const canSelectToday = isWithinRange(
    today,
    minimumDate,
    mode === 'month' ? maximumDate?.slice(0, 7) : maximumDate
  );

  const cells = useMemo(() => {
    if (mode === 'month') return [];
    const leadingBlanks = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = daysInMonth(viewYear, viewMonth);
    const result: (number | null)[] = Array.from({ length: leadingBlanks }, () => null);
    for (let day = 1; day <= totalDays; day += 1) result.push(day);
    return result;
  }, [mode, viewYear, viewMonth]);

  return (
    <View>
      {label ? <Text className="mb-2 text-sm font-semibold text-[#173F35]">{label}</Text> : null}

      {variant === 'pill' ? (
        <Pressable
          onPress={openPicker}
          className="h-10 flex-row items-center rounded-2xl bg-[#F6FAF7] px-3"
          accessibilityRole="button"
          accessibilityLabel={`${label ?? 'Date'}: ${displayValue || placeholder}`}>
          <CalendarDays size={16} color="#71917C" />
          <Text className="ml-2 text-sm font-bold text-[#173F35]">
            {displayValue || placeholder}
          </Text>
        </Pressable>
      ) : (
        <View
          className={`h-14 flex-row items-center rounded-2xl border bg-white px-4 ${
            hasError ? 'border-[#C0392B]' : 'border-gray-200'
          }`}>
          <Pressable
            onPress={openPicker}
            className="flex-1 flex-row items-center"
            accessibilityRole="button"
            accessibilityLabel={`${label ?? 'Date'}: ${displayValue || placeholder}`}>
            <CalendarDays size={19} color="#71917C" />
            <Text
              className={`ml-3 flex-1 text-base ${
                displayValue ? 'font-semibold text-[#173F35]' : 'text-gray-400'
              }`}>
              {displayValue || placeholder}
            </Text>
          </Pressable>
          {allowClear && value ? (
            <Pressable
              onPress={() => onChange('')}
              hitSlop={10}
              className="h-8 w-8 items-center justify-center rounded-full bg-gray-100"
              accessibilityRole="button"
              accessibilityLabel={`${clearLabel} date`}>
              <X size={15} color="#6B7280" />
            </Pressable>
          ) : null}
          <ChevronRight size={18} color="#AAB9AD" className="ml-1" />
        </View>
      )}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setVisible(false)}>
        <View className="flex-1 items-center justify-center bg-black/45 px-5">
          <Pressable className="absolute inset-0" onPress={() => setVisible(false)} />

          <View
            className="w-full max-w-[350px] rounded-[28px] bg-white px-5 pb-6 pt-5"
            style={{
              shadowColor: '#173F35',
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.16,
              shadowRadius: 24,
              elevation: 12,
            }}>
            <View className="flex-row items-center justify-between">
              <Pressable
                onPress={() => shiftVisibleMonth(-1)}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full bg-[#F6FAF7]"
                accessibilityRole="button"
                accessibilityLabel="Previous month">
                <ChevronLeft size={20} color="#173F35" />
              </Pressable>
              <Text className="text-base font-extrabold text-[#173F35]">
                {mode === 'month' ? `${viewYear}` : `${MONTHS[viewMonth]} ${viewYear}`}
              </Text>
              <Pressable
                onPress={() => shiftVisibleMonth(1)}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full bg-[#F6FAF7]"
                accessibilityRole="button"
                accessibilityLabel="Next month">
                <ChevronRight size={20} color="#173F35" />
              </Pressable>
            </View>

            {mode === 'month' ? (
              <View className="mt-5 flex-row flex-wrap gap-2">
                {MONTHS.map((monthName, index) => {
                  const monthKey = `${viewYear}-${String(index + 1).padStart(2, '0')}`;
                  const selected = monthKey === value;
                  const disabled = !isWithinRange(
                    monthKey,
                    minimumDate?.slice(0, 7),
                    maximumDate?.slice(0, 7)
                  );
                  return (
                    <Pressable
                      key={monthName}
                      onPress={() => !disabled && select(monthKey)}
                      disabled={disabled}
                      className={`h-12 w-[calc(33.33%-6px)] items-center justify-center rounded-2xl border ${
                        selected
                          ? 'border-[#173F35] bg-[#173F35]'
                          : disabled
                            ? 'border-gray-100 bg-gray-50'
                            : 'border-gray-200 bg-white'
                      }`}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled }}
                      accessibilityLabel={monthName}>
                      <Text
                        className={`text-sm font-semibold ${
                          selected ? 'text-white' : disabled ? 'text-gray-300' : 'text-[#173F35]'
                        }`}>
                        {monthName.slice(0, 3)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <>
                <View className="mt-5 flex-row">
                  {WEEKDAYS.map((day) => (
                    <View key={day} className="flex-1 items-center py-2">
                      <Text className="text-xs font-bold text-[#71917C]">{day}</Text>
                    </View>
                  ))}
                </View>

                <View className="mt-1 flex-row flex-wrap">
                  {cells.map((day, index) => {
                    if (day === null) {
                      return <View key={`blank-${index}`} className="h-11 w-[14.285%]" />;
                    }
                    const iso = toISODate(viewYear, viewMonth, day);
                    const selected = iso === value;
                    const isToday = iso === today;
                    const disabled = !isWithinRange(iso, minimumDate, maximumDate);
                    return (
                      <Pressable
                        key={iso}
                        onPress={() => !disabled && select(iso)}
                        disabled={disabled}
                        className="h-11 w-[14.285%] items-center justify-center"
                        accessibilityRole="button"
                        accessibilityState={{ selected, disabled }}
                        accessibilityLabel={formatDate(iso)}>
                        <View
                          className={`h-9 w-9 items-center justify-center rounded-full border ${
                            selected
                              ? 'border-[#173F35] bg-[#173F35]'
                              : disabled
                                ? 'border-transparent'
                                : isToday
                                  ? 'border-[#34D399] bg-[#E5F0E8]'
                                  : 'border-transparent'
                          }`}>
                          <Text
                            className={`text-sm font-semibold ${
                              selected
                                ? 'text-white'
                                : disabled
                                  ? 'text-gray-300'
                                  : 'text-[#173F35]'
                            }`}>
                            {day}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <View className="mt-6 flex-row gap-2">
              {allowClear && value ? (
                <Pressable
                  onPress={() => select('')}
                  className="h-11 items-center justify-center rounded-2xl border border-gray-200 bg-white px-4"
                  accessibilityRole="button"
                  accessibilityLabel={clearLabel}>
                  <Text className="text-sm font-semibold text-[#173F35]">{clearLabel}</Text>
                </Pressable>
              ) : null}
              {canSelectToday && (
                <Pressable
                  onPress={() => select(today)}
                  className="h-11 flex-1 items-center justify-center rounded-2xl border border-[#D6E6DB] bg-[#E5F0E8]"
                  accessibilityRole="button"
                  accessibilityLabel={mode === 'month' ? 'This month' : 'Today'}>
                  <Text className="text-sm font-bold text-[#173F35]">
                    {mode === 'month' ? 'This month' : 'Today'}
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => setVisible(false)}
                className="h-11 flex-1 items-center justify-center rounded-2xl bg-[#173F35]"
                accessibilityRole="button"
                accessibilityLabel="Close calendar">
                <Text className="text-sm font-bold text-white">Done</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function formatTodayISO(): string {
  const now = new Date();
  return toISODate(now.getFullYear(), now.getMonth(), now.getDate());
}
