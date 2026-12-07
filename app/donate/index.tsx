import { useState } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Text } from '@/components/ui/app-text';
import { useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '@/hooks/use-theme';
import { BANK_ACCOUNT, getAccountFields } from '@/lib/donation';
import { Spacing, Radius, Layout } from '@/constants/spacing';
import { FontSize, FontWeight } from '@/constants/typography';

export default function DonateScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  const fields = getAccountFields(BANK_ACCOUNT);

  const handleCopy = async (label: string, value: string) => {
    await Clipboard.setStringAsync(value);
    setCopiedLabel(label);
    setTimeout(() => setCopiedLabel((current) => (current === label ? null : current)), 2000);
  };

  const handleCopyAll = async () => {
    const text = fields.map((field) => `${field.label}: ${field.value}`).join('\n');
    await handleCopy('all', text);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingHorizontal: Layout.screenPaddingH, paddingTop: Spacing.huge, paddingBottom: Spacing.xxxl }}
    >
      <TouchableOpacity style={{ marginBottom: Spacing.lg }} onPress={() => router.back()}>
        <Text style={{ fontSize: FontSize.md, color: colors.textSecondary }}>← Back</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FontSize.xxxl, fontWeight: FontWeight.bold, color: colors.text, marginBottom: Spacing.md }}>
        Support Tefillah
      </Text>
      <Text style={{ fontSize: FontSize.md, color: colors.textSecondary, lineHeight: 22, marginBottom: Spacing.xxl }}>
        Tefillah is free and always will be. Your support helps us keep it running, improve the app, and reach more people seeking to deepen their prayer life.
      </Text>

      <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.textSecondary, marginBottom: Spacing.md }}>
        Transfer any amount to
      </Text>

      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: Radius.lg, backgroundColor: colors.surface, marginBottom: Spacing.xl, overflow: 'hidden' }}>
        {fields.map((field, index) => (
          <View
            key={field.label}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: Spacing.lg,
              paddingVertical: Spacing.lg,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: colors.border,
              gap: Spacing.md,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, marginBottom: 4 }}>
                {field.label}
              </Text>
              <Text style={{ fontSize: FontSize.lg, fontWeight: FontWeight.semibold, color: colors.text }}>
                {field.value}
              </Text>
            </View>
            {field.copyable && (
              <TouchableOpacity
                style={{ paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.md, backgroundColor: colors.backgroundAlt }}
                onPress={() => handleCopy(field.label, field.value)}
              >
                <Text style={{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: colors.primary }}>
                  {copiedLabel === field.label ? 'Copied' : 'Copy'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={{ backgroundColor: colors.primary, paddingVertical: 18, borderRadius: Radius.lg, alignItems: 'center', marginBottom: Spacing.lg }}
        onPress={handleCopyAll}
      >
        <Text style={{ color: colors.textOnPrimary, fontSize: FontSize.lg, fontWeight: FontWeight.semibold }}>
          {copiedLabel === 'all' ? 'Copied to clipboard' : 'Copy account details'}
        </Text>
      </TouchableOpacity>

      {BANK_ACCOUNT.note ? (
        <Text style={{ fontSize: FontSize.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: Spacing.md }}>
          {BANK_ACCOUNT.note}
        </Text>
      ) : null}

      <Text style={{ fontSize: FontSize.sm, color: colors.textTertiary, textAlign: 'center', lineHeight: 20 }}>
        Transfers go straight to us — the app never sees your bank details. Thank you 🙏
      </Text>
    </ScrollView>
  );
}
