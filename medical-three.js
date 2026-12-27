import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const canvas = document.querySelector("#medical-three");
const host = document.querySelector(".medical-visual");

if (!canvas || !host) {
  // CSS fallback remains visible.
} else {
  try {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8ccbb3, 2.2));
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(4, 6, 8);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x75dab1, 1.5);
    rimLight.position.set(-5, -2, 4);
    scene.add(rimLight);

    const cross = new THREE.Group();
    const green = new THREE.MeshPhysicalMaterial({
      color: 0x087653,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25
    });

    const makeCrossPart = (width, height, x, y) => {
      const shape = new THREE.Shape();
      const hw = width / 2;
      const hh = height / 2;
      shape.moveTo(x - hw, y - hh);
      shape.lineTo(x + hw, y - hh);
      shape.lineTo(x + hw, y + hh);
      shape.lineTo(x - hw, y + hh);
      shape.closePath();
      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 0.55,
        bevelEnabled: true,
        bevelSegments: 5,
        bevelSize: 0.13,
        bevelThickness: 0.13,
        curveSegments: 10
      });
      geometry.center();
      return new THREE.Mesh(geometry, green);
    };

    const vertical = makeCrossPart(1.55, 4.1, 0, 0);
    const horizontal = makeCrossPart(4.1, 1.55, 0, 0);
    cross.add(vertical, horizontal);
    cross.position.y = 0.15;
    cross.rotation.z = -0.08;
    scene.add(cross);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.5, 64),
      new THREE.ShadowMaterial({ color: 0x087653, opacity: 0.12 })
    );
    floor.position.y = -2.55;
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const makeCapsule = (colorOne, colorTwo) => {
      const group = new THREE.Group();
      const radius = 0.22;
      const length = 0.58;
      const bodyGeometry = new THREE.CylinderGeometry(radius, radius, length, 24);
      bodyGeometry.rotateZ(Math.PI / 2);
      const left = new THREE.Mesh(bodyGeometry, new THREE.MeshPhysicalMaterial({ color: colorOne, roughness: 0.25 }));
      left.position.x = -length / 2;
      const right = new THREE.Mesh(bodyGeometry, new THREE.MeshPhysicalMaterial({ color: colorTwo, roughness: 0.25 }));
      right.position.x = length / 2;
      group.add(left, right);
      return group;
    };

    const capsuleOne = makeCapsule(0xffffff, 0x83cdb1);
    capsuleOne.position.set(2.65, 1.55, 0.4);
    capsuleOne.rotation.z = -0.58;
    capsuleOne.scale.setScalar(1.15);
    scene.add(capsuleOne);

    const capsuleTwo = makeCapsule(0x087653, 0xffffff);
    capsuleTwo.position.set(-2.45, -1.3, 0.8);
    capsuleTwo.rotation.z = 0.42;
    scene.add(capsuleTwo);

    const particleGeometry = new THREE.SphereGeometry(0.035, 12, 12);
    const particleMaterial = new THREE.MeshStandardMaterial({ color: 0x63b99c });
    for (let i = 0; i < 18; i++) {
      const particle = new THREE.Mesh(particleGeometry, particleMaterial);
      const angle = (i / 18) * Math.PI * 2;
      particle.position.set(Math.cos(angle) * (2.7 + (i % 3) * 0.18), Math.sin(angle) * 2.1, -0.4 + (i % 4) * 0.15);
      particle.userData.offset = i * 0.7;
      scene.add(particle);
    }

    const pointer = { x: 0, y: 0 };
    host.addEventListener("pointermove", (event) => {
      const rect = host.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.42;
      pointer.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.28;
    });
    host.addEventListener("pointerleave", () => {
      pointer.x = 0;
      pointer.y = 0;
    });

    const resize = () => {
      const width = host.clientWidth;
      const height = host.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame;
    const clock = new THREE.Clock();
    const animate = () => {
      const elapsed = clock.getElapsedTime();
      cross.rotation.y += (pointer.x - cross.rotation.y) * 0.035;
      cross.rotation.x += (-pointer.y - cross.rotation.x) * 0.035;
      if (!reduceMotion) {
        cross.position.y = 0.15 + Math.sin(elapsed * 1.2) * 0.12;
        cross.rotation.z = -0.08 + Math.sin(elapsed * 0.55) * 0.08;
        capsuleOne.position.y = 1.55 + Math.sin(elapsed * 1.1) * 0.18;
        capsuleTwo.position.y = -1.3 + Math.cos(elapsed * 1.25) * 0.15;
        capsuleOne.rotation.z = -0.58 + elapsed * 0.08;
        capsuleTwo.rotation.z = 0.42 - elapsed * 0.06;
        scene.children.forEach((child) => {
          if (child.geometry?.type === "SphereGeometry" && child.userData.offset !== undefined) {
            child.position.y += Math.sin(elapsed * 1.5 + child.userData.offset) * 0.001;
          }
        });
      }
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };

    host.classList.add("three-ready");
    animate();

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelAnimationFrame(frame);
      else animate();
    });
  } catch (error) {
    host.classList.remove("three-ready");
    console.warn("Three.js unavailable; CSS 3D fallback remains active.", error);
  }
}
