/**
 * Utilities for inspecting GLTF/GLB animation clips and skeletal bone rigs
 * so procedural head tracking and gestures never compound quaternions
 * onto un-animated bones.
 */

export interface TrackLike {
  name?: string;
}

export interface ClipLike {
  tracks?: TrackLike[];
}

/**
 * Returns the set of target node names whose `.quaternion` or `.rotation`
 * property is driven by the given animation clip.
 */
export function getAnimatedQuaternionBoneNames(clip?: ClipLike | null): Set<string> {
  const result = new Set<string>();
  if (!clip?.tracks?.length) return result;

  for (const track of clip.tracks) {
    const rawName = track?.name;
    if (!rawName) continue;
    const dotIdx = rawName.lastIndexOf('.');
    if (dotIdx <= 0) continue;

    const targetPath = rawName.slice(0, dotIdx);
    const property = rawName.slice(dotIdx + 1);
    if (property !== 'quaternion' && property !== 'rotation') continue;

    result.add(targetPath);
    const shortName = targetPath.split('/').pop();
    if (shortName) {
      result.add(shortName);
    }
  }

  return result;
}
