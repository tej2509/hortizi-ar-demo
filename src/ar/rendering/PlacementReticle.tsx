import { useFrame } from '@react-three/fiber'
import { forwardRef, useRef } from 'react'
import type { Group, Mesh } from 'three'

/**
 * Lightweight high-contrast placement reticle visible on both light and dark floors.
 * Includes a subtle inner pulse when visible so users know surface tracking is live.
 * Hidden automatically when hit-test data is unavailable, non-horizontal, or out of range.
 */
export const PlacementReticle = forwardRef<Group>(function PlacementReticle(_props, ref) {
  const pulseRingRef = useRef<Mesh>(null)

  useFrame(({ clock }) => {
    const ring = pulseRingRef.current
    if (!ring) return
    const scale = 1 + Math.sin(clock.elapsedTime * 3.5) * 0.08
    ring.scale.set(scale, scale, 1)
  })

  return (
    <group ref={ref} visible={false} name="PlacementReticle">
      {/* Dark halo for contrast on bright tiles/wood */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.145, 0.175, 48]} />
        <meshBasicMaterial color="#17241c" transparent opacity={0.48} depthWrite={false} />
      </mesh>
      {/* Crisp white outer ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[0.125, 0.15, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} />
      </mesh>
      {/* Hortizi green pulsing inner ring */}
      <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.045, 0.062, 36]} />
        <meshBasicMaterial color="#2f7d57" transparent opacity={0.95} depthWrite={false} />
      </mesh>
      {/* Center dot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <circleGeometry args={[0.014, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} />
      </mesh>
    </group>
  )
})
