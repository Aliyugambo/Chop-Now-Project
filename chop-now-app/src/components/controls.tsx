import React from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import {
  Beef,
  Coffee,
  CupSoda,
  Dessert,
  Fish,
  Pizza,
  Salad,
  Sandwich,
  Search,
  Soup,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react-native';
import { AppText } from './AppText';
import { colors, elevation, iconSizes, radii, spacing, touchTargets, typography } from '../constants/theme';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ children, disabled, style, ...props }: ButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        style,
        styles.primaryButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressedButton,
      ]}
    >
      {typeof children === 'string' ? (
        <AppText color={colors.surface} weight="semibold">{children}</AppText>
      ) : children}
    </Pressable>
  );
}

export function SecondaryButton({ children, disabled, style, ...props }: ButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      disabled={disabled}
      style={({ pressed }) => [
        style,
        styles.secondaryButton,
        disabled && styles.disabledSecondaryButton,
        pressed && !disabled && styles.pressedSecondaryButton,
      ]}
    >
      {typeof children === 'string' ? (
        <AppText color={disabled ? colors.disabledText : colors.primary} weight="semibold">{children}</AppText>
      ) : children}
    </Pressable>
  );
}

type IconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  active?: boolean;
  disabled?: boolean;
};

export function IconButton({
  icon: Icon,
  label,
  onPress,
  active = false,
  disabled = false,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        active && styles.iconButtonActive,
        disabled && styles.disabledIconButton,
        pressed && !disabled && styles.pressedIconButton,
      ]}
    >
      <Icon
        color={disabled ? colors.disabledText : active ? colors.primary : colors.textPrimary}
        size={iconSizes.md}
        strokeWidth={2}
      />
    </Pressable>
  );
}

type SearchInputProps = Pick<TextInputProps, 'autoFocus' | 'onSubmitEditing' | 'returnKeyType'> & {
  value?: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
  editable?: boolean;
};

export function SearchInput({
  value = '',
  onChangeText,
  placeholder = 'Search restaurants or categories',
  accessibilityLabel = 'Search restaurants and categories',
  onPress,
  editable = true,
  autoFocus,
  onSubmitEditing,
  returnKeyType = 'search',
}: SearchInputProps) {
  const contents = (
    <>
      <Search color={colors.textSecondary} size={iconSizes.md} strokeWidth={2} />
      {editable ? (
        <TextInput
          accessibilityLabel={accessibilityLabel}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={autoFocus}
          onChangeText={onChangeText}
          onSubmitEditing={onSubmitEditing}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          returnKeyType={returnKeyType}
          style={styles.searchTextInput}
          value={value}
        />
      ) : (
        <AppText color={colors.textSecondary} style={styles.searchPlaceholder}>{placeholder}</AppText>
      )}
    </>
  );

  if (!editable && onPress) {
    return (
      <Pressable
        accessibilityLabel={placeholder}
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.searchInput, pressed && styles.pressedSearchInput]}
      >
        {contents}
      </Pressable>
    );
  }

  return <View style={styles.searchInput}>{contents}</View>;
}

type CategoryChipProps = {
  label: string;
  iconName?: string;
  selected?: boolean;
  onPress?: () => void;
};

function CategoryIcon({
  category,
  color,
  size,
}: {
  category: string;
  color: string;
  size: number;
}) {
  const normalized = category.toLocaleLowerCase();
  const iconProps = { color, size, strokeWidth: 2 };

  if (/pizza|italian/.test(normalized)) return <Pizza {...iconProps} />;
  if (/burger|grill|bbq|steak/.test(normalized)) return <Beef {...iconProps} />;
  if (/seafood|fish|sushi/.test(normalized)) return <Fish {...iconProps} />;
  if (/salad|healthy|vegan|vegetarian/.test(normalized)) return <Salad {...iconProps} />;
  if (/coffee|cafe|café/.test(normalized)) return <Coffee {...iconProps} />;
  if (/drink|beverage|juice/.test(normalized)) return <CupSoda {...iconProps} />;
  if (/dessert|ice cream|sweet|bakery/.test(normalized)) return <Dessert {...iconProps} />;
  if (/soup|noodle/.test(normalized)) return <Soup {...iconProps} />;
  if (/sandwich|wrap/.test(normalized)) return <Sandwich {...iconProps} />;
  return <UtensilsCrossed {...iconProps} />;
}

export function CategoryChip({
  label,
  iconName = label,
  selected = false,
  onPress,
}: CategoryChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.categoryChip,
        selected && styles.selectedCategoryChip,
        pressed && styles.pressedCategoryChip,
      ]}
    >
      <CategoryIcon
        category={iconName}
        color={selected ? colors.surface : colors.primary}
        size={iconSizes.sm}
      />
      <AppText
        color={selected ? colors.surface : colors.textSecondary}
        size="small"
        weight={selected ? 'semibold' : 'medium'}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primaryButton: {
    minHeight: touchTargets.comfortable,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  secondaryButton: {
    minHeight: touchTargets.comfortable,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  disabledButton: { backgroundColor: colors.disabledBackground },
  disabledSecondaryButton: { borderColor: colors.disabledBackground },
  pressedButton: { backgroundColor: colors.pressed },
  pressedSecondaryButton: { backgroundColor: colors.primaryTint },
  iconButton: {
    width: touchTargets.minimum,
    height: touchTargets.minimum,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    ...elevation.card,
  },
  iconButtonActive: { backgroundColor: colors.primaryTint },
  disabledIconButton: { backgroundColor: colors.disabledBackground },
  pressedIconButton: { opacity: 0.72 },
  searchInput: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    ...elevation.card,
  },
  searchTextInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.sizes.body,
    paddingVertical: spacing.sm,
  },
  searchPlaceholder: { flex: 1 },
  pressedSearchInput: { opacity: 0.75 },
  categoryChip: {
    minHeight: touchTargets.minimum,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedCategoryChip: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  pressedCategoryChip: { opacity: 0.78 },
});
