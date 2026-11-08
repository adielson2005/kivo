import { Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, size, space, typography } from '@/theme/tokens';

import { Text } from './Text';

type FieldProps = TextInputProps & { label: string; hint?: string };

export function TextField({ label, hint, style, ...props }: FieldProps) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.textSubtle}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          typography.body,
          styles.input,
          { color: c.text, backgroundColor: c.surface, borderColor: focused ? c.focus : c.border },
          style,
        ]}
        {...props}
      />
      {hint ? (
        <Text variant="small" color="textSubtle">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

type SearchProps = { value: string; onChange: (v: string) => void; placeholder: string; testID?: string };

export function SearchField({ value, onChange, placeholder, testID }: SearchProps) {
  const { c } = useTheme();
  return (
    <View style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }]}>
      <Search size={20} color={c.textSubtle} />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.textSubtle}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={[typography.body, styles.searchInput, { color: c.text }]}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => onChange('')} hitSlop={10}>
          <X size={18} color={c.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.xs + 2 },
  input: { minHeight: size.touch + 4, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: space.lg },
  search: {
    minHeight: size.touch + 2,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  searchInput: { flex: 1, paddingVertical: space.sm },
});
