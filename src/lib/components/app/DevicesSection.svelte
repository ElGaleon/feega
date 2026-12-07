<script lang="ts">
  import { _ } from 'svelte-i18n';
  import { invalidateAll } from '$app/navigation';
  import { DeviceState } from '../../../../packages/devices/src/pairing';
  import type { DeviceView } from '../../../../packages/devices/src/view';

  let { devices }: { devices: DeviceView[] } = $props();

  const live = $derived(devices.filter((device) => device.state !== DeviceState.Revoked));

  async function revoke(id: string) {
    await fetch(`/app/devices/${id}`, { method: 'DELETE' });
    await invalidateAll();
  }

  const statusKey = (device: DeviceView) => (device.state === DeviceState.Pending ? 'pending' : device.online ? 'online' : 'offline');
</script>

<section class="devices" data-testid="devices">
  <h2>{$_('app.projects.devices.title')}</h2>
  <p class="lead">{$_('app.projects.devices.hint')}</p>

  {#if live.length}
    <ul>
      {#each live as device (device.id)}
        <li data-testid="device" data-status={statusKey(device)}>
          <span class="dot" class:on={device.online}></span>
          <span class="name">{device.name}</span>
          <span class="state">{$_(`app.projects.devices.${statusKey(device)}`)}</span>
          <button type="button" class="revoke" onclick={() => revoke(device.id)}>{$_('app.projects.devices.revoke')}</button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty" data-testid="devices-empty">{$_('app.projects.devices.empty')}</p>
  {/if}
</section>

<style>
  .devices {
    margin-top: 40px;
    color: #fff;
  }

  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: var(--sx-w-body);
    letter-spacing: var(--sx-track-title);
    text-transform: lowercase;
  }

  .lead,
  .empty {
    margin: 8px 0 0;
    font-size: 13px;
    color: var(--sx-ink-3);
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 14px 18px;
    border: 1px solid var(--sx-line);
    border-radius: var(--sx-radius-xl);
    background: var(--fd-card);
    font-size: 14px;
  }

  .dot {
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--sx-ink-3);
  }

  .dot.on {
    background: #3ecf6e;
  }

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .state {
    font-size: 13px;
    color: var(--sx-ink-2);
  }

  .revoke {
    min-height: 30px;
    padding: 0 14px;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 999px;
    background: none;
    color: #fff;
    font: inherit;
    font-size: 13px;
    text-transform: lowercase;
    cursor: pointer;
  }

  .revoke:hover {
    border-color: #fff;
  }
</style>
