import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const MESHY_BASE = 'https://api.meshy.ai/openapi/v2/text-to-3d';
const loader = new GLTFLoader();

/**
 * Normalizes an imported GLB scene to fit cleanly within targetRadius centered at origin.
 */
export function normalizeModel(root, targetRadius = 1.8) {
  const wrapper = new THREE.Group();
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = (targetRadius * 2) / maxDim;

  root.position.sub(center);
  wrapper.add(root);
  wrapper.scale.setScalar(scale);

  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material) {
        child.material.envMapIntensity = 1.45;
        child.material.needsUpdate = true;
      }
    }
  });

  return wrapper;
}

export function loadGLBFromURL(url, targetRadius = 1.8) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        resolve(normalizeModel(gltf.scene, targetRadius));
      },
      undefined,
      (err) => reject(err)
    );
  });
}

export function loadGLBFromFile(file, targetRadius = 1.8) {
  const objectUrl = URL.createObjectURL(file);
  return loadGLBFromURL(objectUrl, targetRadius).finally(() => {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
  });
}

/**
 * Creates a Meshy Text-to-3D preview task and polls until completion, returning a normalized THREE.Group.
 */
export async function generateMeshy3DModel({ apiKey, prompt, targetRadius = 1.8, onProgress }) {
  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Please enter your Meshy API key first.');
  }

  onProgress?.({ status: 'Submitting sculpture prompt to Meshy...', progress: 5 });

  const createRes = await fetch(MESHY_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cleanKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      mode: 'preview',
      ai_model: 'meshy-6-lite',
      prompt,
      should_remesh: true,
      target_polycount: 4500
    })
  });

  if (!createRes.ok) {
    const errBody = await createRes.text();
    throw new Error(`Meshy API error (${createRes.status}): ${errBody.slice(0, 140)}`);
  }

  const { result: taskId } = await createRes.json();
  if (!taskId) {
    throw new Error('Meshy API did not return a task ID.');
  }

  // Poll task status
  while (true) {
    await new Promise((r) => setTimeout(r, 3200));

    const pollRes = await fetch(`${MESHY_BASE}/${taskId}`, {
      headers: {
        Authorization: `Bearer ${cleanKey}`
      }
    });

    if (!pollRes.ok) {
      throw new Error(`Status check failed (${pollRes.status}).`);
    }

    const task = await pollRes.json();
    const pct = typeof task.progress === 'number' ? task.progress : 15;

    if (task.status === 'SUCCEEDED') {
      onProgress?.({ status: 'Downloading PBR .GLB mesh...', progress: 98 });
      const glbUrl = task.model_urls?.glb;
      if (!glbUrl) throw new Error('Task succeeded, but no GLB URL was provided.');
      const modelGroup = await loadGLBFromURL(glbUrl, targetRadius);
      onProgress?.({ status: '3D Sculpture Forged & Equipped!', progress: 100 });
      return modelGroup;
    }

    if (task.status === 'FAILED' || task.status === 'CANCELED') {
      throw new Error(task.task_error?.message || `Meshy generation ${task.status.toLowerCase()}.`);
    }

    onProgress?.({
      status: `Sculpting 3D mesh (${task.status || 'IN_PROGRESS'})...`,
      progress: Math.max(8, Math.min(95, pct))
    });
  }
}
