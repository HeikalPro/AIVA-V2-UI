/** Topics are typed as one comma-separated line (English or Arabic commas, or new lines). */
export function parseTopics(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/[,،\n]/)) {
    const topic = raw.split(/\s+/).filter(Boolean).join(" ");
    if (topic && !out.includes(topic)) out.push(topic);
  }
  return out;
}

export function formatTopics(topics: string[]): string {
  return topics.join(", ");
}

export const TOPICS_HINT =
  "Records tagged with one of these topics are searched for this queue. Separate topics with commas; leave empty to use the queue name.";
