import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTransport } from '../../src/transport/context';
import { ProposalState, Verdict, type Proposal } from '../../src/transport/types';
import { color, font, radius, space } from '../../src/theme';
import { SwipeCard, type CardHandle } from '../../src/ui/SwipeCard';

const UNDO_WINDOW_MS = 4000;
const STACK_SHOWN = 3;
const BEHIND_INSET_PX = 12;
const BEHIND_LIFT_PX = 12;
const BEHIND_HEIGHT_PX = 380;

const VERDICT_LABEL: Record<Verdict, string> = {
  [Verdict.Accept]: 'accept',
  [Verdict.Discard]: 'discard',
  [Verdict.Redo]: 'request'
};

type Decision = { proposal: Proposal; verdict: Verdict; timer: ReturnType<typeof setTimeout> };

export default function Swipes() {
  const transport = useTransport();
  const [queue, setQueue] = useState<Proposal[]>([]);
  const [total, setTotal] = useState(0);
  const [lead, setLead] = useState<Decision | null>(null);
  const card = useRef<CardHandle>(null);
  const latest = useRef({ queue, lead });
  latest.current = { queue, lead };

  useEffect(() => {
    transport.proposals().then((all) => {
      const ready = all.filter((p) => p.state === ProposalState.Ready);
      setQueue(ready);
      setTotal(ready.length);
    });
  }, [transport]);

  const commit = (proposal: Proposal, verdict: Verdict) => {
    transport.decide(proposal.id, verdict);
    setLead((current) => (current?.proposal.id === proposal.id ? null : current));
  };

  const decided = (verdict: Verdict) => {
    const { queue: waiting, lead: previous } = latest.current;
    const proposal = waiting[0];
    setQueue((current) => current.slice(1));
    if (previous) {
      clearTimeout(previous.timer);
      transport.decide(previous.proposal.id, previous.verdict);
    }

    if (verdict === Verdict.Redo) {
      commit(proposal, verdict);
      setLead(null);

      return;
    }

    setLead({ proposal, verdict, timer: setTimeout(() => commit(proposal, verdict), UNDO_WINDOW_MS) });
  };

  const undo = () => {
    if (!lead) {
      return;
    }

    clearTimeout(lead.timer);
    setQueue((current) => [lead.proposal, ...current]);
    setLead(null);
  };

  const top = queue[0];
  const done = total - queue.length + (queue.length > 0 ? 1 : 0);

  return (
    <View style={styles.screen}>
      {top ? (
        <>
          <View style={styles.progress}>
            <View style={[styles.bar, { width: `${(done / Math.max(total, 1)) * 100}%` }]} />
          </View>
          <Text style={styles.count}>{done} of {total}</Text>
          <View style={styles.stack}>
            {queue
              .slice(0, STACK_SHOWN)
              .map((proposal, depth) => ({ proposal, depth }))
              .reverse()
              .map(({ proposal, depth }) =>
                depth === 0 ? (
                  <SwipeCard key={proposal.id} ref={card} proposal={proposal} onDecide={decided} />
                ) : (
                  <View key={proposal.id} style={[styles.behind, { left: depth * BEHIND_INSET_PX, right: depth * BEHIND_INSET_PX, top: space.s4 + depth * BEHIND_LIFT_PX }]} pointerEvents="none" />
                )
              )}
          </View>
          <View style={styles.actions}>
            <Pressable style={[styles.circle, { borderColor: color.red }]} onPress={() => card.current?.fling(Verdict.Discard)} accessibilityLabel="Discard">
              <Ionicons name="close" size={26} color={color.red} />
            </Pressable>
            <Pressable style={[styles.circle, { borderColor: color.orange }]} onPress={() => card.current?.fling(Verdict.Redo)} accessibilityLabel="Another version">
              <Ionicons name="refresh" size={24} color={color.orange} />
            </Pressable>
            <Pressable style={styles.primary} onPress={() => card.current?.fling(Verdict.Accept)} accessibilityLabel="Accept">
              <Ionicons name="checkmark" size={30} color={color.accentInk} />
            </Pressable>
          </View>
        </>
      ) : (
        <View style={styles.empty}>
          <Ionicons name="albums-outline" size={40} color={color.text3} />
          <Text style={styles.emptyTitle}>Nothing new right now</Text>
          <Text style={styles.emptyHint}>Proposals and agent runs waiting for your review show up here.</Text>
        </View>
      )}
      {lead ? (
        <Pressable style={styles.undo} onPress={undo}>
          <Ionicons name="arrow-undo" size={14} color={color.text} />
          <Text style={styles.undoText}>Undo {VERDICT_LABEL[lead.verdict]}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: space.s4, paddingTop: space.s3 },
  progress: { height: 3, borderRadius: 2, backgroundColor: color.divider, overflow: 'hidden' },
  bar: { height: 3, backgroundColor: color.accent },
  count: { color: color.text3, fontSize: font.sm, textAlign: 'center', marginTop: space.s2 },
  stack: { flex: 1, alignItems: 'center', paddingTop: space.s4 },
  behind: { position: 'absolute', height: BEHIND_HEIGHT_PX, backgroundColor: color.panel, borderRadius: radius.xl, borderWidth: 1, borderColor: color.divider },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s5, paddingBottom: space.s5 },
  circle: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color.panel },
  primary: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: color.accent },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s2, paddingHorizontal: space.s8 },
  emptyTitle: { color: color.text, fontSize: 17, fontWeight: '600' },
  emptyHint: { color: color.text2, fontSize: font.md, textAlign: 'center' },
  undo: { position: 'absolute', bottom: 110, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.panel, borderWidth: 1, borderColor: color.lineStrong, borderRadius: radius.full, paddingHorizontal: space.s4, paddingVertical: 10 },
  undoText: { color: color.text, fontSize: font.md }
});
