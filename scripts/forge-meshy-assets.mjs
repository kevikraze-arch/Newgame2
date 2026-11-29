#!/usr/bin/env node
/**
 * Automated Meshy v2 Text-to-3D Batch Asset Forge for Astra Sling.
 * Usage: MESHY_API_KEY=msy_... node scripts/forge-meshy-assets.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const API_KEY = process.env.MESHY_API_KEY;
const ENDPOINT = 'https://api.meshy.ai/openapi/v2/text-to-3d';
const OUT_DIR = path.resolve('public/models');

export const ASSET_MANIFEST = [
  {
    id: 'core_clockwork_drake',
    role: 'World 1 Boss Core',
    prompt: 'Ornate spherical gilded clockwork dragon core relic with glowing molten amber crystal heart and brass gears, stylized mobile game 3D asset, clean silhouette, PBR'
  },
  {
    id: 'core_abyssal_kraken',
    role: 'World 2 Boss Core',
    prompt: 'Bioluminescent deep sea kraken treasure orb wrapped in golden tentacles and glowing cyan pearl core, stylized luxury mobile game 3D asset, PBR'
  },
  {
    id: 'core_obsidian_kitsune',
    role: 'World 4 Boss Core',
    prompt: 'Carved obsidian kitsune fox guardian sphere totem with glowing jade and crimson runes and brushed gold trim, stylized 3D mobile game relic'
  },
  {
    id: 'launcher_dragon_cannon',
    role: 'Legendary Launcher',
    prompt: 'Miniature ornate golden dragon-mouth slingshot cannon turret with glowing ruby crystal barrel, top-down mobile game 3D weapon asset, PBR'
  },
  {
    id: 'launcher_astral_crossbow',
    role: 'Precision Launcher',
    prompt: 'Sleek celestial brass and sapphire crystal arbalest crossbow turret, stylized mobile puzzle game 3D launcher asset, PBR'
  }
];

async function createAndPollModel(entry) {
  console.log(`[Meshy Forge] Creating task for ${entry.id} (${entry.role})...`);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      mode: 'preview',
      ai_model: 'meshy-6-lite',
      prompt: entry.prompt,
      should_remesh: true,
      target_polycount: 4500
    })
  });

  if (!res.ok) {
    throw new Error(`Create failed (${res.status}): ${await res.text()}`);
  }

  const { result: taskId } = await res.json();
  console.log(`[Meshy Forge] Task ${taskId} started for ${entry.id}`);

  while (true) {
    await new Promise((r) => setTimeout(r, 4000));
    const poll = await fetch(`${ENDPOINT}/${taskId}`, {
      headers: { Authorization: `Bearer ${API_KEY}` }
    });
    if (!poll.ok) throw new Error(`Poll failed (${poll.status})`);
    const task = await poll.json();
    process.stdout.write(`\r  -> ${entry.id}: ${task.status} (${task.progress ?? 0}%)   `);

    if (task.status === 'SUCCEEDED') {
      console.log(`\n[Meshy Forge] Downloading ${entry.id}.glb...`);
      const glbRes = await fetch(task.model_urls.glb);
      const buf = Buffer.from(await glbRes.arrayBuffer());
      const outPath = path.join(OUT_DIR, `${entry.id}.glb`);
      await fs.writeFile(outPath, buf);
      console.log(`[Meshy Forge] Saved ${outPath} (${(buf.length / 1024).toFixed(1)} KB)`);
      return outPath;
    }

    if (task.status === 'FAILED' || task.status === 'CANCELED') {
      throw new Error(`Task ${task.status}: ${task.task_error?.message || 'unknown'}`);
    }
  }
}

async function main() {
  if (!API_KEY) {
    console.error('Missing MESHY_API_KEY environment variable.');
    process.exit(1);
  }
  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const item of ASSET_MANIFEST) {
    await createAndPollModel(item);
  }
  console.log('[Meshy Forge] All 3D .glb assets forged in public/models/!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
