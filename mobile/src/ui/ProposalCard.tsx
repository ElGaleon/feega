import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTransport } from '../transport/context';
import { ProposalState, Verdict, type Proposal } from '../transport/types';
import { color, font, radius, space } from '../theme';
import { Thumb } from './Thumb';

const SETTLED: Record<ProposalState, string> = {
  [ProposalState.Ready]: '',
  [ProposalState.Accepted]: 'Accepted',
  [ProposalState.Discarded]: 'Discarded',
  [ProposalState.Redoing]: 'Asked for another version'
};

type Props = { proposal: Proposal };

export function ProposalCard({ proposal }: Props) {
  const transport = useTransport();
  const [state, setState] = useState(proposal.state);
  const decide = (verdict: Verdict, next: ProposalState) => {
    setState(next);
    transport.decide(proposal.id, verdict);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{proposal.title}</Text>
      <Text style={styles.route}>{proposal.route} · {proposal.paths.length} files</Text>
      <View style={styles.pair}>
        <Thumb url={proposal.beforeUrl} title={`${proposal.route} before`} label="Before" />
        <Thumb url={proposal.afterUrl} title={`${proposal.route} after`} label="After" />
      </View>
      {state === ProposalState.Ready ? (
        <View style={styles.actions}>
          <Pressable style={[styles.btn, styles.no]} onPress={() => decide(Verdict.Discard, ProposalState.Discarded)}>
            <Ionicons name="close" size={16} color={color.orange} />
            <Text style={styles.noText}>Reject</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.yes]} onPress={() => decide(Verdict.Accept, ProposalState.Accepted)}>
            <Ionicons name="checkmark" size={16} color={color.accentInk} />
            <Text style={styles.yesText}>Accept</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={styles.settled}>{SETTLED[state]}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.panel, borderRadius: radius.lg, borderWidth: 1, borderColor: color.divider, padding: space.s3, gap: space.s2 },
  title: { color: color.text, fontSize: font.body, fontWeight: '600' },
  route: { color: color.text3, fontSize: font.xs },
  pair: { flexDirection: 'row', gap: space.s2 },
  actions: { flexDirection: 'row', gap: space.s2 },
  btn: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: radius.full },
  no: { borderWidth: 1, borderColor: color.fieldBorder },
  yes: { backgroundColor: color.accent },
  noText: { color: color.text, fontWeight: '600' },
  yesText: { color: color.accentInk, fontWeight: '600' },
  settled: { color: color.text2, fontSize: font.sm }
});
