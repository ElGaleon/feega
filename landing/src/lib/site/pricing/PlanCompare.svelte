<script lang="ts">
  import { lower } from '../lower';
  import { COMPARE_HEAD, COMPARE_ROWS } from './plan';
</script>

<section class="compare" aria-labelledby="compare-title" data-testid="plan-compare">
  <h3 id="compare-title">free or pro</h3>
  <div class="scroll">
    <table>
      <thead>
        <tr>{#each COMPARE_HEAD as head, index (index)}<th scope="col">{lower(head)}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each COMPARE_ROWS as row (row[0])}
          <tr>
            <th scope="row">{lower(row[0])}</th>
            <td>{lower(row[1])}</td>
            <td>{lower(row[2])}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>

<style>
  .compare {
    display: grid;
    gap: 12px;
    margin-top: 96px;
  }

  h3 {
    margin: 0;
    font-size: 28px;
    line-height: 1.1;
    letter-spacing: -0.04em;
    font-weight: 400;
  }

  .scroll {
    overflow-x: auto;
  }

  table {
    width: 100%;
    min-width: 420px;
    border-collapse: collapse;
  }

  th,
  td {
    padding: 14px 12px 14px 0;
    border-top: 1px solid rgba(240, 238, 233, 0.2);
    text-align: left;
    font-weight: 400;
  }

  thead th {
    border-top: 0;
    opacity: 0.65;
    font-size: 15px;
  }
</style>
