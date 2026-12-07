import { forwardRef } from 'react';
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextProps, type TextInputProps } from 'react-native';
import { fontFamilyFor } from '@/constants/fonts';

// Drop-in replacements for React Native's Text and TextInput that apply the
// brand fonts (Manrope for text, Outfit for display sizes) from the style's
// fontWeight and fontSize. An explicit fontFamily in the style still wins.
function brandStyle(style: TextProps['style'], defaultSize: number) {
  const flat = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) return style;
  const fontFamily = fontFamilyFor(flat.fontWeight, flat.fontSize ?? defaultSize);
  // fontWeight is dropped so Android doesn't fake-bold an already bold face.
  return [style, { fontFamily, fontWeight: undefined }];
}

export const Text = forwardRef<RNText, TextProps>(function Text({ style, ...rest }, ref) {
  return <RNText ref={ref} style={brandStyle(style, 14)} {...rest} />;
});

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput({ style, ...rest }, ref) {
  return <RNTextInput ref={ref} style={brandStyle(style, 14)} {...rest} />;
});
