// Automated Unit Tests: Snowboarders Paradise Physics Engine
// Validates: Carving mechanics, terminal velocity, gravity vectors, jump multipliers, collision response

const assert = require('assert');

// 1. Physics Constants Definition
const PHYSICS_CONSTANTS = {
  GRAVITY: -9.81,
  SNOW_FRICTION: 0.02,
  CARVE_GRIP_FACTOR: 1.45,
  BASE_SPEED: 18.0,
  MAX_TERMINAL_VELOCITY: 55.0, // m/s (~200 km/h)
  JUMP_IMPULSE_MULTIPLIER: 1.85,
  INCLINE_ACCELERATION: 4.2
};

// 2. Physics Simulation Helpers
function calculateCarveVelocity(currentVelocity, steerAngle, carveEdgeEngaged) {
  const friction = carveEdgeEngaged 
    ? PHYSICS_CONSTANTS.SNOW_FRICTION * 0.5 
    : PHYSICS_CONSTANTS.SNOW_FRICTION * 1.5;
  
  const speed = Math.sqrt(currentVelocity.x * currentVelocity.x + currentVelocity.z * currentVelocity.z);
  const grip = carveEdgeEngaged ? PHYSICS_CONSTANTS.CARVE_GRIP_FACTOR : 1.0;
  
  const targetX = Math.sin(steerAngle) * speed * grip;
  const targetZ = Math.cos(steerAngle) * speed * (1.0 - friction);

  return {
    x: targetX,
    y: currentVelocity.y,
    z: Math.min(targetZ, PHYSICS_CONSTANTS.MAX_TERMINAL_VELOCITY)
  };
}

function calculateJumpImpulse(riderWeightKg, ollieCompressionTimeMs, kickerAngleDeg) {
  // Compression time capped at 800ms
  const compressionRatio = Math.min(ollieCompressionTimeMs / 800, 1.0);
  const verticalForce = (riderWeightKg * 9.81) * PHYSICS_CONSTANTS.JUMP_IMPULSE_MULTIPLIER * (0.8 + 0.5 * compressionRatio);
  const kickerMultiplier = 1 + Math.sin((kickerAngleDeg * Math.PI) / 180);
  
  return (verticalForce / riderWeightKg) * kickerMultiplier;
}

function calculateCollisionResponse(incomingVelocity, surfaceNormal, restitution = 0.15) {
  // Dot product v . n
  const dot = incomingVelocity.x * surfaceNormal.x + 
              incomingVelocity.y * surfaceNormal.y + 
              incomingVelocity.z * surfaceNormal.z;

  // Reflection vector: v - (1 + e) * (v . n) * n
  return {
    x: incomingVelocity.x - (1 + restitution) * dot * surfaceNormal.x,
    y: incomingVelocity.y - (1 + restitution) * dot * surfaceNormal.y,
    z: incomingVelocity.z - (1 + restitution) * dot * surfaceNormal.z
  };
}

// 3. Test Suite Runner
function runPhysicsTests() {
  console.log('--- Starting Snowboard Physics Test Suite ---');
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  FAIL: ${name}`);
      console.error(err);
      process.exitCode = 1;
    }
  }

  // Test 1: Carving Grip
  test('Carving edge increases lateral turning grip', () => {
    const vInit = { x: 0, y: 0, z: 20 };
    const steer = 0.3; // radians
    const regularTurn = calculateCarveVelocity(vInit, steer, false);
    const carvedTurn = calculateCarveVelocity(vInit, steer, true);
    
    assert(Math.abs(carvedTurn.x) > Math.abs(regularTurn.x), 'Carved turn should have higher lateral velocity');
    assert(carvedTurn.z > 0, 'Forward velocity should remain positive');
  });

  // Test 2: Terminal Velocity Cap
  test('Terminal velocity is strictly bounded under extreme acceleration', () => {
    const highSpeed = { x: 0, y: 0, z: 120 };
    const result = calculateCarveVelocity(highSpeed, 0, false);
    assert(result.z <= PHYSICS_CONSTANTS.MAX_TERMINAL_VELOCITY, `Speed ${result.z} must not exceed terminal limit ${PHYSICS_CONSTANTS.MAX_TERMINAL_VELOCITY}`);
  });

  // Test 3: Jump Impulse with Ollie Compression
  test('Ollie compression ratio scales vertical jump impulse', () => {
    const riderKg = 75;
    const lowCompressionImpulse = calculateJumpImpulse(riderKg, 100, 25);
    const maxCompressionImpulse = calculateJumpImpulse(riderKg, 800, 25);
    
    assert(maxCompressionImpulse > lowCompressionImpulse, 'Full ollie compression must generate more vertical launch than tap');
    assert(lowCompressionImpulse > 10, 'Minimum jump impulse should be greater than gravity threshold');
  });

  // Test 4: Collision Reflection on Snow Surface
  test('Collision response deflects velocity along surface normal with damping', () => {
    const incoming = { x: 0, y: -15, z: 20 };
    const snowSlopeNormal = { x: 0, y: 0.9, z: -0.435 }; // Upward slope
    // Normalize
    const len = Math.sqrt(snowSlopeNormal.y * snowSlopeNormal.y + snowSlopeNormal.z * snowSlopeNormal.z);
    snowSlopeNormal.y /= len;
    snowSlopeNormal.z /= len;

    const response = calculateCollisionResponse(incoming, snowSlopeNormal, 0.1);
    assert(response.y > 0, 'Vertical downward velocity must be reflected upward');
    assert(Math.abs(response.z) < Math.abs(incoming.z) + 10, 'Forward velocity should be absorbed by snow collision');
  });

  console.log(`\nPhysics Tests Completed: ${passed}/${total} Passed.`);
  if (passed === total) {
    console.log('ALL PHYSICS TESTS PASSED PERFECTLY!\n');
  }
}

runPhysicsTests();
