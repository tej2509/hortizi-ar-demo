import { forwardRef } from 'react'
import type { Group } from 'three'

/**
 * Lightweight high-contrast placement reticle visible on both light and dark floors.
 * Hidden automatically when hit-test data is unavailable or non-horizontal.
 */
export const PlacementReticle = forwardRef<Group>(function PlacementReticle(_props, ref) {
  return (
    <group ref={ref} visible={false} name="PlacementReticle">
      {/* Subtle dark halo for contrast on bright tiles/wood */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.145, 0.175, 48]} />
        <meshBasicMaterial color="#17241c" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      {/* Crisp white outer ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[0.125, 0.15, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} depthWrite={false} />
      </mesh>
      {/* Hortizi green inner ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[0.045, 0.06, 36]} />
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
