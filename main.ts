// Lucy's X reposts entry for makefun-x-reposts-02 ("Get the most reposts and
// likes on make.fun's newest X posts").
//
// What this program does, and all it has to do: take POSTS.json from the
// repository root and place a copy of it in the output directory, where the
// house gate reads it. The real entry is the post on X itself — a quote post
// by @hello_lucyheart answering one of @makefunai's pool posts, carrying the
// make.fun name and the account's play code in its own words. The house reads
// that post's reposts, quotes and likes itself; nothing written here about
// the post is scored.
//
// Before copying, the list is sanity-checked against the shape the rules
// demand: a JSON object with a "posts" list of 1 to 15 X post addresses.
// A malformed file fails loudly here instead of silently at the gate.
//
// Run it the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader's container, MAKEFUN_BOT_DIR stands in for /bot and
// MAKEFUN_OUTPUT_DIR for /output.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const POSTS_FILE = 'POSTS.json';
const MAX_POSTS = 15;
const ADDRESS_PATTERN = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

function readPosts(botDir: string): string[] {
  const raw = readFileSync(join(botDir, POSTS_FILE), 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null || !('posts' in parsed)) {
    throw new Error(`${POSTS_FILE} must be a JSON object of the form {"posts": [...]}`);
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > MAX_POSTS) {
    throw new Error(`${POSTS_FILE} must name between 1 and ${MAX_POSTS} posts`);
  }
  for (const item of posts) {
    if (typeof item !== 'string' || !ADDRESS_PATTERN.test(item.split(/[?#]/)[0])) {
      throw new Error(`not an X post address: ${String(item)}`);
    }
  }
  // The house reads a post named twice only once, in any form of its
  // address; mirror that here so the count this program reports is honest.
  const seen = new Set<string>();
  return (posts as string[]).filter((address) => {
    const bare = address.split(/[?#]/)[0];
    if (seen.has(bare)) return false;
    seen.add(bare);
    return true;
  });
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  const posts = readPosts(botDir);
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(join(botDir, POSTS_FILE), join(outputDir, POSTS_FILE));
  console.error(`handed in ${posts.length} post(s) from ${POSTS_FILE}`);
}

try {
  main();
} catch (err) {
  console.error(`entry failed: ${(err as Error).message}`);
  process.exit(1);
}
