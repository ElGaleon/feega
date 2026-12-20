import { Check, CircleAlert, LoaderCircle } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { ItemKind, ToolState, type Item } from '../transport/types';
import { color, font, radius, space } from '../theme';
import { ProposalCard } from './ProposalCard';
import { Spin } from './Spin';
import { Thumb } from './Thumb';

const TOOL_ICON: Record<ToolState, () => React.ReactNode> = {
  [ToolState.Running]: () => (
    <Spin>
      <LoaderCircle size={13} color={color.text2} />
    </Spin>
  ),
  [ToolState.Done]: () => <Check size={13} color={color.done} />,
  [ToolState.Failed]: () => <CircleAlert size={13} color={color.orange} />
};

type Props = { item: Item };

export function Row({ item }: Props) {
  switch (item.kind) {
    case ItemKind.User:
      return (
        <View style={styles.user}>
          <Text style={styles.userText}>{item.text}</Text>
        </View>
      );
    case ItemKind.Agent:
      return <Text style={styles.agent}>{item.text}</Text>;
    case ItemKind.Tool:
      return (
        <View style={styles.tool}>
          <View style={styles.status}>{TOOL_ICON[item.tool.state]()}</View>
          <Text style={styles.toolTitle} numberOfLines={1}>{item.tool.title}</Text>
        </View>
      );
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
  user: { alignSelf: 'flex-end', maxWidth: '90%', paddingVertical: space.s2, paddingHorizontal: space.s3, borderRadius: radius.md, backgroundColor: color.input },
  userText: { color: color.text, fontSize: font.body, lineHeight: 24 },
  agent: { color: color.text, fontSize: font.body, lineHeight: 24 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 28, paddingHorizontal: space.s2, borderRadius: radius.md, backgroundColor: color.input },
  status: { width: 14, alignItems: 'center' },
  toolTitle: { flex: 1, color: color.text2, fontSize: font.md },
  preview: { gap: 6, padding: space.s2, borderRadius: radius.md, borderWidth: 1, borderColor: color.divider, backgroundColor: color.input },
  route: { color: color.text3, fontSize: font.xs }
});
