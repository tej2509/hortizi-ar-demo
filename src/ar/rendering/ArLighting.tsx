import { Environment, Lightformer } from '@react-three/drei'

/**
 * Conservative mobile-first lighting for WebXR AR sessions.
 * - Uses procedural lightweight Environment (zero external HDR download).
 * - Avoids expensive real-time shadow maps and post-processing during mobile AR.
 * - Pairs with a cheap radial ground-contact disc beneath the placed planter.
 */
export function ArLighting() {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8c8a84', 1.1]} />
      <directionalLight position={[2.5, 5.0, 2.5]} intensity={1.35} color="#fffaf2" />
      <directionalLight position={[-2.5, 2.0, -2.0]} intensity={0.55} color="#e2ebf5" />
      <Environment resolution={128} frames={1} environmentIntensity={0.6}>
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 6, 1]}
          color="#fffdf8"
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[4, 2, 3]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[4, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          position={[-4, 2, -2]}
          rotation={[0, Math.PI / 1.4, 0]}
          scale={[4, 4, 1]}
          color="#dce6f2"
        />
      </Environment>
    </>
  )
}

/**
 * Ultra-lightweight grounded shadow disc (single quad, zero render targets).
 */
export function ArContactShadowDisc({ radiusM = 0.28 }: { radiusM?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} renderOrder={-1}>
      <circleGeometry args={[radiusM * 1.45, 32]} />
      <meshBasicMaterial color="#0f1712" transparent opacity={0.22} depthWrite={false} />
    </mesh>
  )
}
