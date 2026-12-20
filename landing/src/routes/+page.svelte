<script lang="ts">
  import Hero from '$lib/site/home/Hero.svelte';
  import HeroTitle from '$lib/site/home/HeroTitle.svelte';
  import DesignSection from '$lib/site/home-v3/DesignSection.svelte';
  import UxSection from '$lib/site/home-v3/UxSection.svelte';
  import AgentsSection from '$lib/site/home-v3/AgentsSection.svelte';
  import TeamsSection from '$lib/site/home-v3/TeamsSection.svelte';
  import OpenSourceSection from '$lib/site/home-v3/OpenSourceSection.svelte';
  import PricingSection from '$lib/site/home-v3/PricingSection.svelte';
  import FaqSection from '$lib/site/home-v3/FaqSection.svelte';
  import FinalCta from '$lib/site/home-v3/FinalCta.svelte';
  import { homeJsonLd } from '$lib/site/structured-data';

  import { HOME_META } from '$lib/site/seo';

  import Stage from '$lib/site/home-v3/Stage.svelte';
  import Layers from '$lib/site/home-v3/Layers.svelte';

  const HERO_BACK = { src: '/site/hero/flows.webp', alt: 'The Feega flow map with every page of a site and the paths between them', width: 2560, height: 1680 };
  const HERO_FRONT = { src: '/site/hero/personas.webp', alt: 'Simulated users with their goals, patience and device', width: 2560, height: 1680 };

  let { data } = $props();
</script>

<svelte:head>
  <title>{HOME_META.title}</title>
  <meta name="description" content={HOME_META.description} />
  <meta property="og:title" content={HOME_META.title} />
  <meta property="og:description" content={HOME_META.description} />
  <meta name="twitter:title" content={HOME_META.title} />
  <meta name="twitter:description" content={HOME_META.description} />
  {@html homeJsonLd(data.currency)}
</svelte:head>

{#snippet lead()}change any screen in a click, see where users get stuck, and let your agent handle the rest.{/snippet}

{#snippet art()}
  <Stage tone="blue">
    <Layers back={HERO_BACK} front={HERO_FRONT} />
  </Stage>
{/snippet}

<div class="site-home">
  <Hero {lead} {art}>
    {#snippet title()}<HeroTitle />{/snippet}
  </Hero>
  <DesignSection />
  <UxSection />
  <AgentsSection />
  <TeamsSection />
  <div class="panels">
    <OpenSourceSection />
    <PricingSection currency={data.currency} />
    <FaqSection />
    <FinalCta />
  </div>
</div>

<style>
  .site-home {
    background: linear-gradient(#161616 0%, #000 5.37446%);
    overflow-x: clip;
  }

  .panels {
    display: grid;
    gap: 6px;
    padding: 6px;
  }
</style>
