import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { applyEvent } from '../../src/state/thread';
import { useTransport } from '../../src/transport/context';
import type { Item } from '../../src/transport/types';
import { color, space } from '../../src/theme';
import { Composer } from '../../src/ui/Composer';
import { Row } from '../../src/ui/Row';

export default function ThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transport = useTransport();
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState('');
  const list = useRef<FlatList<Item>>(null);

  useEffect(() => {
    transport.listThreads().then((threads) => setTitle(threads.find((t) => t.id === id)?.title ?? ''));
    transport.history(id).then(setItems);

    return transport.watch(id, (event) => setItems((current) => applyEvent(current, event)));
  }, [transport, id]);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title }} />
      <FlatList
        ref={list}
        data={items}
        keyExtractor={(_, index) => String(index)}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: space.s3 }} />}
        renderItem={({ item }) => <Row item={item} />}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
      />
      <Composer onSend={(text) => transport.send(id, text)} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.panel },
  list: { padding: space.s4 }
});
