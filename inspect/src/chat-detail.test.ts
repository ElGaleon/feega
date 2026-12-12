import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ChatDetail, DETAIL_RULES, ToolRows, detailOf } from './chat-detail';
import { SETTINGS, SettingKey } from './settings';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('chat detail levels', () => {
  it('declare one row per level, Conversation hiding tools and Full showing everything', () => {
    expect(Object.keys(DETAIL_RULES)).toEqual([ChatDetail.Conversation, ChatDetail.Steps, ChatDetail.Full]);
    expect(DETAIL_RULES[ChatDetail.Conversation].tools).toBe(ToolRows.Hidden);
    expect(DETAIL_RULES[ChatDetail.Steps].tools).toBe(ToolRows.Row);
    expect(DETAIL_RULES[ChatDetail.Full].tools).toBe(ToolRows.Full);
  });

  it('start peer messages collapsed except at Full', () => {
    expect(DETAIL_RULES[ChatDetail.Conversation].peerOpen).toBe(false);
    expect(DETAIL_RULES[ChatDetail.Steps].peerOpen).toBe(false);
    expect(DETAIL_RULES[ChatDetail.Full].peerOpen).toBe(true);
  });

  it('read back from a saved value, falling back to Conversation', () => {
    expect(detailOf('steps')).toBe(ChatDetail.Steps);
    expect(detailOf('full')).toBe(ChatDetail.Full);
    expect(detailOf('nonsense')).toBe(ChatDetail.Conversation);
    expect(detailOf(undefined)).toBe(ChatDetail.Conversation);
  });

  it('is an editor setting, Conversation by default, declared in package.json', () => {
    const row = SETTINGS.find((each) => each.key === SettingKey.ChatDetail);

    expect(row?.fallback).toBe(ChatDetail.Conversation);
    expect(row?.choices?.map((choice) => choice.value)).toEqual(Object.values(ChatDetail));
    expect(manifest.contributes.configuration.properties[SettingKey.ChatDetail].default).toBe('conversation');
  });
});
