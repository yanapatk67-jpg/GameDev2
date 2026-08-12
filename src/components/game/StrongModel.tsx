"use client";

import * as THREE from "three";
import React, { JSX } from "react";
import {
  useGLTF,
  useAnimations,
} from "@react-three/drei";
import { SkeletonUtils } from "three-stdlib";

// ========================================
// Strong Models
// ========================================

export const STRONG_IDLE_URL =
  "/player/Storngidel.glb";

export const STRONG_RUN_URL =
  "/player/StorngRunning.glb";

export const STRONG_ATTACK_URL =
  "/player/StorngAttack.glb";

// ========================================
// Animation
// ========================================

const IDLE_ANIMATION = "mixamo.com";
const RUN_ANIMATION = "mixamo.com.001";
const ATTACK_ANIMATION = "mixamo.com.002";

// ========================================
// Model Settings
// ========================================

const MODEL_SCALE = 130;
const MODEL_OFFSET_Y = 0;

// ========================================
// Props
// ========================================

type StrongModelProps =
  JSX.IntrinsicElements["group"] & {
    animation?: string;
    modelUrl: string;
    paused?: boolean;
  };

// ========================================
// Remove Root Motion
// ========================================

function toInPlaceClip(
  sourceClip: THREE.AnimationClip
) {
  const clip = sourceClip.clone();

  for (const track of clip.tracks) {

    if (!track.name.endsWith(".position")) {
      continue;
    }

    if (!/hips/i.test(track.name)) {
      continue;
    }

    // ใช้ตำแหน่งเฟรมแรกเป็นฐาน
    const firstX = track.values[0];
    const firstY = track.values[1];
    const firstZ = track.values[2];

    for (
      let i = 0;
      i < track.values.length;
      i += 3
    ) {
      track.values[i] = firstX;
      track.values[i + 1] = firstY;
      track.values[i + 2] = firstZ;
    }
  }

  return clip;
}

// ========================================
// Strong Model
// ========================================

export default function StrongModel({
  animation,
  modelUrl,
  paused = false,
  ...groupProps
}: StrongModelProps) {

  const groupRef =
    React.useRef<THREE.Group>(null);

  const {
    scene,
    animations,
  } = useGLTF(modelUrl);

  // Clone skeleton
  const clonedScene =
    React.useMemo(
      () => SkeletonUtils.clone(scene),
      [scene]
    );

  // ลบ Root Motion
  const inPlaceAnimations =
    React.useMemo(
      () =>
        animations.map(
          toInPlaceClip
        ),
      [animations]
    );

  // Mesh settings
  React.useEffect(() => {

    clonedScene.traverse(
      (object) => {

        if (
          object instanceof THREE.Mesh
        ) {
          object.castShadow = true;
          object.receiveShadow = true;

          object.frustumCulled = false;
        }

      }
    );

  }, [clonedScene]);

  // Animation
  const {
    actions,
    names,
  } = useAnimations(
    inPlaceAnimations,
    groupRef
  );

  // ======================================
  // เลือก Animation
  // ======================================

  const defaultAnimation =
    modelUrl === STRONG_RUN_URL
      ? RUN_ANIMATION
      : modelUrl === STRONG_ATTACK_URL
        ? ATTACK_ANIMATION
        : IDLE_ANIMATION;

  const clipName =
    animation ??
    defaultAnimation;

  const actualClipName =
    names.includes(clipName)
      ? clipName
      : names[0];

  // ======================================
  // Play Animation
  // ======================================

  React.useEffect(() => {

    if (!actualClipName) {
      return;
    }

    const action =
      actions[actualClipName];

    if (!action) {
      return;
    }

    // หยุด Animation ตัวอื่น
    Object.entries(actions).forEach(
      ([name, otherAction]) => {

        if (
          name !== actualClipName
        ) {
          otherAction?.stop();
        }

      }
    );

    action.reset();

    action.enabled = true;

    action.setEffectiveWeight(1);

    action.setEffectiveTimeScale(1);

    // Attack เล่นครั้งเดียว
    if (
      modelUrl ===
      STRONG_ATTACK_URL
    ) {

      action.setLoop(
        THREE.LoopOnce,
        1
      );

      action.clampWhenFinished =
        true;

    } else {

      // Idle / Running วน
      action.setLoop(
        THREE.LoopRepeat,
        Infinity
      );

      action.clampWhenFinished =
        false;
    }

    action.play();

    return () => {
      action.stop();
    };

  }, [
    actions,
    actualClipName,
    modelUrl,
  ]);

  // ======================================
  // Pause
  // ======================================

  React.useEffect(() => {

    if (!actualClipName) {
      return;
    }

    const action =
      actions[actualClipName];

    if (!action) {
      return;
    }

    action.setEffectiveTimeScale(
      paused ? 0 : 1
    );

  }, [
    actions,
    actualClipName,
    paused,
  ]);

  // ======================================
  // Render
  // ======================================

  return (
    <group
      ref={groupRef}
      {...groupProps}
      dispose={null}
    >

      <group
        position={[
          0,
          MODEL_OFFSET_Y,
          0,
        ]}
        scale={[
          MODEL_SCALE,
          MODEL_SCALE,
          MODEL_SCALE,
        ]}
      >

        <primitive
          object={clonedScene}
        />

      </group>

    </group>
  );
}

// ========================================
// Preload
// ========================================

useGLTF.preload(
  STRONG_IDLE_URL
);

useGLTF.preload(
  STRONG_RUN_URL
);

useGLTF.preload(
  STRONG_ATTACK_URL
);