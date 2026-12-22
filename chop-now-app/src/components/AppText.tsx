import React from 'react';
import { Text, type TextProps } from 'react-native';
import { colors, typography } from '../constants/theme';

type AppTextProps = TextProps & {
  color?: string;
  size?: keyof typeof typography.sizes;
  weight?: keyof typeof typography.weights;
};

export function AppText({
  children,
  color = colors.textPrimary,
  size = 'body',
  weight = 'regular',
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      {...props}
      style={[
        {
          color,
          fontSize: typography.sizes[size],
          fontWeight: typography.weights[weight],
          includeFontPadding: false,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
