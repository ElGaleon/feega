import { useImperativeHandle, type Ref } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { DRAG_COMMIT_PX, verdictOfDrag } from '../state/swipe';
import { Verdict, type Proposal } from '../transport/types';
import { color, font, radius, space } from '../theme';
import { Avatar } from './Avatar';
import { Thumb } from './Thumb';

const FLING_MS = 280;
const FLING_PX = 520;
const TILT_DEG_PER_PX = 0.05;
const STAMP_FULL_PX = 120;

const FLING_TO: Record<Verdict, { x: number; y: number }> = {
  [Verdict.Accept]: { x: FLING_PX, y: 0 },
  [Verdict.Discard]: { x: -FLING_PX, y: 0 },
  [Verdict.Redo]: { x: 0, y: -FLING_PX }
};

export type CardHandle = { fling: (verdict: Verdict) => void };

type Props = { proposal: Proposal; onDecide: (verdict: Verdict) => void; ref?: Ref<CardHandle> };

export function SwipeCard({ proposal, onDecide, ref }: Props) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const { width } = useWindowDimensions();

  const fling = (verdict: Verdict) => {
    const to = FLING_TO[verdict];
    y.value = withTiming(to.y, { duration: FLING_MS });
    x.value = withTiming(to.x, { duration: FLING_MS }, (done) => {
      if (done) {
        scheduleOnRN(onDecide, verdict);
      }
    });
  };

  const release = (dx: number, dy: number) => {
    const verdict = verdictOfDrag(dx, dy);
    if (verdict) {
      fling(verdict);

      return;
    }

    x.value = withSpring(0);
    y.value = withSpring(0);
  };

  useImperativeHandle(ref, () => ({ fling }));

  const pan = usePanGesture({
    onUpdate: (event) => {
      x.value = event.translationX;
      y.value = event.translationY;
    },
    onDeactivate: () => {
      scheduleOnRN(release, x.value, y.value);
    }
  });

  const card = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${x.value * TILT_DEG_PER_PX}deg` }]
  }));
  const accept = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [0, STAMP_FULL_PX], [0, 1], 'clamp') }));
  const discard = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-STAMP_FULL_PX, 0], [1, 0], 'clamp') }));
  const redo = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [-STAMP_FULL_PX, -DRAG_COMMIT_PX / 3, 0], [1, 0, 0], 'clamp') }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, { width: width - space.s4 * 2 }, card]}>
        <View style={styles.head}>
          <Avatar name={proposal.agent} size={28} />
          <Text style={styles.agent}>{proposal.agent}</Text>
          <View style={styles.chip}>
            <Text style={styles.chipText}>{proposal.route}</Text>
          </View>
        </View>
        <Text style={styles.title}>{proposal.title}</Text>
        <Text style={styles.summary}>{proposal.summary}</Text>
        <Text style={styles.files}>{proposal.files} files</Text>
        <View style={styles.pair}>
          <Thumb url={proposal.beforeUrl} title={`${proposal.route} before`} label="Before" />
          <Thumb url={proposal.afterUrl} title={`${proposal.route} after`} label="After" />
        </View>
        <Animated.View style={[styles.stamp, styles.stampAccept, accept]} pointerEvents="none">
          <Text style={[styles.stampText, { color: color.accent }]}>ACCEPT</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampDiscard, discard]} pointerEvents="none">
          <Text style={[styles.stampText, { color: color.red }]}>DISCARD</Text>
        </Animated.View>
        <Animated.View style={[styles.stamp, styles.stampRedo, redo]} pointerEvents="none">
          <Text style={[styles.stampText, { color: color.orange }]}>ANOTHER</Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.panel, borderRadius: radius.xl, borderWidth: 1, borderColor: color.lineStrong, padding: space.s4, gap: space.s2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  agent: { color: color.text2, fontSize: font.md, flex: 1 },
  chip: { backgroundColor: color.input, borderRadius: radius.full, paddingHorizontal: space.s2, paddingVertical: 3 },
  chipText: { color: color.text2, fontSize: font.sm },
  title: { color: color.text, fontSize: 24, fontWeight: '600', letterSpacing: -0.8, marginTop: space.s2 },
  summary: { color: color.text2, fontSize: font.body, lineHeight: 21 },
  files: { color: color.text3, fontSize: font.sm },
  pair: { flexDirection: 'row', gap: space.s2, marginTop: space.s2 },
  stamp: { position: 'absolute', top: space.s6, borderWidth: 3, borderRadius: radius.md, paddingHorizontal: space.s3, paddingVertical: 4 },
  stampAccept: { left: space.s5, borderColor: color.accent, transform: [{ rotate: '-12deg' }] },
  stampDiscard: { right: space.s5, borderColor: color.red, transform: [{ rotate: '12deg' }] },
  stampRedo: { alignSelf: 'center', top: 120, borderColor: color.orange },
  stampText: { fontSize: 24, fontWeight: '800', letterSpacing: 1 }
});
