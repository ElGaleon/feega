const POLL_MS = 40;

export async function quiet(sent: readonly unknown[]): Promise<void> {
  let seen = -1;

  while (seen !== sent.length) {
    seen = sent.length;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
}
