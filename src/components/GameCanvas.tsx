import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameSettings, CrosshairSettings, Weapon, GameStats } from '../types';
import { audioEngine } from './AudioEngine';

interface GameCanvasProps {
  settings: GameSettings;
  crosshair: CrosshairSettings;
  stats: GameStats;
  setStats: React.Dispatch<React.SetStateAction<GameStats>>;
  currentWeapon: Weapon;
  ammo: number;
  setAmmo: React.Dispatch<React.SetStateAction<number>>;
  reloading: boolean;
  setReloading: React.Dispatch<React.SetStateAction<boolean>>;
  isLocked: boolean;
  setIsLocked: React.Dispatch<React.SetStateAction<boolean>>;
  onHit: (isHeadshot: boolean, distance: number) => void;
  onShot: () => void;
  isZoomed: boolean;
  setIsZoomed: (isZoomed: boolean) => void;
}

export default function GameCanvas({
  settings,
  crosshair,
  stats,
  setStats,
  currentWeapon,
  ammo,
  setAmmo,
  reloading,
  setReloading,
  isLocked,
  setIsLocked,
  onHit,
  onShot,
  isZoomed,
  setIsZoomed,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // References to communicate React settings/actions to Three.js loop safely
  const settingsRef = useRef(settings);
  const currentWeaponRef = useRef(currentWeapon);
  const ammoRef = useRef(ammo);
  const reloadingRef = useRef(reloading);
  const isZoomedRef = useRef(isZoomed);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { currentWeaponRef.current = currentWeapon; }, [currentWeapon]);
  useEffect(() => { ammoRef.current = ammo; }, [ammo]);
  useEffect(() => { reloadingRef.current = reloading; }, [reloading]);
  useEffect(() => { isZoomedRef.current = isZoomed; }, [isZoomed]);

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    // --- PROCEDURAL COLOR PALETTE ---
    const COLORS = {
      floor: 0x0a0c10,
      floorTrim: 0xff4655, // Valorant Red Neon
      walls: 0x11141a,
      sky: 0x050608,
      grid: 0x1e2e3c,
      lightBlue: 0x5cdbb5, // Mint green neon
      targetBody: 0x1e2e3c, // Dark slate metal target body
      targetHead: 0xff4655, // Bullseye Valorant Red head
      beam: 0xffec00, // Yellow beam tracer
    };

    // --- THREE.JS INITIALIZATION ---
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(COLORS.sky, 0.015);

    const camera = new THREE.PerspectiveCamera(
      settingsRef.current.fov,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.rotation.order = 'YXZ';
    camera.position.set(0, 1.6, 5); // Stand at eye level, 1.6m high

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // --- CREATING LIGHTS ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(10, 40, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 100;
    const d = 25;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Neon ceiling spotlights
    const neonSpot1 = new THREE.SpotLight(COLORS.lightBlue, 3.5, 30, Math.PI / 4, 0.3, 1);
    neonSpot1.position.set(-8, 12, -10);
    neonSpot1.target.position.set(-5, 0, -25);
    scene.add(neonSpot1);
    scene.add(neonSpot1.target);

    const neonSpot2 = new THREE.SpotLight(COLORS.floorTrim, 3.5, 30, Math.PI / 4, 0.3, 1);
    neonSpot2.position.set(8, 12, -10);
    neonSpot2.target.position.set(5, 0, -25);
    scene.add(neonSpot2);
    scene.add(neonSpot2.target);

    // --- CREATING MAP (TRAINING RANGE ARCHITECTURE) ---
    // Floor
    const floorGeo = new THREE.PlaneGeometry(80, 100);
    const floorMat = new THREE.MeshLambertMaterial({ color: COLORS.floor });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Neon floor grid helper (gives spatial awareness when moving)
    const floorGrid = new THREE.GridHelper(80, 40, COLORS.floorTrim, COLORS.grid);
    floorGrid.position.y = 0.005;
    scene.add(floorGrid);

    // Back wall/Backboard (The firing range target backing)
    const backWallGeo = new THREE.BoxGeometry(70, 25, 2);
    const backWallMat = new THREE.MeshStandardMaterial({
      color: COLORS.walls,
      roughness: 0.8,
    });
    const backWall = new THREE.Mesh(backWallGeo, backWallMat);
    backWall.position.set(0, 12.5, -30); // 30 meters away
    backWall.receiveShadow = true;
    backWall.castShadow = true;
    scene.add(backWall);

    // Dynamic distance measuring strip
    const stripGeo = new THREE.PlaneGeometry(70, 0.5);
    const stripMat = new THREE.MeshBasicMaterial({ color: COLORS.lightBlue, side: THREE.DoubleSide });
    const distStrip = new THREE.Mesh(stripGeo, stripMat);
    distStrip.position.set(0, 0.02, -30); // At base of the target wall
    distStrip.rotation.x = -Math.PI / 2;
    scene.add(distStrip);

    // 10m, 20m, 30m helper borders across the floor
    const rangeLines = [
      { z: -10, col: 0x3b4261, name: "10M" },
      { z: -20, col: COLORS.lightBlue, name: "20M" },
      { z: -30, col: COLORS.floorTrim, name: "30M" },
    ];
    rangeLines.forEach((line) => {
      const lineGeo = new THREE.BoxGeometry(40, 0.05, 0.15);
      const lineMat = new THREE.MeshBasicMaterial({ color: line.col });
      const boundaryLine = new THREE.Mesh(lineGeo, lineMat);
      boundaryLine.position.set(0, 0.02, line.z);
      scene.add(boundaryLine);
    });

    // Left and Right walls
    const sideWallGeo = new THREE.BoxGeometry(2, 25, 100);
    const sideWallMat = new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.9 });
    
    const leftWall = new THREE.Mesh(sideWallGeo, sideWallMat);
    leftWall.position.set(-30, 12.5, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, sideWallMat);
    rightWall.position.set(30, 12.5, 0);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // --- GUN MODEL ATTACHED TO CAMERA ---
    // Creating group to easily manipulate positioning, recoil, sway
    const gunContainer = new THREE.Group();
    scene.add(gunContainer);

    // Vandal-like automatic rifle / Sheriff-handgun shapes
    const gunBodyGeo = new THREE.BoxGeometry(0.06, 0.06, 0.35);
    const gunBodyMat = new THREE.MeshStandardMaterial({ color: 0x232731, metalness: 0.7, roughness: 0.3 });
    const gunBody = new THREE.Mesh(gunBodyGeo, gunBodyMat);
    gunBody.position.set(0, 0, -0.1);
    gunContainer.add(gunBody);

    const barrelGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.25);
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x090a0f, metalness: 0.9, roughness: 0.1 });
    const barrel = new THREE.Mesh(barrelGeo, barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.25);
    gunContainer.add(barrel);

    // Neon stripe across the barrel for a futuristic sci-fi Valorant feel
    const stripeGeo2 = new THREE.BoxGeometry(0.005, 0.005, 0.25);
    const stripeMat2 = new THREE.MeshBasicMaterial({ color: COLORS.lightBlue });
    const stripe = new THREE.Mesh(stripeGeo2, stripeMat2);
    stripe.position.set(0, 0.031, -0.2);
    gunContainer.add(stripe);

    const muzzleFlashLight = new THREE.PointLight(0xffae00, 0, 10);
    muzzleFlashLight.position.set(0, 0.01, -0.38);
    gunContainer.add(muzzleFlashLight);

    const flashGeo = new THREE.SphereGeometry(0.05, 8, 8);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0 });
    const muzzleFlashMesh = new THREE.Mesh(flashGeo, flashMat);
    muzzleFlashMesh.position.set(0, 0.01, -0.38);
    gunContainer.add(muzzleFlashMesh);

    // --- TARGET (PRACTICE BOTS) ENGINE ---
    interface Bot {
      id: string;
      group: THREE.Group;
      head: THREE.Mesh;
      body: THREE.Mesh;
      distance: number;
      isMoving: boolean;
      direction: number; // 1 or -1
      speed: number;
      spawnX: number;
      spawnY: number;
      hitAnimationTimer: number; // For hit flashes
      hp: number;
    }

    const activeBots: Bot[] = [];

    const createTargetBot = (id: string, x: number, y: number, z: number, moving: boolean = false): Bot => {
      const botGroup = new THREE.Group();
      botGroup.position.set(x, y, z);
      scene.add(botGroup);

      // 1. Pod stand (the metal pole from the floor)
      const poleGeo = new THREE.CylinderGeometry(0.08, 0.08, y);
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x2d313d, metalness: 0.5, roughness: 0.5 });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(0, -y / 2, 0);
      pole.castShadow = true;
      pole.receiveShadow = true;
      botGroup.add(pole);

      // 2. Head mesh
      const headGeo = new THREE.SphereGeometry(0.3, 16, 16);
      const headMat = new THREE.MeshStandardMaterial({
        color: COLORS.targetHead,
        emissive: COLORS.targetHead,
        emissiveIntensity: 0.25,
        roughness: 0.2,
      });
      const head = new THREE.Mesh(headGeo, headMat);
      // Positioned slightly above center
      head.position.set(0, 1.25, 0);
      head.castShadow = true;
      botGroup.add(head);

      // 3. Body Mesh
      const bodyGeo = new THREE.CylinderGeometry(0.42, 0.32, 1.6, 12);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: COLORS.targetBody,
        emissive: COLORS.targetBody,
        emissiveIntensity: 0.15,
        roughness: 0.4,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.set(0, 0.25, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      botGroup.add(body);

      // Link identifier to mesh objects for raycasting checks
      head.userData = { id, type: 'head' };
      body.userData = { id, type: 'body' };

      return {
        id,
        group: botGroup,
        head,
        body,
        distance: Math.abs(z),
        isMoving: moving,
        direction: Math.random() > 0.5 ? 1 : -1,
        speed: 1.5 + Math.random() * 2.0, // m/s
        spawnX: x,
        spawnY: y,
        hitAnimationTimer: 0,
        hp: 2,
      };
    };

    // Re-spawn helper
    const repositionBot = (bot: Bot) => {
      const isMovingMode = settingsRef.current.mode === 'MOVING';
      const isFlickMode = settingsRef.current.mode === 'FLICK';
      
      const nextX = isFlickMode ? (Math.random() * 22 - 11) : (Math.random() * 26 - 13);
      const nextY = 1.0 + Math.random() * 2.8;
      // Spawn at varying distances
      const nextZ = -15 - Math.random() * 14; // Between 15m and 29m

      bot.group.position.set(nextX, nextY, nextZ);
      bot.distance = Math.abs(nextZ);
      bot.isMoving = isMovingMode;
      bot.speed = 1.8 + Math.random() * 3.2;
      bot.direction = Math.random() > 0.5 ? 1 : -1;
      bot.hp = 2; // Full restore on respawn

      // Reset material properties
      const headMat = bot.head.material as THREE.MeshStandardMaterial;
      const bodyMat = bot.body.material as THREE.MeshStandardMaterial;
      headMat.color.setHex(COLORS.targetHead);
      headMat.emissive.setHex(COLORS.targetHead);
      bodyMat.color.setHex(COLORS.targetBody);
      bodyMat.emissive.setHex(COLORS.targetBody);

      bot.hitAnimationTimer = 0;
      bot.group.scale.set(1, 1, 1);
    };

    // Spawn initial set based on mode
    const initializeTargets = () => {
      // Clear any existing
      activeBots.forEach((b) => scene.remove(b.group));
      activeBots.length = 0;

      const runMode = settingsRef.current.mode;
      if (runMode === 'FLICK') {
        // Just one rapid flick target
        activeBots.push(createTargetBot('bot-1', 0, 1.5, -20, false));
      } else if (runMode === 'MOVING') {
        // 3 moving bots
        activeBots.push(createTargetBot('bot-1', -8, 1.8, -22, true));
        activeBots.push(createTargetBot('bot-2', 0, 1.2, -18, true));
        activeBots.push(createTargetBot('bot-3', 8, 2.2, -26, true));
      } else {
        // STATIC or TIME_ATTACK (3 standard targets)
        activeBots.push(createTargetBot('bot-1', -10, 1.4, -20, false));
        activeBots.push(createTargetBot('bot-2', 0, 1.8, -25, false));
        activeBots.push(createTargetBot('bot-3', 10, 1.2, -16, false));
      }
    };

    initializeTargets();

    // --- BULLET IMPACT PARTICLES ENGINE ---
    interface Spark {
      mesh: THREE.Mesh;
      velocity: THREE.Vector3;
      life: number;
    }
    const activeSparks: Spark[] = [];

    const createImpactSparks = (point: THREE.Vector3, isHead: boolean) => {
      const sparkColor = isHead ? 0xff004f : COLORS.lightBlue;
      const count = isHead ? 25 : 12;

      for (let i = 0; i < count; i++) {
        const sparkGeo = new THREE.SphereGeometry(0.04 + Math.random() * 0.04, 4, 4);
        const sparkMat = new THREE.MeshBasicMaterial({ color: sparkColor });
        const sparkMesh = new THREE.Mesh(sparkGeo, sparkMat);
        sparkMesh.position.copy(point);
        scene.add(sparkMesh);

        // Explode outwards
        const velocity = new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8 + (isHead ? 3 : 1),
          (Math.random() - 0.5) * 8
        );

        activeSparks.push({
          mesh: sparkMesh,
          velocity,
          life: 0.3 + Math.random() * 0.4, // Max lifespan in seconds
        });
      }
    };

    // Tracer lines
    interface Tracer {
      line: THREE.Line;
      birth: number;
      life: number;
    }
    const activeTracers: Tracer[] = [];

    const spawnBulletTracer = (start: THREE.Vector3, end: THREE.Vector3) => {
      const tracerMat = new THREE.LineBasicMaterial({ color: COLORS.beam });
      const points = [start.clone(), end.clone()];
      const tracerGeo = new THREE.BufferGeometry().setFromPoints(points);
      const tracerLine = new THREE.Line(tracerGeo, tracerMat);
      scene.add(tracerLine);

      activeTracers.push({
        line: tracerLine,
        birth: performance.now(),
        life: 110, // Milliseconds to display tracer
      });
    };

    // --- KEYBOARD & PLAYER MOVEMENT PHYSICS ---
    const keys: Record<string, boolean> = {
      KeyW: false, KeyS: false, KeyA: false, KeyD: false, Space: false,
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'KeyS' || e.code === 'KeyA' || e.code === 'KeyD') {
        keys[e.code] = true;
      }
      if (e.code === 'Space') {
        keys['Space'] = true;
      }
      if (e.code === 'KeyR' && !reloadingRef.current && ammoRef.current < currentWeaponRef.current.capacity) {
        // Trigger Reload
        setReloading(true);
        audioEngine.playReload();
        setTimeout(() => {
          setAmmo(currentWeaponRef.current.capacity);
          setReloading(false);
        }, 1200);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'KeyS' || e.code === 'KeyA' || e.code === 'KeyD') {
        keys[e.code] = false;
      }
      if (e.code === 'Space') {
        keys['Space'] = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Dynamic mouse controls (Pointer Lock mechanics)
    let pitch = 0; // Rotate up/down (X axis)
    let yaw = 0;   // Rotate left/right (Y axis)

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;

      let zoomFactor = 1.0;
      if (isZoomedRef.current) {
        if (currentWeaponRef.current.type === 'sniper') zoomFactor = 0.22;
        else if (currentWeaponRef.current.type === 'rifle') zoomFactor = 0.75;
        else if (currentWeaponRef.current.type === 'pistol') zoomFactor = 0.85;
      }

      const sens = settingsRef.current.sensitivity * 0.0011 * zoomFactor;
      yaw -= e.movementX * sens;
      pitch -= e.movementY * sens;

      // Limit pitched rotation to prevent player from doing complete backflips
      pitch = Math.max(-Math.PI / 2.05, Math.min(Math.PI / 2.05, pitch));

      // Standard FPS Euler angle rotation mapping
      camera.rotation.set(pitch, yaw, 0);
    };

    const onPointerLockChange = () => {
      const isNowLocked = document.pointerLockElement === canvasRef.current;
      setIsLocked(isNowLocked);
      if (isNowLocked) {
        audioEngine.resume(); // Hot-start Audio context safely on user gesture
      } else {
        setIsZoomed(false); // Reset zoom state when unlock occurs
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    const onCanvasClick = () => {
      if (document.pointerLockElement !== canvasRef.current) {
        canvasRef.current?.requestPointerLock();
      }
    };
    canvasRef.current.addEventListener('click', onCanvasClick);

    // --- SHOOTING RAYCAST MECHANICS ---
    let fireHoldTimer = 0;
    let recoilOffsetZ = 0;
    let recoilOffsetY = 0;
    let recoilTargetY = 0; // Upwards pitch recoil influence

    const handleShootAction = () => {
      if (reloadingRef.current) return;
      if (ammoRef.current <= 0) {
        audioEngine.playEmptyClick();
        return;
      }

      // 1. Consume bullet and trigger animations/sounds
      setAmmo((a) => a - 1);
      onShot();
      audioEngine.playShot(currentWeaponRef.current.type);

      // Trigger weapon fire animation trigger
      muzzleFlashLight.intensity = 8.0;
      (muzzleFlashMesh.material as THREE.MeshBasicMaterial).opacity = 0.95;

      // Recoil feedback positioning
      recoilOffsetZ = 0.12 * currentWeaponRef.current.recoilForce;
      recoilOffsetY = 0.05 * currentWeaponRef.current.recoilForce;
      
      // Rotational kickback
      const kick = 0.015 * currentWeaponRef.current.recoilForce;
      pitch += kick;
      camera.rotation.set(pitch, yaw, 0);

      // 2. Perform Firing Raycast
      // Calculate target starting from center of camera
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

      // We intersect meshes inside active bots
      const targetMeshes: THREE.Object3D[] = [];
      activeBots.forEach((bot) => {
        targetMeshes.push(bot.head, bot.body);
      });
      // Include back board wall to draw wallimpact spark
      targetMeshes.push(backWall);

      const intersects = raycaster.intersectObjects(targetMeshes);
      
      // Bullet source is estimated weapon position
      const startTracerPos = new THREE.Vector3();
      gunBody.getWorldPosition(startTracerPos);

      if (intersects.length > 0) {
        const hit = intersects[0];
        const hitPoint = hit.point;
        
        spawnBulletTracer(startTracerPos, hitPoint);

        const userData = hit.object.userData;
        if (userData && userData.id) {
          const hitBot = activeBots.find((b) => b.id === userData.id);
          if (hitBot) {
            const isHead = userData.type === 'head';
            
            // Audio confirmation (procedural hit sound)
            audioEngine.playHit(isHead);
            
            // Turn hit component white briefly
            const hitMesh = hit.object as THREE.Mesh;
            const targetMeshMat = hitMesh.material as THREE.MeshStandardMaterial;
            targetMeshMat.color.setHex(0xffffff); // Flash white impact
            targetMeshMat.emissive.setHex(isHead ? 0xff004f : 0x5cdbb5);
            hitBot.hitAnimationTimer = 0.155; // stays white for 155ms

            // Explosive particles
            createImpactSparks(hitPoint, isHead);

            // 2-Hit constraint: Headshot is direct kill (2 dmg), Bodyshot does 1 dmg
            const dmg = isHead ? 2 : 1;
            hitBot.hp -= dmg;

            if (hitBot.hp <= 0) {
              // Completely destroyed - Report to HUD and game manager
              onHit(isHead, hitBot.distance);

              // Shrink/collapse and reposition bot
              hitBot.group.scale.set(0.2, 0.2, 0.2);
              setTimeout(() => repositionBot(hitBot), 220);
            } else {
              // Non-lethal hit feedback shake
              hitBot.group.scale.set(0.85, 1.15, 0.85); // Stretch and squeeze
              hitBot.group.rotation.x = -0.15; // Backward tilt
            }
          }
        } else {
          // Hit the training room wall!
          createImpactSparks(hitPoint, false);
        }
      } else {
        // Trace line fading out far away
        const mockEnd = new THREE.Vector3(0, 0, -100).applyMatrix4(camera.matrixWorld);
        spawnBulletTracer(startTracerPos, mockEnd);
      }
    };

    // Tracking trigger hold/click
    const onMouseDown = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      if (e.button === 0) {
        // Left click
        handleShootAction();
        // Record last fired to govern automatic fire rate if held down
        fireHoldTimer = performance.now();
      } else if (e.button === 2) {
        // Right click (Zoom Hold Start)
        setIsZoomed(true);
        audioEngine.playEmptyClick(); // Crisp click feedback during scope-in
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) {
        // Right click released (Zoom Hold End)
        setIsZoomed(false);
      }
    };

    const onMouseLeave = () => {
      // Release zoom immediately if player escapes bounds
      setIsZoomed(false);
    };

    const preventContextMenu = (e: MouseEvent) => e.preventDefault();
    canvasRef.current?.addEventListener('contextmenu', preventContextMenu);

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    canvasRef.current?.addEventListener('mouseleave', onMouseLeave);

    // --- RENDER & GAME ANIMATION LOOP ---
    let lastTime = performance.now();
    let frameId: number;

    const gravityVelocity = { y: 0 };
    const playerSpeed = 5.5; // Walk velocity in m/s

    const animate = (time: number) => {
      frameId = requestAnimationFrame(animate);

      const delta = (time - lastTime) / 1000; // in seconds
      lastTime = time;

      // Smoothly LERP camera FOV depending on Zoom status
      let targetFov = settingsRef.current.fov;
      if (isZoomedRef.current) {
        if (currentWeaponRef.current.type === 'sniper') targetFov = 24; // High-powered Operator magnification
        else if (currentWeaponRef.current.type === 'rifle') targetFov = 74; // Medium Vandal zoom
        else if (currentWeaponRef.current.type === 'pistol') targetFov = 84; // Light Sheriff zoom
      }

      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, delta * 18);
        camera.updateProjectionMatrix();
      }

      // --- 1. PLAYER POSITION MOVEMENT PHYSICS ---
      if (document.pointerLockElement === canvasRef.current) {
        const moveForward = keys.KeyW;
        const moveBackward = keys.KeyS;
        const moveLeft = keys.KeyA;
        const moveRight = keys.KeyD;

        const forwardVec = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
        // Squash vertical component so player doesn't move upwards relative to pitch when walking
        forwardVec.y = 0;
        forwardVec.normalize();

        const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
        rightVec.y = 0;
        rightVec.normalize();

        const moveDirection = new THREE.Vector3();
        if (moveForward) moveDirection.add(forwardVec);
        if (moveBackward) moveDirection.sub(forwardVec);
        if (moveLeft) moveDirection.sub(rightVec);
        if (moveRight) moveDirection.add(rightVec);

        moveDirection.normalize();
        moveDirection.multiplyScalar(playerSpeed * delta);

        camera.position.add(moveDirection);

        // Map Boundaries (Keep player inside standard obsidian enclosure)
        camera.position.x = Math.max(-28, Math.min(28, camera.position.x));
        camera.position.z = Math.max(-29, Math.min(28, camera.position.z));

        // Jump physics (Gravity)
        if (keys.Space && camera.position.y <= 1.61) {
          gravityVelocity.y = 7.0; // Jump boost force
          audioEngine.playJump();
        }
      }

      gravityVelocity.y -= 18.0 * delta; // Accelerate downwards through gravity
      camera.position.y += gravityVelocity.y * delta;

      if (camera.position.y <= 1.6) {
        // Floor landed threshold
        if (camera.position.y < 1.55) {
          audioEngine.playLand();
        }
        camera.position.y = 1.6;
        gravityVelocity.y = 0;
      }

      // --- 2. WEAPON sway & RECOIL RECOVERY LERPS ---
      // Sway is based on movement speed timer
      const isWalking = keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD;
      const swayTime = time * 0.008;
      const swayX = isWalking ? Math.sin(swayTime) * 0.015 : Math.sin(swayTime * 0.5) * 0.003;
      const swayY = isWalking ? Math.abs(Math.sin(swayTime * 2)) * 0.01 : Math.sin(swayTime) * 0.002;

      // Handle gun visual recoil recovery
      recoilOffsetZ = THREE.MathUtils.lerp(recoilOffsetZ, 0, delta * 15);
      recoilOffsetY = THREE.MathUtils.lerp(recoilOffsetY, 0, delta * 15);

      // Attach weapon mesh mathematically slightly in front, offset to the bottom right of current camera viewpoint
      gunContainer.position.copy(camera.position);
      gunContainer.rotation.copy(camera.rotation);

      // Anchor transformations
      gunContainer.translateOnAxis(new THREE.Vector3(1, 0, 0), 0.16 + swayX);
      gunContainer.translateOnAxis(new THREE.Vector3(0, -1, 0), 0.18 - swayY + recoilOffsetY);
      gunContainer.translateOnAxis(new THREE.Vector3(0, 0, -1), 0.45 + recoilOffsetZ);

      // Recover muzzle flash
      if (muzzleFlashLight.intensity > 0) {
        muzzleFlashLight.intensity = THREE.MathUtils.lerp(muzzleFlashLight.intensity, 0, delta * 30);
      }
      const muzzleOpacity = (muzzleFlashMesh.material as THREE.MeshBasicMaterial).opacity;
      if (muzzleOpacity > 0) {
        (muzzleFlashMesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(muzzleOpacity, 0, delta * 30);
      }

      // --- 3. TARGET BOT ANIMATIONS & MOVEMENTS ---
      // Check if target modes are swapped dynamically
      const activeMode = settingsRef.current.mode;
      const isFlick = activeMode === 'FLICK';
      if (isFlick && activeBots.length > 1) {
        // Redraw immediately to maintain SINGLE focus bot
        initializeTargets();
      } else if (!isFlick && activeBots.length === 1) {
        initializeTargets();
      }

      activeBots.forEach((bot) => {
        // Moving targets sway sideways
        if (bot.isMoving) {
          bot.group.position.x += bot.speed * bot.direction * delta;
          // Bounce at range limits
          if (bot.group.position.x > 18) {
            bot.group.position.x = 18;
            bot.direction = -1;
          } else if (bot.group.position.x < -18) {
            bot.group.position.x = -18;
            bot.direction = 1;
          }
        }

        // Recover bot color flashes if hit
        if (bot.hitAnimationTimer > 0) {
          bot.hitAnimationTimer -= delta;
          if (bot.hitAnimationTimer <= 0) {
            const headMat = bot.head.material as THREE.MeshStandardMaterial;
            const bodyMat = bot.body.material as THREE.MeshStandardMaterial;
            headMat.color.setHex(COLORS.targetHead);
            headMat.emissive.setHex(COLORS.targetHead);
            bodyMat.color.setHex(COLORS.targetBody);
            bodyMat.emissive.setHex(COLORS.targetBody);
          }
        }

        // Smoothly bring target bot back to normal scale & upright position after non-lethal impact
        bot.group.scale.lerp(new THREE.Vector3(1, 1, 1), delta * 12);
        bot.group.rotation.x = THREE.MathUtils.lerp(bot.group.rotation.x, 0, delta * 12);
      });

      // --- 4. BULLET SPLASH PARTICLES ANIMATIONS ---
      for (let i = activeSparks.length - 1; i >= 0; i--) {
        const spark = activeSparks[i];
        spark.mesh.position.addScaledVector(spark.velocity, delta);
        // Apply tiny grav
        spark.velocity.y -= 9.8 * delta;
        spark.life -= delta;

        if (spark.life <= 0) {
          scene.remove(spark.mesh);
          spark.mesh.geometry.dispose();
          (spark.mesh.material as THREE.Material).dispose();
          activeSparks.splice(i, 1);
        }
      }

      // --- 5. RENDER TRACERS CLEANUP ---
      const nowMs = performance.now();
      for (let i = activeTracers.length - 1; i >= 0; i--) {
        const tracer = activeTracers[i];
        if (nowMs - tracer.birth > tracer.life) {
          scene.remove(tracer.line);
          tracer.line.geometry.dispose();
          (tracer.line.material as THREE.Material).dispose();
          activeTracers.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    frameId = requestAnimationFrame(animate);

    // --- RESIZE OBSERVER ENGINE ---
    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(containerRef.current);

    // --- CLEANUP ---
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('mousemove', onMouseMove);
      document.pointerLockElement === canvasRef.current && document.exitPointerLock();
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      
      canvasRef.current?.removeEventListener('click', onCanvasClick);
      canvasRef.current?.removeEventListener('contextmenu', preventContextMenu);
      canvasRef.current?.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      resizeObserver.disconnect();

      // Dispose scene resources fully
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [currentWeapon, settings.mode]); // Restart level configuration when weapon type or mode is switched

  return (
    <div
      ref={containerRef}
      id="canvas-container"
      className="relative w-full h-full bg-slate-950 overflow-hidden cursor-crosshair flex items-center justify-center"
    >
      <canvas ref={canvasRef} id="canvas-game-render" className="block w-full h-full" />
    </div>
  );
}
