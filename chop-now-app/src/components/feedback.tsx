import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import { AlertCircle, UtensilsCrossed, type LucideIcon } from 'lucide-react-native';
import { AppText } from './AppText';
import { PrimaryButton, SecondaryButton } from './controls';
import { colors, iconSizes, palette, radii, spacing, typography } from '../constants/theme';

type StatusBadgeProps = {
  label: string;
  tone?: 'success' | 'warning' | 'error' | 'information' | 'neutral';
};

const badgeColors = {
  success: { background: colors.successTint, text: colors.success },
  warning: { background: colors.warningTint, text: colors.warning },
  error: { background: colors.errorTint, text: colors.error },
  information: { background: colors.informationTint, text: colors.information },
  neutral: { background: colors.background, text: colors.textSecondary },
} as const;

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  const toneColors = badgeColors[tone];

  return (
    <View style={[styles.statusBadge, { backgroundColor: toneColors.background }]}>
      <AppText color={toneColors.text} size="caption" weight="semibold">{label}</AppText>
    </View>
  );
}

type LoadingStateProps = { message?: string };

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  return (
    <View accessibilityRole="progressbar" style={styles.state}>
      <ActivityIndicator color={colors.primary} size="large" />
      <AppText color={colors.textSecondary} style={styles.stateMessage}>{message}</AppText>
    </View>
  );
}

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  title,
  description,
  icon: Icon = UtensilsCrossed,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}>
        <Icon color={colors.primary} size={iconSizes.lg} strokeWidth={1.8} />
      </View>
      <AppText size="h3" weight="semibold" style={styles.stateTitle}>{title}</AppText>
      {description ? (
        <AppText color={colors.textSecondary} style={styles.stateDescription}>{description}</AppText>
      ) : null}
      {actionLabel && onAction ? (
        <SecondaryButton onPress={onAction} style={styles.stateAction}>{actionLabel}</SecondaryButton>
      ) : null}
    </View>
  );
}

type ErrorStateProps = {
  message: string;
  onRetry?: () => void;
};

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <View style={styles.errorState}>
      <AlertCircle color={colors.error} size={iconSizes.lg} strokeWidth={1.8} />
      <View style={styles.errorCopy}>
        <AppText color={colors.error} weight="semibold">Something went wrong</AppText>
        <AppText color={colors.textSecondary} size="small" style={styles.errorMessage}>{message}</AppText>
      </View>
      {onRetry ? <PrimaryButton onPress={onRetry}>Try again</PrimaryButton> : null}
    </View>
  );
}

type ImagePlaceholderProps = {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  icon?: LucideIcon;
  accessibilityLabel?: string;
};

export function ImagePlaceholder({
  uri,
  style,
  icon: Icon = UtensilsCrossed,
  accessibilityLabel,
}: ImagePlaceholderProps) {
  const [loadError, setLoadError] = useState(false);
  const shouldShowPlaceholder = !uri || loadError;

  if (shouldShowPlaceholder) {
    return (
      <View
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="image"
        style={[styles.imagePlaceholder, style]}
      >
        <Icon color={palette.warmNeutral} size={iconSizes.xl} strokeWidth={1.5} />
      </View>
    );
  }

  return (
    <Image
      accessibilityLabel={accessibilityLabel}
      resizeMode="cover"
      onError={() => setLoadError(true)}
      key={`image-${uri}`}
      source={{ uri }}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  state: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  stateIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.primaryTint,
  },
  stateTitle: { textAlign: 'center' },
  stateMessage: { textAlign: 'center', fontSize: typography.sizes.small },
  stateDescription: { textAlign: 'center', lineHeight: 20, maxWidth: 300 },
  stateAction: { marginTop: spacing.sm },
  errorState: {
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radii.md,
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  errorCopy: { alignItems: 'center', gap: spacing.xs },
  errorMessage: { textAlign: 'center' },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.plumTint,
  },
});
