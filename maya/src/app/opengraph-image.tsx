export const dynamic = 'force-static';
import { ImageResponse } from 'next/og'
 
export const alt = 'Maya Studio'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'
 
export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(to right, #000000, #111111)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '40px' }}>
          <div style={{
            width: '120px',
            height: '120px',
            borderRadius: '60px',
            background: 'linear-gradient(135deg, #00C6FF, #0072FF)',
            boxShadow: '0 0 40px rgba(0, 114, 255, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: '30px'
          }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '30px', background: 'white' }} />
          </div>
          <h1 style={{ fontSize: '80px', fontWeight: 800, margin: 0, letterSpacing: '-0.05em', backgroundClip: 'text', color: 'transparent', backgroundImage: 'linear-gradient(to right, #ffffff, #a0a0a0)' }}>
            Maya Studio
          </h1>
        </div>
        <p style={{ fontSize: '40px', fontWeight: 500, color: '#888888', margin: 0, letterSpacing: '-0.02em' }}>
          The Future of Real-Time Mayas
        </p>
        <div style={{ display: 'flex', marginTop: '60px', gap: '20px' }}>
          <div style={{ padding: '10px 30px', borderRadius: '30px', background: 'rgba(255,255,255,0.1)', fontSize: '24px' }}>Zero Latency WebRTC</div>
          <div style={{ padding: '10px 30px', borderRadius: '30px', background: 'rgba(255,255,255,0.1)', fontSize: '24px' }}>Edge AI Powered</div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}
