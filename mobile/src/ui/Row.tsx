import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { ItemKind, ToolState, type Item } from '../transport/types';
import { color, font, radius, space } from '../theme';
import { ProposalCard } from './ProposalCard';
import { Thumb } from './Thumb';

const TOOL_ICON: Record<ToolState, { name: 'sync' | 'checkmark-circle' | 'alert-circle'; tint: string }> = {
  [ToolState.Running]: { name: 'sync', tint: color.orange },
  [ToolState.Done]: { name: 'checkmark-circle', tint: color.text3 },
  [ToolState.Failed]: { name: 'alert-circle', tint: color.orange }
};

type Props = { item: Item };

export function Row({ item }: Props) {
  switch (item.kind) {
    case ItemKind.User:
      return (
        <View style={[styles.bubble, styles.user]}>
          <Text style={styles.userText}>{item.text}</Text>
        </View>
      );
    case ItemKind.Agent:
      return <Text style={styles.agent}>{item.text}</Text>;
    case ItemKind.Tool: {
      const icon = TOOL_ICON[item.tool.state];
      return (
        <View style={styles.tool}>
          <Ionicons name={icon.name} size={14} color={icon.tint} />
          <Text style={styles.toolText}>{item.tool.title}</Text>
        </View>
      );
    }
    case ItemKind.Preview:
      return (
        <View style={styles.preview}>
          <Thumb url={item.preview.url} title={item.preview.title} />
          <Text style={styles.route}>{item.preview.title} · {item.preview.route}</Text>
        </View>
      );
    case ItemKind.Proposal:
      return <ProposalCard proposal={item.proposal} />;
  }
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '82%', paddingHorizontal: space.s3, paddingVertical: space.s2, borderRadius: radius.lg },
  user: { alignSelf: 'flex-end', backgroundColor: color.accent },
  userText: { color: color.accentInk, fontSize: font.body },
  agent: { color: color.text, fontSize: font.body, lineHeight: 22 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.input, borderRadius: radius.md, paddingHorizontal: space.s2, paddingVertical: 6, alignSelf: 'flex-start' },
  toolText: { color: color.text2, fontSize: font.sm },
  preview: { backgroundColor: color.panel, borderRadius: radius.lg, padding: space.s2, borderWidth: 1, borderColor: color.divider, gap: 6 },
  route: { color: color.text3, fontSize: font.xs }
});
