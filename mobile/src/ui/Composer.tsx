import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { color, radius, space } from '../theme';

type Props = { onSend: (text: string) => void };

export function Composer({ onSend }: Props) {
  const [text, setText] = useState('');
  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      return;
    }

    onSend(trimmed);
    setText('');
  };

  return (
    <View style={styles.bar}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Ask your agent"
        placeholderTextColor={color.text3}
        onSubmitEditing={submit}
        returnKeyType="send"
      />
      <Pressable style={styles.mic} disabled accessibilityLabel="Voice input, coming soon">
        <Ionicons name="mic" size={20} color={color.text3} />
      </Pressable>
      <Pressable style={styles.send} onPress={submit} accessibilityLabel="Send">
        <Ionicons name="arrow-up" size={20} color={color.accentInk} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.s2, padding: space.s3, backgroundColor: color.panel, borderTopWidth: 1, borderTopColor: color.divider },
  input: { flex: 1, color: color.text, backgroundColor: color.input, borderRadius: radius.full, paddingHorizontal: space.s4, paddingVertical: 10, fontSize: 15 },
  mic: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  send: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent }
});
